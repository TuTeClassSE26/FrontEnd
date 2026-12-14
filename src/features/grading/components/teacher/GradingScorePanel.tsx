import { CheckCircleOutlined, WarningOutlined } from '@ant-design/icons'
import { Button, Input } from 'antd'
import { useState, useSyncExternalStore, type RefObject } from 'react'
import { normalizeAiResult } from '../../services/normalizeAiResult'
import {
  UNREADABLE_ANSWER_TITLE,
  getUnreadableAnswersVersion,
  isAnswerUnreadable,
  subscribeUnreadableAnswers,
} from '../../services/unreadableAnswerStore'
import type { AssignmentGradingScreenProps } from '../../types/assignmentGradingScreen.types'
import { formatPoints, saveStateLabel } from '../../utils/teacherGradingDisplay'

const QUESTION_MAP_LIMIT_THRESHOLD = 30
const QUESTION_MAP_PREVIEW_COUNT = 10

export function GradingScorePanel({
  props,
  questionsRef,
}: {
  props: AssignmentGradingScreenProps
  questionsRef: RefObject<HTMLDivElement | null>
}) {
  // Re-render when an answer is flagged unreadable after a failed AI grading call.
  useSyncExternalStore(subscribeUnreadableAnswers, getUnreadableAnswersVersion)
  const [isMapExpanded, setIsMapExpanded] = useState(false)
  const selectedStudent = props.selectedStudent
  const gradingLocked = !selectedStudent || props.gradingBusy
  // Every submitted attempt already published: keep the page as is, only block the publish button.
  const submittedStudents = props.data.students.filter((student) => student.attemptId)
  const allPublished =
    submittedStudents.length > 0 && submittedStudents.every((student) => Boolean(student.gradesPublishedAt))
  const answerByQuestionId = new Map(
    (selectedStudent?.answers ?? []).map((answer) => [
      answer.questionId,
      answer,
    ]),
  )
  const mcScore =
    selectedStudent?.mcqEarned ??
    props.data.questions
      .filter((question) => question.type === 'multiple_choice' || question.type === 'true_false')
      .reduce(
        (sum, question) =>
          sum + (answerByQuestionId.get(question.questionId)?.score ?? 0),
        0,
      )
  const essayQuestions = props.data.questions.filter(
    (question) => question.type === 'essay',
  )
  const essayScore = essayQuestions.reduce(
    (sum, question) =>
      sum + (answerByQuestionId.get(question.questionId)?.score ?? 0),
    0,
  )
  const mcMax =
    selectedStudent?.mcqMax ||
    props.data.questions
      .filter((question) => question.type === 'multiple_choice' || question.type === 'true_false')
      .reduce((sum, question) => sum + question.score, 0)
  const essayMax =
    selectedStudent?.essayMax ||
    essayQuestions.reduce((sum, question) => sum + question.score, 0)
  const showEssayScore = essayQuestions.some(
    (question) => answerByQuestionId.get(question.questionId)?.score != null,
  )
  const displayedTotal = mcScore + essayScore
  const isLargeMap = props.data.questions.length >= QUESTION_MAP_LIMIT_THRESHOLD
  const indexedQuestions = props.data.questions.map((question, index) => ({
    question,
    index,
  }))
  const scoredQuestionCount = props.data.questions.filter(
    (question) => answerByQuestionId.get(question.questionId)?.score != null,
  ).length
  const canPublish = props.data.students.some(
    (student) =>
      student.status === 'graded' ||
      (student.attemptId &&
        essayQuestions.every(
          (question) =>
            student.answers.find(
              (answer) => answer.questionId === question.questionId,
            )?.score != null,
        )),
  )
  const visibleQuestions =
    isLargeMap && !isMapExpanded
      ? indexedQuestions.slice(0, QUESTION_MAP_PREVIEW_COUNT)
      : indexedQuestions

  return (
    <aside className="assignment-grading__score-panel">
      {selectedStudent?.saveState && selectedStudent.saveState !== 'idle' ? (
        <p
          className={`assignment-grading__save-state is-${selectedStudent.saveState}`}
        >
          {saveStateLabel(selectedStudent.saveState)}
        </p>
      ) : null}
      <nav
        className="assignment-grading__question-map"
        aria-label="Đi đến câu hỏi"
      >
        <strong>
          Câu hỏi
          {selectedStudent ? (
            <small>
              {scoredQuestionCount}/{props.data.questions.length} đã có điểm
            </small>
          ) : null}
        </strong>
        <div className={isMapExpanded ? 'is-expanded' : undefined}>
          {visibleQuestions.map(({ question, index }) => {
            const answer = answerByQuestionId.get(question.questionId)
            const hasScore = answer?.score != null
            const result =
              normalizeAiResult(answer?.aiResult, question.score) ??
              normalizeAiResult(answer?.aiFeedbackJson, question.score)
            const needsReview =
              question.type === 'essay' &&
              [
                'NEEDS_REVIEW',
                'HIGH_RISK_MANDATORY_REVIEW',
                'MEDIUM_RISK_REVIEW_RECOMMENDED',
              ].includes(result?.reviewStatus?.toUpperCase() ?? '')
            const answerText = answer?.text?.trim() ?? ''
            const isEmptyAnswer =
              question.type === 'essay' &&
              !!selectedStudent &&
              (answerText === '' ||
                answerText === '(Học sinh chưa nhập bài làm)') &&
              !(answer?.attachments?.length || answer?.imageUrls?.length)
            const unreadable =
              question.type === 'essay' &&
              (isEmptyAnswer ||
                isAnswerUnreadable(selectedStudent?.attemptId, question.questionId))
            const reviewTitle = unreadable
              ? UNREADABLE_ANSWER_TITLE
              : result?.reviewStatus?.toUpperCase() ===
                  'HIGH_RISK_MANDATORY_REVIEW'
                ? 'Bắt buộc giáo viên duyệt'
                : 'Khuyến nghị giáo viên duyệt'
            const showWarning = needsReview || unreadable
            const label = `Đi đến câu ${index + 1} · ${hasScore ? 'Đã có điểm' : 'Chưa có điểm'}${showWarning ? ` · ${reviewTitle}` : ''}`
            return (
              <button
                type="button"
                key={question.questionId}
                className={hasScore ? 'is-scored' : undefined}
                aria-label={label}
                title={label}
                onClick={() =>
                  questionsRef.current?.children[index]?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  })
                }
              >
                {index + 1}
                {showWarning && (
                  <WarningOutlined
                    className="assignment-grading__question-warning"
                    aria-hidden
                  />
                )}
              </button>
            )
          })}
        </div>
        {isLargeMap && (
          <button
            type="button"
            className="assignment-grading__question-map-toggle"
            onClick={() => setIsMapExpanded((prev) => !prev)}
          >
            {isMapExpanded ? 'Thu gọn' : `Xem tất cả (${props.data.questions.length})`}
          </button>
        )}
      </nav>

      {selectedStudent && selectedStudent.finalScore == null ? (
        <p className="assignment-grading__pending-hint">Tạm tính</p>
      ) : null}
      <div className="assignment-grading__total">
        <span>{formatPoints(displayedTotal)}</span>
        <small>/ {formatPoints(props.data.totalScore)} điểm</small>
      </div>

      <dl>
        {mcMax > 0 && (
          <div>
            <dt>Trắc nghiệm</dt>
            <dd>
              {formatPoints(mcScore)}/{formatPoints(mcMax)}
            </dd>
          </div>
        )}
        {essayMax > 0 && (
          <div>
            <dt>Tự luận</dt>
            <dd>
              {showEssayScore ? formatPoints(essayScore) : '—'}/
              {formatPoints(essayMax)}
            </dd>
          </div>
        )}
      </dl>
      <label>
        Nhận xét chung
        <Input.TextArea
          autoSize={{ minRows: 2 }}
          disabled={gradingLocked}
          value={selectedStudent?.generalComment ?? ''}
          onChange={(event) => props.onGeneralCommentChange(event.target.value)}
          placeholder="Nhận xét cho học sinh..."
        />
      </label>

      {props.onPublishGrades && (
        <Button
          loading={props.gradingBusy}
          icon={allPublished ? <CheckCircleOutlined /> : undefined}
          disabled={props.gradingBusy || allPublished || !canPublish}
          onClick={props.onPublishGrades}
        >
          {allPublished ? 'Đã công bố điểm' : 'Công bố điểm'}
        </Button>
      )}
      {props.onPublishGrades && !allPublished && !canPublish && !props.gradingBusy ? (
        <p className="assignment-grading__publish-hint">
          Chấm xong ít nhất một bài để công bố điểm.
        </p>
      ) : null}
    </aside>
  )
}
