import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  LeftOutlined,
  NotificationOutlined,
  RightOutlined,
  RobotOutlined,
  RocketOutlined,
  SearchOutlined,
  SettingOutlined,
  UndoOutlined,
} from '@ant-design/icons'
import { Button, Dropdown, InputNumber, type MenuProps, Progress, Space, Tag } from 'antd'
import { DocxSubmissionPreview, SubmissionAnnotationWorkspace, type SubmissionAttachment } from '@/features/grading'
import { AttemptViolationDetailModal } from '@/features/submissions'
import { Suspense, useEffect, useState } from 'react'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { EssayQuestionAiGradingCard } from '@/features/grading/components/ai-grading/EssayQuestionAiGradingCard'
import type { AssignmentGradingAnswer, AssignmentGradingMockData, AssignmentGradingStudent } from '../../../types/assignmentGrading.types'
import type { GradingFilterType } from './AssignmentGradingContainer'
import './assignment-grading.css'

interface AssignmentGradingScreenProps {
  data: AssignmentGradingMockData
  selectedStudent: AssignmentGradingStudent
  visibleStudents: AssignmentGradingStudent[]
  filter: GradingFilterType
  search: string
  hasPrevious: boolean
  hasNext: boolean
  batchProgress?: {
    active: boolean
    completed: number
    total: number
    percentage: number
    isRegrade?: boolean
  } | null
  isPublished?: boolean
  onBack: () => void
  onSearchChange: (value: string) => void
  onFilterChange: (value: GradingFilterType) => void
  onSelectStudent: (studentId: string) => void
  onNavigateStudent: (direction: -1 | 1) => void
  onAnswerChange: (questionId: string, changes: Partial<AssignmentGradingAnswer>) => void
  onGeneralCommentChange: (value: string) => void
  onGradeAndNext: () => void
  onBatchGradeClass?: (isRegrade?: boolean) => void
  onGradeWholeSubmission?: () => void
  onPublishGrades?: () => void
  isSoftDeleted: boolean
  onSoftDelete: () => void
  onRestore: () => void
}

function totalScore(student: AssignmentGradingStudent) {
  return student.answers.reduce((total, answer) => total + (answer.score ?? 0), 0)
}

function statusLabel(student: AssignmentGradingStudent) {
  if (student.status === 'needs_grading') return 'Cần chấm'
  if (student.status === 'late') return 'Nộp muộn'
  return `${totalScore(student).toFixed(1)} điểm`
}

