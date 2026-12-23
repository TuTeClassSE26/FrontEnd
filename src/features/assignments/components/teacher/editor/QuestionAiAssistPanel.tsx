import { SendOutlined } from '@ant-design/icons'
import { Alert, Button, Input } from 'antd'
import type { QuestionAiProposalFlow } from '../../../hooks/teacher/useQuestionAiProposal'
import { AiEditLock } from './AiEditLock'
import { QuestionProposalView } from './QuestionProposalView'

const AI_CHIPS = [
  { label: 'Rút gọn đề', prompt: 'Rút gọn đề bài, giữ nguyên ý, đáp án, markdown, công thức $...$ và ảnh.' },
  { label: 'Sửa công thức', prompt: 'Sửa công thức toán (LaTeX $...$), giữ markdown, bảng tabular và ảnh.' },
  { label: 'Viết lời giải', prompt: 'Viết lời giải chi tiết cho câu này. Không đổi đề và đáp án trừ khi sai rõ.' },
  { label: 'Đổi TN ↔ tự luận', prompt: 'Đổi loại câu giữa trắc nghiệm và tự luận. Nếu đổi sang trắc nghiệm: tách A, B, C, D ra choices, xóa khỏi đề; mỗi phương án bọc công thức $...$. Giữ markdown và ảnh.' },
  // Figure chips: their wording triggers the AI edit's figure handling (draw / redraw / remove).
  { label: 'Thêm hình', prompt: 'Thêm hình minh họa cho câu này; đề nêu đủ tên điểm và số đo để dựng hình.' },
  // The AI keeps the question type and only uses this chapter's knowledge and earlier chapters'.
  { label: 'Đổi thành bài hình', prompt: 'Đổi thành bài hình kèm hình vẽ, cùng kiến thức của bài này, cùng loại câu và mức độ: thêm yếu tố hình thuộc kiến thức của chương này và các chương trước, đề nêu đủ dữ kiện để vẽ hình.' },
  { label: 'Hình khó hơn', prompt: 'Tăng độ khó bài hình, giữ loại câu và loại hình của bài này: thêm 1-2 bước suy luận/dữ kiện thuộc kiến thức của chương này và các chương trước, câu hỏi cần nhiều bước suy luận; vẽ hình mới theo đề mới.' },
  { label: 'Bỏ hình', prompt: 'Bỏ hình, viết đủ dữ kiện của hình vào đề.' },
]

interface QuestionAiAssistPanelProps {
  flow: QuestionAiProposalFlow
}

/** The "Sửa bằng AI" box: prompt chips, the prompt, the proposal and its apply/keep actions. */
export function QuestionAiAssistPanel({ flow }: QuestionAiAssistPanelProps) {
  const { aiEdit, aiPrompt, setAiPrompt, aiPromptRef, proposal, proposalRubric } = flow
  const rubricLoading = Boolean(proposal) && proposalRubric.status === 'loading'

  return (
    <>
      <AiEditLock
        active={aiEdit.pending || rubricLoading}
        message={aiEdit.pending ? 'AI đang sửa câu hỏi…' : 'AI đang soạn barem cho bản đề xuất…'}
        onCancel={aiEdit.pending ? aiEdit.reset : undefined}
      />
      <section className="teacher-exam-import__ai-prompt" aria-label="Sửa câu hỏi bằng AI">
        <strong>Sửa bằng AI</strong>
        <p>
          {proposal
            ? 'Gửi tiếp để AI sửa bản đề xuất bên dưới. Áp dụng mới ghi vào câu đang soạn.'
            : 'Mô tả cách bạn muốn chỉnh câu này. AI đề xuất bản mới kèm hình và barem; Áp dụng mới ghi vào câu đang soạn.'}
        </p>
        <div className="teacher-exam-import__ai-chips" role="group" aria-label="Gợi ý chỉnh bằng AI">
          {AI_CHIPS.map((chip) => (
            <Button
              key={chip.label}
              size="small"
              disabled={aiEdit.pending}
              onClick={() => setAiPrompt(chip.prompt)}
            >
              {chip.label}
            </Button>
          ))}
        </div>
        <div className="teacher-exam-import__ai-prompt-row">
          <Input.TextArea
            ref={aiPromptRef}
            aria-label="Prompt sửa câu hỏi"
            value={aiPrompt}
            autoSize={{ minRows: 2 }}
            placeholder={proposal ? 'Ví dụ: đổi số liệu, thêm ý c), hỏi độ dài thay vì góc…' : 'Ví dụ: rút gọn đề, sửa công thức, đổi thành câu tự luận…'}
            onChange={(event) => setAiPrompt(event.target.value)}
          />
          <Button
            type="primary"
            icon={<SendOutlined />}
            aria-label="Gửi cho AI"
            loading={aiEdit.pending}
            disabled={!aiPrompt.trim() || aiEdit.pending}
            onClick={flow.sendPrompt}
          >
            Gửi
          </Button>
        </div>
        {aiEdit.errorMessage ? <Alert type="error" showIcon title={aiEdit.errorMessage} /> : null}
        {aiEdit.warning ? <Alert type="warning" showIcon title={aiEdit.warning} /> : null}
        {proposal ? (
          <div className="teacher-exam-import__ai-proposal" aria-busy={aiEdit.pending}>
            <strong>Bản đề xuất</strong>
            <QuestionProposalView
              draft={proposal.draft}
              figureAction={proposal.figureAction}
              figurePreviewUrl={proposal.figurePreviewUrl}
              rubric={proposalRubric}
            />
            <div className="teacher-exam-import__ai-proposal-actions">
              <Button onClick={flow.closeProposal}>Giữ bản cũ</Button>
              <Button
                type="primary"
                disabled={aiEdit.pending || rubricLoading}
                onClick={() => flow.applyProposal(proposal)}
              >
                Áp dụng
              </Button>
            </div>
          </div>
        ) : null}
      </section>
    </>
  )
}
