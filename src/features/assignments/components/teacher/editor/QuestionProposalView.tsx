import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { CheckOutlined } from '@ant-design/icons'
import { Spin } from 'antd'
import type { AssignmentQuestionDraft, ProposalRubricState } from '../../../types/assignmentQuestion.types'
import type { QuestionAiEditFigureAction } from '../../../types/assignmentReview.types'

interface QuestionProposalViewProps {
  draft: AssignmentQuestionDraft
  figureAction: QuestionAiEditFigureAction
  figurePreviewUrl: string | null
  rubric: ProposalRubricState
}

const FIGURE_NOTES: Record<QuestionAiEditFigureAction, string | null> = {
  none: null,
  keep: 'Giữ hình hiện tại: chỉnh sửa không đổi hình.',
  redraw: 'Hình mới được lưu cùng đề khi áp dụng.',
  remove: 'Bỏ hình: dữ kiện của hình đã có trong đề.',
}

/** Read-only proposal: what applying it writes, figure and barem included. */
export function QuestionProposalView({ draft, figureAction, figurePreviewUrl, rubric }: QuestionProposalViewProps) {
  const steps = rubric.rubric?.methods?.find((method) => method.isPrimary)?.steps
    ?? rubric.rubric?.methods?.[0]?.steps
    ?? rubric.rubric?.steps
    ?? []
  const figureNote = FIGURE_NOTES[figureAction]
  return (
    <div className="teacher-exam-import__proposal-view">
      <AssignmentRichContent content={draft.content} imageKey={draft.imageKey} imageUrl={draft.imageUrl} />
      {figureAction === 'redraw' && figurePreviewUrl ? (
        <figure className="teacher-exam-import__proposal-figure">
          <img src={figurePreviewUrl} alt="Hình của đề xuất" />
          {figureNote ? <figcaption>{figureNote}</figcaption> : null}
        </figure>
      ) : figureNote ? (
        <p className="teacher-exam-import__proposal-note">{figureNote}</p>
      ) : null}

      {draft.type === 'ESSAY' ? (
        <>
          {draft.explanation.trim() ? (
            <div className="teacher-exam-import__proposal-block">
              <span>Đáp án mẫu</span>
              <AssignmentRichContent content={draft.explanation} />
            </div>
          ) : null}
          {rubric.status !== 'idle' ? (
            <div className="teacher-exam-import__proposal-block">
              <span>Barem</span>
              {rubric.status === 'loading' ? (
                <p className="teacher-exam-import__proposal-note"><Spin size="small" /> Đang tạo barem theo đề mới…</p>
              ) : steps.length ? (
                <ol className="teacher-exam-import__proposal-steps">
                  {steps.map((step, index) => (
                    <li key={`${index}-${step.description}`}>
                      <AssignmentRichContent content={step.description} />
                      <strong>{step.maxScore} đ</strong>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="teacher-exam-import__proposal-note">
                  Chưa tạo được barem; có thể tạo lại trong phần Barem sau khi áp dụng.
                </p>
              )}
            </div>
          ) : null}
        </>
      ) : (
        <ul className="teacher-exam-import__proposal-choices" aria-label="Phương án đề xuất">
          {draft.options.map((option, index) => (
            <li key={option.clientKey} className={option.isCorrect ? 'is-correct' : undefined}>
              <b>{draft.type === 'TRUE_FALSE' ? `${String.fromCharCode(97 + index)})` : `${option.label ?? String.fromCharCode(65 + index)}.`}</b>
              <AssignmentRichContent content={option.content} />
              {draft.type === 'TRUE_FALSE'
                ? <em>{option.isCorrect ? 'Đúng' : 'Sai'}</em>
                : option.isCorrect ? <CheckOutlined aria-label="Đáp án đúng" /> : null}
            </li>
          ))}
        </ul>
      )}
      {draft.type !== 'ESSAY' && draft.explanation.trim() ? (
        <div className="teacher-exam-import__proposal-block">
          <span>Lời giải</span>
          <AssignmentRichContent content={draft.explanation} />
        </div>
      ) : null}
    </div>
  )
}
