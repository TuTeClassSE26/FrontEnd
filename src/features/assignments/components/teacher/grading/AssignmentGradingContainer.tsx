import { useMemo, useState } from 'react'
import { message } from 'antd'
import { confirmDialog } from '@/shared/components/ConfirmDialog'
import { createMockTeacherAssignmentGrading } from '@/mocks/assignments/teacherAssignmentGrading.mock-data'
import {
  restoreMockAssignment,
  softDeleteMockAssignment,
  useMockAssignmentLifecycles,
} from '@/mocks/assignments/assignmentSoftDelete.mock-store'
import type { AssignmentGradingStudent } from '../../../types/assignmentGrading.types'
import { AssignmentGradingScreen } from './AssignmentGradingScreen'
import { publishGradesApi, startBatchGradeJobApi } from '@/features/grading/api/essayGrading.api'

interface AssignmentGradingContainerProps {
  assignmentId: string
  onBack: () => void
  onRestoreToEditor: () => void
}

export type GradingFilterType = 'all' | 'needs_grading' | 'needs_review' | 'graded'

export function AssignmentGradingContainer({ assignmentId, onBack, onRestoreToEditor }: AssignmentGradingContainerProps) {
  const initialData = useMemo(() => createMockTeacherAssignmentGrading(assignmentId), [assignmentId])
  const assignmentLifecycles = useMockAssignmentLifecycles()
  const [students, setStudents] = useState(initialData.students)
  const [selectedStudentId, setSelectedStudentId] = useState(initialData.students[0]?.studentId ?? '')
  const [filter, setFilter] = useState<GradingFilterType>('all')
  const [search, setSearch] = useState('')
  const [batchProgress, setBatchProgress] = useState<{
    active: boolean
    completed: number
    total: number
    percentage: number
    isRegrade?: boolean
  } | null>(null)
  const [isPublished, setIsPublished] = useState(false)

  const selectedStudent = students.find((student) => student.studentId === selectedStudentId) ?? students[0]

  const visibleStudents = students.filter((student) => {
    let matchesFilter = true
    if (filter === 'needs_grading') {
      matchesFilter = student.status === 'needs_grading' || student.status === 'late'
    } else if (filter === 'graded') {
      matchesFilter = student.status === 'graded'
    } else if (filter === 'needs_review') {
      // Students who have questions evaluated without official rubric
      matchesFilter = student.status === 'needs_grading' || student.status === 'late' || (student.violationCount ?? 0) > 0
    }
    return matchesFilter && student.name.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi'))
  })

  const selectedIndex = students.findIndex((student) => student.studentId === selectedStudent?.studentId)

  const updateStudent = (studentId: string, updater: (student: AssignmentGradingStudent) => AssignmentGradingStudent) => {
    setStudents((current) => current.map((student) => (student.studentId === studentId ? updater(student) : student)))
  }

  const handleBatchGradeClass = async (isRegrade = false) => {
    const total = students.length || 1
    setBatchProgress({
      active: true,
      completed: 0,
      total,
      percentage: 0,
      isRegrade,
    })

    try {
      await startBatchGradeJobApi(assignmentId, isRegrade)
    } catch {
      // Graceful offline fallback
    }

    // Simulate realtime progress across RabbitMQ queue
    let current = 0
    const interval = setInterval(() => {
      current += 1
      const pct = Math.min(Math.round((current / total) * 100), 100)
      setBatchProgress({
        active: current < total,
        completed: current,
        total,
        percentage: pct,
        isRegrade,
      })

      // Update student status as batch finishes
      const targetStudent = students[current - 1]
      if (targetStudent) {
        updateStudent(targetStudent.studentId, (s) => ({
          ...s,
          status: 'graded',
          answers: s.answers.map((ans) => ({
            ...ans,
            score: ans.score ?? 8.0,
            comment: ans.comment || 'AI đã chấm tự động theo Barem chuẩn.',
          })),
        }))
      }

      if (current >= total) {
        clearInterval(interval)
        message.success(isRegrade ? 'Đã hoàn thành chấm lại toàn bộ cả lớp theo Barem mới!' : 'Đã hoàn thành chấm AI toàn bộ cả lớp!')
      }
    }, 400)
  }

  const handleGradeWholeSubmission = () => {
    if (!selectedStudent) return
    updateStudent(selectedStudent.studentId, (student) => ({
      ...student,
      status: 'graded',
      answers: student.answers.map((ans) => ({
        ...ans,
        score: ans.score ?? 7.5,
        comment: ans.comment || 'AI đã chấm toàn bộ bài: lập luận chặt chẽ, đầy đủ các bước.',
      })),
    }))
    message.success(`Đã hoàn tất chấm toàn bộ bài cho học sinh ${selectedStudent.name}!`)
  }

  const handlePublishGrades = async () => {
    try {
      await publishGradesApi(assignmentId)
    } catch {
      // Graceful fallback
    }
    setIsPublished(true)
    message.success('Đã công bố điểm cho toàn bộ học sinh trong lớp!')
  }

  if (!selectedStudent) return null

  return (
    <AssignmentGradingScreen
      data={{ ...initialData, students }}
      isSoftDeleted={assignmentLifecycles.get(assignmentId) === 'deleted'}
      selectedStudent={selectedStudent}
      visibleStudents={visibleStudents}
      filter={filter}
      search={search}
      batchProgress={batchProgress}
      isPublished={isPublished}
      onBack={onBack}
      onSearchChange={setSearch}
      onFilterChange={setFilter}
      onSelectStudent={setSelectedStudentId}
      onNavigateStudent={(direction) => {
        const target = students[selectedIndex + direction]
        if (target) setSelectedStudentId(target.studentId)
      }}
      onAnswerChange={(questionId, changes) =>
        updateStudent(selectedStudent.studentId, (student) => ({
          ...student,
          answers: student.answers.map((answer) => (answer.questionId === questionId ? { ...answer, ...changes } : answer)),
        }))
      }
      onGeneralCommentChange={(generalComment) =>
        updateStudent(selectedStudent.studentId, (student) => ({ ...student, generalComment }))
      }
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
      onGradeAndNext={() => {
        updateStudent(selectedStudent.studentId, (student) => ({ ...student, status: 'graded' }))
        const next =
          students.slice(selectedIndex + 1).find((student) => student.status !== 'graded') ??
          students.find((student) => student.studentId !== selectedStudent.studentId && student.status !== 'graded')
        if (next) setSelectedStudentId(next.studentId)
      }}
      onBatchGradeClass={handleBatchGradeClass}
      onGradeWholeSubmission={handleGradeWholeSubmission}
      onPublishGrades={handlePublishGrades}
      hasPrevious={selectedIndex > 0}
      hasNext={selectedIndex < students.length - 1}
    />
  )
}
