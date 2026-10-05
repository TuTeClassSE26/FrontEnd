import type {
  TeacherGradingAnswer,
  TeacherGradingStudent,
  TeacherGradingViewData,
} from './teacherGrading.types'

export interface AssignmentGradingScreenProps {
  gradingBusy?: boolean
  onPublishGrades?: () => void
  data: TeacherGradingViewData
  selectedStudent: TeacherGradingStudent | null
  visibleStudents: TeacherGradingStudent[]
  filter: 'all' | 'needs_grading'
  search: string
  hasPrevious: boolean
  hasNext: boolean
  onBack: () => void
  onSearchChange: (value: string) => void
  onFilterChange: (value: 'all' | 'needs_grading') => void
  onSelectStudent: (studentId: string) => void
  onNavigateStudent: (direction: -1 | 1) => void
  onAnswerChange: (
    questionId: string,
    changes: Partial<TeacherGradingAnswer>,
  ) => void
  onGeneralCommentChange: (value: string) => void
  isSoftDeleted: boolean
  onSoftDelete?: () => void
  onRestore?: () => void
  onUnpublish: () => void
  onRefreshData?: (silent?: boolean) => void
}
