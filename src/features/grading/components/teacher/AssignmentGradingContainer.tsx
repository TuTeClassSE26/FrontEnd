import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Button, Spin, message } from 'antd'
import { confirmDialog } from '@/shared/components/ConfirmDialog'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { assignmentsApi } from '@/features/assignments/api/assignments.api'
import {
  restoreMockAssignment,
  softDeleteMockAssignment,
  useMockAssignmentLifecycles,
} from '@/mocks/assignments/assignmentSoftDelete.mock-store'
import type { TeacherGradingStudent, TeacherGradingViewData } from '../../types/teacherGrading.types'
import { mapTeacherGradingResponse } from '../../services/teacherGradingMapper'
import { useTeacherGrading } from '../../hooks/useTeacherGrading'
import { useAttemptGradeAutosave } from '../../hooks/useAttemptGradeAutosave'
import { teacherGradingApi } from '../../api/teacherGrading.api'
import { AssignmentGradingScreen } from './AssignmentGradingScreen'

interface AssignmentGradingContainerProps {
  assignmentId: string
  onBack: () => void
  onRestoreToEditor: () => void
  onUnpublishToEditor: (jobId: string, classId: string) => void
}

export function AssignmentGradingContainer({ assignmentId, onBack, onRestoreToEditor, onUnpublishToEditor }: AssignmentGradingContainerProps) {
  const assignmentLifecycles = useMockAssignmentLifecycles()
  const gradingQuery = useTeacherGrading(assignmentId)
  const [data, setData] = useState<TeacherGradingViewData | null>(null)
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [filter, setFilter] = useState<'all' | 'needs_grading'>('all')
  const [search, setSearch] = useState('')
  const dataRef = useRef(data)
  dataRef.current = data

  useEffect(() => {
    if (!gradingQuery.data) return
    const mapped = mapTeacherGradingResponse(gradingQuery.data)
    setData(mapped)
    setSelectedStudentId((current) => current && mapped.students.some((student) => student.studentId === current)
      ? current
      : mapped.students[0]?.studentId ?? '')
  }, [gradingQuery.data])

  const patchStudent = useCallback((studentId: string, updater: (student: TeacherGradingStudent) => TeacherGradingStudent) => {
    setData((current) => {
      if (!current) return current
      return {
        ...current,
        students: current.students.map((student) => student.studentId === studentId ? updater(student) : student),
      }
    })
  }, [])

  const { queuePersist, flushAttempt } = useAttemptGradeAutosave({
    assignmentId,
    onSnapshot: (studentId, next) => patchStudent(studentId, () => next),
    onState: (studentId, saveState) => patchStudent(studentId, (student) => ({ ...student, saveState })),
  })

  const students = data?.students ?? []
  const selectedStudent = students.find((student) => student.studentId === selectedStudentId) ?? null
  const visibleStudents = students.filter((student) => {
    const matchesFilter = filter === 'all' || student.status === 'needs_grading' || student.status === 'late'
    return matchesFilter && student.name.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi'))
  })
  const selectedIndex = selectedStudent
    ? students.findIndex((student) => student.studentId === selectedStudent.studentId)
    : -1

  const updateStudent = (studentId: string, updater: (student: TeacherGradingStudent) => TeacherGradingStudent) => {
    setData((current) => {
      if (!current) return current
      const nextStudents = current.students.map((student) => student.studentId === studentId ? updater(student) : student)
      const updated = nextStudents.find((student) => student.studentId === studentId)
      if (updated) queuePersist(updated)
      return { ...current, students: nextStudents }
    })
  }

  const handleGradeAndNext = async () => {
    const latest = dataRef.current?.students.find((student) => student.studentId === selectedStudentId)
    if (!latest) return
    try {
      const result = await flushAttempt(latest)
      if (!result) return
      if ((result.pendingEssayCount ?? 0) > 0) {
        void message.warning('Còn câu tự luận chưa chấm.')
        return
      }

      if (latest.attemptId && latest.status !== 'graded') {
        try {
          await teacherGradingApi.finalizeAttempt(latest.attemptId)
        } catch {
          // Ignore if already finalized or handled by backend
        }
      }
      const roster = dataRef.current?.students ?? []
      const currentIndex = roster.findIndex((student) => student.studentId === latest.studentId)
      const next = roster.slice(currentIndex + 1).find((student) => student.status !== 'graded' && student.studentId !== latest.studentId)
        ?? roster.find((student) => student.studentId !== latest.studentId && student.status !== 'graded')
      if (next) setSelectedStudentId(next.studentId)
    } catch (saveError) {
      void message.error(getApiErrorMessage(saveError, 'Không lưu được điểm.'))
    }
  }

  if (gradingQuery.isLoading && !data) {
    return (
      <main className="assignment-grading" style={{ display: 'grid', placeItems: 'center', minHeight: 360 }}>
        <Spin size="large" />
      </main>
    )
  }

  if (gradingQuery.isError || !data) {
    return (
      <main className="assignment-grading" style={{ padding: 24 }}>
        <Alert
          type="error"
          showIcon
          title="Không tải được trang chấm bài"
          description={getApiErrorMessage(gradingQuery.error, 'Không có dữ liệu.')}
          action={<Button onClick={() => void gradingQuery.refetch()}>Thử lại</Button>}
        />
      </main>
    )
  }

  return <AssignmentGradingScreen
    data={data}
    isSoftDeleted={assignmentLifecycles.get(assignmentId) === 'deleted'}
    selectedStudent={selectedStudent}
    visibleStudents={visibleStudents}
    filter={filter}
    search={search}
    onBack={onBack}
    onSearchChange={setSearch}
    onFilterChange={setFilter}
    onSelectStudent={setSelectedStudentId}
    onNavigateStudent={(direction) => {
      const target = students[selectedIndex + direction]
      if (target) setSelectedStudentId(target.studentId)
    }}
    onAnswerChange={(questionId, changes) => {
      if (!selectedStudent) return
      updateStudent(selectedStudent.studentId, (student) => ({
        ...student,
        answers: student.answers.map((answer) => answer.questionId === questionId ? { ...answer, ...changes } : answer),
      }))
    }}
    onGeneralCommentChange={(generalComment) => {
      if (!selectedStudent) return
      updateStudent(selectedStudent.studentId, (student) => ({ ...student, generalComment }))
    }}
    onSoftDelete={() => {
      void confirmDialog({
        type: 'danger',
        title: 'Xóa bài tập',
        content: 'Bài tập sẽ bị ẩn khỏi danh sách và chi tiết buổi học. Bạn có thể khôi phục lại sau.',
        confirmText: 'Xóa bài tập',
        onConfirm: () => {
          softDeleteMockAssignment(assignmentId)
          void message.success('Đã xóa bài tập thành công.')
        },
      })
    }}
    onRestore={() => {
      void confirmDialog({
        type: 'primary',
        title: 'Khôi phục bài tập',
        content: 'Bài tập sẽ trở thành bản nháp để bạn chỉnh sửa trước khi xuất bản lại.',
        confirmText: 'Khôi phục bài tập',
        onConfirm: () => {
          restoreMockAssignment(assignmentId)
          void message.success('Đã khôi phục bài tập thành công.')
          onRestoreToEditor()
        },
      })
    }}
    onUnpublish={() => {
      void confirmDialog({
        type: 'primary',
        title: 'Chỉnh sửa lại đề',
        content: 'Đề sẽ bị ẩn khỏi học sinh và mở lại trang soạn thảo. Không thể làm việc này nếu đã có học sinh làm bài.',
        confirmText: 'Chỉnh sửa lại đề',
        onConfirm: async () => {
          try {
            const result = await assignmentsApi.unpublish(assignmentId)
            void message.success('Đã kéo đề về bản nháp.')
            onUnpublishToEditor(result.jobId, result.classId)
          } catch (unpublishError) {
            void message.error(getApiErrorMessage(unpublishError, 'Không chỉnh sửa lại đề được.'))
          }
        },
      })
    }}
    onGradeAndNext={() => { void handleGradeAndNext() }}
    hasPrevious={selectedIndex > 0}
    hasNext={selectedIndex >= 0 && selectedIndex < students.length - 1}
    onRefreshData={(silent) => { if (!silent) void gradingQuery.refetch(); else void gradingQuery.refetch() }}
  />
}
