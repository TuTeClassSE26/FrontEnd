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

interface AssignmentGradingContainerProps {
  assignmentId: string
  onBack: () => void
  onRestoreToEditor: () => void
}

export function AssignmentGradingContainer({ assignmentId, onBack, onRestoreToEditor }: AssignmentGradingContainerProps) {
  const initialData = useMemo(() => createMockTeacherAssignmentGrading(assignmentId), [assignmentId])
  const assignmentLifecycles = useMockAssignmentLifecycles()
  const [students, setStudents] = useState(initialData.students)
  const [selectedStudentId, setSelectedStudentId] = useState(initialData.students[0]?.studentId ?? '')
  const [filter, setFilter] = useState<'all' | 'needs_grading'>('all')
  const [search, setSearch] = useState('')

  const selectedStudent = students.find((student) => student.studentId === selectedStudentId) ?? students[0]
  const visibleStudents = students.filter((student) => {
    const matchesFilter = filter === 'all' || student.status === 'needs_grading' || student.status === 'late'
    return matchesFilter && student.name.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi'))
  })
  const selectedIndex = students.findIndex((student) => student.studentId === selectedStudent?.studentId)

  const updateStudent = (studentId: string, updater: (student: AssignmentGradingStudent) => AssignmentGradingStudent) => {
    setStudents((current) => current.map((student) => student.studentId === studentId ? updater(student) : student))
  }

  if (!selectedStudent) return null

  return <AssignmentGradingScreen
    data={{ ...initialData, students }}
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
    onAnswerChange={(questionId, changes) => updateStudent(selectedStudent.studentId, (student) => ({
      ...student,
      answers: student.answers.map((answer) => answer.questionId === questionId ? { ...answer, ...changes } : answer),
    }))}
    onGeneralCommentChange={(generalComment) => updateStudent(selectedStudent.studentId, (student) => ({ ...student, generalComment }))}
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
      const next = students.slice(selectedIndex + 1).find((student) => student.status !== 'graded')
        ?? students.find((student) => student.studentId !== selectedStudent.studentId && student.status !== 'graded')
      if (next) setSelectedStudentId(next.studentId)
    }}
    hasPrevious={selectedIndex > 0}
    hasNext={selectedIndex < students.length - 1}
  />
}
