import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Button, Spin, message } from 'antd'
import { confirmDialog } from '@/shared/components/ConfirmDialog'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { assignmentsApi } from '../../../api/assignments.api'
import { teacherGradingApi } from '@/features/grading/api/teacherGrading.api'
import {
  restoreMockAssignment,
  softDeleteMockAssignment,
  useMockAssignmentLifecycles,
} from '@/mocks/assignments/assignmentSoftDelete.mock-store'
import type {
  AssignmentGradingMockData,
  AssignmentGradingStudent,
  TeacherAssignmentGradingResponse,
} from '../../../types/assignmentGrading.types'
import { extractOverallSummary, type SubmissionAttachment } from '@/features/grading'
import { AssignmentGradingScreen } from './AssignmentGradingScreen'

const AVATAR_COLORS = ['#6c8cff', '#e85d75', '#2f8f6b', '#7d5fd1', '#d98a2b', '#3b82f6', '#ec4899', '#14b8a6', '#f97316', '#6366f1']

interface AssignmentGradingContainerProps {
  assignmentId: string
  onBack: () => void
  onRestoreToEditor: () => void
  onUnpublishToEditor: (jobId: string, classId: string) => void
}

function extractOverallSummaryFromFeedbackJson(feedbackJsonStr: string | null): string {
  if (!feedbackJsonStr) return ''
  try {
    const parsed = typeof feedbackJsonStr === 'string' ? JSON.parse(feedbackJsonStr) : feedbackJsonStr
    const generalFeedback = parsed?.generalFeedback || parsed?.GeneralFeedback || parsed?.general_feedback || ''
    if (typeof generalFeedback === 'string') {
      return extractOverallSummary(generalFeedback)
    }
  } catch {
    // fallback
  }
  return ''
}

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'HS'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function mapStatus(status: string): AssignmentGradingStudent['status'] {
  if (status === 'Graded') return 'graded'
  if (status === 'Expired') return 'late'
  return 'needs_grading'
}

function isDocxAttachment(file: TeacherAssignmentGradingResponse['students'][number]['answers'][number]['attachments'][number]) {
  return file.kind === 'docx_preview'
    || /wordprocessingml/i.test(file.contentType)
    || /\.docx$/i.test(file.originalName)
    || /\.docx$/i.test(file.fileName)
}

function mapAttachment(file: TeacherAssignmentGradingResponse['students'][number]['answers'][number]['attachments'][number]): SubmissionAttachment {
  const isImage = file.kind === 'images' || file.contentType.startsWith('image/')
  if (isImage) {
    return {
      attachmentId: file.attachmentId,
      kind: 'images',
      title: file.originalName || file.fileName,
      description: 'Ảnh bài làm',
      imageUrls: [file.url],
      pageCount: 1,
    }
  }

  const previewUrl = file.previewUrl?.trim() || null
  // DOCX without a generated PDF preview opens the DOCX viewer; with preview, treat as PDF.
  if (isDocxAttachment(file) && !previewUrl) {
    return {
      attachmentId: file.attachmentId,
      kind: 'docx_preview',
      title: file.originalName || file.fileName,
      description: 'DOCX hỗn hợp',
      pageCount: 0,
    }
  }

  return {
    attachmentId: file.attachmentId,
    kind: 'pdf',
    title: file.originalName || file.fileName,
    description: previewUrl ? 'Bản xem PDF' : 'Tệp PDF',
    pdfUrl: previewUrl || file.url,
    pageCount: Math.max(file.pageCount || 1, 1),
  }
}