export function AssignmentGradingScreen(props: AssignmentGradingScreenProps) {
  const [openedAttachment, setOpenedAttachment] = useState<{
    attachment: SubmissionAttachment
    questionId: string
    pageIndex: number
  } | null>(null)
  const [openedDocx, setOpenedDocx] = useState<{ attachment: SubmissionAttachment; questionId: string } | null>(null)
  const [isViolationModalOpen, setIsViolationModalOpen] = useState(false)

  useEffect(() => {
    setOpenedAttachment(null)
    setOpenedDocx(null)
    setIsViolationModalOpen(false)
  }, [props.selectedStudent.studentId])

  const gradedCount = props.data.students.filter((student) => student.status === 'graded').length
  const completion = props.data.students.length ? Math.round((gradedCount / props.data.students.length) * 100) : 0
  const answerByQuestionId = new Map(props.selectedStudent.answers.map((answer) => [answer.questionId, answer]))
  const mcScore = props.data.questions
    .filter((question) => question.type === 'multiple_choice')
    .reduce((sum, question) => sum + (answerByQuestionId.get(question.questionId)?.score ?? 0), 0)
  const essayScore = props.data.questions
    .filter((question) => question.type === 'essay')
    .reduce((sum, question) => sum + (answerByQuestionId.get(question.questionId)?.score ?? 0), 0)

  const settingsItems: MenuProps['items'] = [
    {
      key: props.isSoftDeleted ? 'restore' : 'delete',
      icon: props.isSoftDeleted ? <UndoOutlined /> : <DeleteOutlined />,
      danger: !props.isSoftDeleted,
      label: props.isSoftDeleted ? 'Khôi phục' : 'Xóa',
      onClick: props.isSoftDeleted ? props.onRestore : props.onSoftDelete,
    },
  ]

  return (
    <main className="assignment-grading">
      <header className="assignment-grading__top">
        <div className="assignment-grading__title-wrap">
          <button type="button" className="assignment-grading__back" onClick={props.onBack} aria-label="Quay lại bài tập">
            <ArrowLeftOutlined />
          </button>
          <div>
            <h1>{props.data.title}</h1>
            <p>
              {props.data.className} · Hạn nộp:{' '}
              {new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(props.data.deadline))}
            </p>
          </div>
        </div>

        <div className="assignment-grading__top-actions">
          <Space>
            <Button
              type="primary"
              icon={<RocketOutlined />}
              disabled={Boolean(props.batchProgress?.active)}
              onClick={() => props.onBatchGradeClass?.(false)}
              className="btn-batch-grade-class"
            >
              🚀 Chấm AI toàn bộ cả lớp
            </Button>

            <Button
              icon={<NotificationOutlined />}
              onClick={props.onPublishGrades}
              className={props.isPublished ? 'btn-published' : ''}
            >
              {props.isPublished ? '✅ Đã công bố điểm' : '📢 Công bố điểm'}
            </Button>

            <Dropdown trigger={['click']} menu={{ items: settingsItems }}>
              <button type="button" className="assignment-grading__settings" aria-label="Cài đặt bài tập">
                <SettingOutlined />
              </button>
            </Dropdown>
          </Space>

          <div className="assignment-grading__progress">
            <strong>
              {gradedCount}/{props.data.students.length} đã chấm
            </strong>
            <div>
              <span style={{ width: `${completion}%` }} />
            </div>
            <small>{props.data.students.length - gradedCount} bài cần xử lý</small>
          </div>
        </div>
      </header>

      {/* Real-time RabbitMQ Batch Grading Progress Banner */}
      {props.batchProgress?.active && (
        <div className="batch-grading-progress-banner">
          <div className="batch-progress-header">
            <span>
              🚀 <strong>RabbitMQ Background Worker:</strong>{' '}
              {props.batchProgress.isRegrade ? 'Đang chấm lại theo Barem mới' : 'Đang chấm AI'}:{' '}
              <strong>
                {props.batchProgress.completed}/{props.batchProgress.total} học sinh...
              </strong>
            </span>
            <Tag color="processing">Đang xử lý ngầm ({props.batchProgress.percentage}%)</Tag>
          </div>
          <Progress percent={props.batchProgress.percentage} status="active" strokeColor="#0284c7" />
        </div>
      )}

      <div className="assignment-grading__layout">
        <aside className="assignment-grading__students">
          <div className="assignment-grading__students-head">
            <h2>Học sinh</h2>
            <label>
              <SearchOutlined />
              <input
                value={props.search}
                onChange={(event) => props.onSearchChange(event.target.value)}
                placeholder="Tìm học sinh..."
              />
            </label>
            <div className="grading-filter-tabs">
              <button
                type="button"
                className={props.filter === 'all' ? 'is-active' : ''}
                onClick={() => props.onFilterChange('all')}
              >
                Tất cả
              </button>
              <button
                type="button"
                className={props.filter === 'needs_grading' ? 'is-active is-warning' : 'is-warning'}
                onClick={() => props.onFilterChange('needs_grading')}
              >
                Cần chấm
              </button>
              <button
                type="button"
                className={props.filter === 'needs_review' ? 'is-active is-review' : 'is-review'}
                onClick={() => props.onFilterChange('needs_review')}
              >
                Cần duyệt lại
              </button>
              <button
                type="button"
                className={props.filter === 'graded' ? 'is-active is-success' : 'is-success'}
                onClick={() => props.onFilterChange('graded')}
              >
                Đã chấm xong
              </button>
            </div>
          </div>

          <div className="assignment-grading__student-list">
            {props.visibleStudents.map((student) => (
              <button
                type="button"
                key={student.studentId}
                className={student.studentId === props.selectedStudent.studentId ? 'is-active' : ''}
                onClick={() => props.onSelectStudent(student.studentId)}
              >
                <span style={{ background: student.color }}>{student.initials}</span>
                <div>
                  <strong>{student.name}</strong>
                  <small>Nộp: {student.submittedAt}</small>
                </div>
                <em className={`is-${student.status}`}>{statusLabel(student)}</em>
              </button>
            ))}
          </div>
        </aside>

        <section className="assignment-grading__work">
          <header>
            <span style={{ background: props.selectedStudent.color }}>{props.selectedStudent.initials}</span>
            <div>
              <h2>{props.selectedStudent.name}</h2>
              <p>
                Nộp: {props.selectedStudent.submittedAt}
                {props.selectedStudent.status === 'late' && <b>Nộp muộn</b>}
              </p>
            </div>

            <Button
              type="default"
              icon={<RobotOutlined />}
              onClick={props.onGradeWholeSubmission}
              className="btn-grade-whole-submission"
            >
              Chấm toàn bộ bài này (AI)
            </Button>

            <button
              type="button"
              className="review-violation-badge review-violation-badge--clickable"
              onClick={() => setIsViolationModalOpen(true)}
              aria-label="Xem chi tiết vi phạm"
              style={{ marginLeft: 16, marginTop: 0 }}
            >
              ⚠️ Vi phạm: {props.selectedStudent.violationCount ?? 0} lần
            </button>

            <nav>
              <button
                type="button"
                disabled={!props.hasPrevious}
                onClick={() => props.onNavigateStudent(-1)}
                aria-label="Học sinh trước"
              >
                <LeftOutlined />
              </button>
              <button
                type="button"
                disabled={!props.hasNext}
                onClick={() => props.onNavigateStudent(1)}
                aria-label="Học sinh sau"
              >
                <RightOutlined />
              </button>
            </nav>
          </header>

          <div className="assignment-grading__questions">
            {props.data.questions.map((question, index) => {
              const answer = answerByQuestionId.get(question.questionId)
              if (!answer) return null

              if (question.type === 'multiple_choice') {
                const correct = answer.selectedOptionLabel === question.correctOptionLabel
                return (
                  <article key={question.questionId}>
                    <div className="assignment-grading__question-head">
                      <div>
                        <strong>Câu {index + 1}</strong>
                        <span>Trắc nghiệm</span>
                      </div>
                      <em className={correct ? 'is-correct' : 'is-wrong'}>
                        {correct ? `${question.score} điểm` : 'Sai'}
                      </em>
                    </div>
                    <AssignmentRichContent content={question.content} />
                    <div className="assignment-grading__options">
                      {question.options?.map((option) => (
                        <div
                          key={option.label}
                          className={
                            answer.selectedOptionLabel === option.label ? (correct ? 'is-correct' : 'is-wrong') : ''
                          }
                        >
                          <b>{option.label}</b>
                          <AssignmentRichContent content={option.content} />
                        </div>
                      ))}
                    </div>
                    <p className="assignment-grading__correct-answer">
                      Đáp án đúng: <b>{question.correctOptionLabel}</b>
                    </p>
                  </article>
                )
              }

              // Essay Question with full AI grading card, OCR split view & step checklist
              return (
                <EssayQuestionAiGradingCard
                  key={question.questionId}
                  question={question}
                  answer={answer}
                  questionIndex={index}
                  assignmentId={props.data.assignmentId}
                  sessionTitle={props.data.className}
                  onScoreChange={(score) => props.onAnswerChange(question.questionId, { score })}
                  onCommentChange={(comment) => props.onAnswerChange(question.questionId, { comment })}
                  onOpenAttachment={(attachment, pageIndex) =>
                    setOpenedAttachment({ attachment, questionId: question.questionId, pageIndex })
                  }
                  onOpenDocx={(attachment) => setOpenedDocx({ attachment, questionId: question.questionId })}
                />
              )
            })}
          </div>
        </section>

        <aside className="assignment-grading__score-panel">
          <h2>Tổng điểm</h2>
          <div className="assignment-grading__total">
            {totalScore(props.selectedStudent).toFixed(1)}
            <small>/ {props.data.totalScore} điểm</small>
          </div>
          <dl>
            <div>
              <dt>Trắc nghiệm</dt>
              <dd>{mcScore}/2</dd>
            </div>
            <div>
              <dt>Tự luận</dt>
              <dd>{essayScore || '—'}/8</dd>
            </div>
          </dl>
          <label>
            Nhận xét chung
            <textarea
              value={props.selectedStudent.generalComment}
              onChange={(event) => props.onGeneralCommentChange(event.target.value)}
              placeholder="Nhận xét cho học sinh..."
            />
          </label>
          <button type="button" onClick={props.onGradeAndNext}>
            Chấm &amp; tiếp theo <RightOutlined />
          </button>
        </aside>
      </div>

      <SubmissionAnnotationWorkspace
        open={openedAttachment !== null}
        attachment={openedAttachment?.attachment ?? null}
        initialPageIndex={openedAttachment?.pageIndex}
        score={openedAttachment ? answerByQuestionId.get(openedAttachment.questionId)?.score ?? null : null}
        maxScore={
          openedAttachment ? props.data.questions.find((q) => q.questionId === openedAttachment.questionId)?.score ?? 0 : 0
        }
        context={{
          assignmentId: props.data.assignmentId,
          studentId: props.selectedStudent.studentId,
          questionId: openedAttachment?.questionId ?? '',
        }}
        onSaveScore={(score) => {
          if (openedAttachment) props.onAnswerChange(openedAttachment.questionId, { score })
        }}
        onClose={() => setOpenedAttachment(null)}
      />

      {openedDocx && (
        <Suspense fallback={null}>
          <DocxSubmissionPreview
            open
            fileName={openedDocx.attachment.title}
            attachmentId={openedDocx.attachment.attachmentId}
            context={{
              assignmentId: props.data.assignmentId,
              studentId: props.selectedStudent.studentId,
              questionId: openedDocx.questionId,
            }}
            onClose={() => setOpenedDocx(null)}
          />
        </Suspense>
      )}

      <AttemptViolationDetailModal
        open={isViolationModalOpen}
        onClose={() => setIsViolationModalOpen(false)}
        studentName={props.selectedStudent.name}
        examTitle={props.data.title}
        violationCount={props.selectedStudent.violationCount ?? 0}
        attemptId={props.selectedStudent.attemptId}
        assignmentId={props.data.assignmentId}
      />
    </main>
  )
}