function mapGradingResponse(data: TeacherAssignmentGradingResponse): AssignmentGradingMockData {
  return {
    assignmentId: data.assignmentId,
    title: data.title,
    className: data.className,
    deadline: data.deadline ?? new Date().toISOString(),
    totalScore: data.totalScore,
    importJobId: data.importJobId,
    figureUrls: data.figureUrls,
    figurePreviewUrls: data.figurePreviewUrls,
    questions: data.questions.map((question) => ({
      questionId: question.questionId,
      type: question.questionType.toUpperCase() === 'ESSAY' ? 'essay' : 'multiple_choice',
      content: question.content,
      score: question.score,
      options: question.options.map((option) => ({ label: option.label, content: option.content })),
      correctOptionLabel: question.correctOptionLabel ?? undefined,
    })),
    students: data.students.map((student, index) => ({
      studentId: student.studentId,
      attemptId: student.attemptId,
      name: student.name,
      initials: initialsOf(student.name),
      color: AVATAR_COLORS[index % AVATAR_COLORS.length],
      submittedAt: student.submittedAt
        ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(student.submittedAt))
        : '—',
      status: mapStatus(student.status),
      generalComment: student.generalComment ?? '',
      answers: student.answers.map((answer) => {
        // Dùng cách tìm key bullet-proof (không phân biệt hoa thường)
        const feedbackKey = Object.keys(answer).find((k) => {
          const lower = k.toLowerCase()
          return lower.includes('feedbackjson') || lower === 'aifeedback' || lower.includes('airesult') || lower === 'feedback'
        })
        const rawFeedback = feedbackKey ? (answer as any)[feedbackKey] : null

        console.log('[DEBUG] answer keys from Backend:', Object.keys(answer), 'feedbackKey found:', feedbackKey, 'rawFeedback:', rawFeedback)

        const aiFeedbackJson =
          rawFeedback != null
            ? typeof rawFeedback === 'string'
              ? rawFeedback
              : JSON.stringify(rawFeedback)
            : null

        const aiSuggestedScore = answer.aiSuggestedScore ?? (answer as any).AiSuggestedScore ?? null
        const rawScore = answer.score ?? (answer as any).Score
        const score = rawScore != null ? rawScore : aiSuggestedScore

        const rawComment = (answer.comment ?? (answer as any).Comment ?? '').trim()
        const comment = rawComment || extractOverallSummaryFromFeedbackJson(aiFeedbackJson)

        return {
          questionId: answer.questionId,
          selectedOptionLabel: answer.selectedOptionLabel ?? (answer as any).SelectedOptionLabel ?? undefined,
          text: answer.answerText ?? (answer as any).AnswerText ?? '',
          score: score ?? null,
          comment,
          aiSuggestedScore,
          gradingStatus: answer.gradingStatus ?? (answer as any).GradingStatus ?? (aiSuggestedScore != null ? 'AI_SUGGESTED' : null),
          aiFeedbackJson,
          attachments: (answer.attachments ?? (answer as any).Attachments ?? [])
            .filter((file) => Boolean(file.previewUrl || file.url) || isDocxAttachment(file))
            .map(mapAttachment),
        }
      }),
    })),
  }
}

export function AssignmentGradingContainer({ assignmentId, onBack, onRestoreToEditor, onUnpublishToEditor }: AssignmentGradingContainerProps) {
  const assignmentLifecycles = useMockAssignmentLifecycles()
  const [data, setData] = useState<AssignmentGradingMockData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [filter, setFilter] = useState<'all' | 'needs_grading'>('all')
  const [search, setSearch] = useState('')
  const saveTimer = useRef<number | null>(null)
  const dataRef = useRef(data)
  dataRef.current = data

  const load = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true)
    }
    setError(null)
    try {
      const response = await teacherGradingApi.getGrading(assignmentId)
      console.log('[DEBUG] GET Grading Response from Backend:', response)
      const mapped = mapGradingResponse(response)
      console.log('[DEBUG] Mapped Grading Data:', mapped)
      setData(mapped)
      setSelectedStudentId((current) => current && mapped.students.some((student) => student.studentId === current)
        ? current
        : mapped.students[0]?.studentId ?? '')
    } catch (loadError) {
      if (!silent) {
        setError(getApiErrorMessage(loadError, 'Không tải được trang chấm bài.'))
      }
    } finally {
      if (!silent) {
        setLoading(false)
      }
    }
  }, [assignmentId])

  useEffect(() => {
    void load()
  }, [load])

  const persistGrades = useCallback(async (student: AssignmentGradingStudent) => {
    if (!student.attemptId) return
    const payload = {
      generalComment: student.generalComment,
      questionGrades: student.answers.map((answer) => ({
        questionId: answer.questionId,
        score: answer.score,
        comment: answer.comment,
        aiSuggestedScore: answer.aiSuggestedScore,
        gradingStatus: answer.gradingStatus,
        aiFeedbackJson: answer.aiFeedbackJson ?? (answer.aiResult ? JSON.stringify(answer.aiResult) : null),
      })),
    }
    const result = await teacherGradingApi.saveAttemptGrades(assignmentId, student.attemptId, payload)
    setData((current) => {
      if (!current) return current
      return {
        ...current,
        students: current.students.map((item) => item.studentId === student.studentId
          ? { ...item, status: mapStatus(result.status) }
          : item),
      }
    })
  }, [assignmentId])

  const queuePersist = useCallback((student: AssignmentGradingStudent) => {
    if (saveTimer.current) window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => {
      void persistGrades(student).catch((saveError) => {
        void message.error(getApiErrorMessage(saveError, 'Không lưu được điểm.'))
      })
    }, 400)
  }, [persistGrades])

  const students = data?.students ?? []
  const selectedStudent = students.find((student) => student.studentId === selectedStudentId) ?? students[0]
  const visibleStudents = students.filter((student) => {
    const matchesFilter = filter === 'all' || student.status === 'needs_grading' || student.status === 'late'
    return matchesFilter && student.name.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi'))
  })
  const selectedIndex = students.findIndex((student) => student.studentId === selectedStudent?.studentId)

  const updateStudent = (studentId: string, updater: (student: AssignmentGradingStudent) => AssignmentGradingStudent) => {
    setData((current) => {
      if (!current) return current
      const nextStudents = current.students.map((student) => student.studentId === studentId ? updater(student) : student)
      const next = { ...current, students: nextStudents }
      const updated = nextStudents.find((student) => student.studentId === studentId)
      if (updated) queuePersist(updated)
      return next
    })
  }

  if (loading) {
    return (
      <main className="assignment-grading" style={{ display: 'grid', placeItems: 'center', minHeight: 360 }}>
        <Spin size="large" />
      </main>
    )
  }

  if (error || !data) {
    return (
      <main className="assignment-grading" style={{ padding: 24 }}>
        <Alert
          type="error"
          showIcon
          title="Không tải được trang chấm bài"
          description={error ?? 'Không có dữ liệu.'}
          action={<Button onClick={() => void load()}>Thử lại</Button>}
        />
      </main>
    )
  }

  if (!selectedStudent) {
    return (
      <main className="assignment-grading" style={{ padding: 24 }}>
        <Alert type="info" showIcon title="Chưa có bài nộp" description="Học sinh chưa nộp bài cho đề này." action={<Button onClick={onBack}>Quay lại</Button>} />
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
    onGradeAndNext={() => {
      const current = dataRef.current?.students.find((student) => student.studentId === selectedStudent.studentId)
      if (current) {
        void persistGrades({ ...current, status: 'graded' }).catch((saveError) => {
          void message.error(getApiErrorMessage(saveError, 'Không lưu được điểm.'))
        })
      }
      updateStudent(selectedStudent.studentId, (student) => ({ ...student, status: 'graded' }))
      const next = students.slice(selectedIndex + 1).find((student) => student.status !== 'graded')
        ?? students.find((student) => student.studentId !== selectedStudent.studentId && student.status !== 'graded')
      if (next) setSelectedStudentId(next.studentId)
    }}
    hasPrevious={selectedIndex > 0}
    hasNext={selectedIndex < students.length - 1}
    onRefreshData={(silent) => { void load(silent) }}
  />
}
