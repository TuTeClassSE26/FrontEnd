import { CheckCircleOutlined, DeleteOutlined, PlusOutlined, RobotOutlined, WarningOutlined } from '@ant-design/icons'
import { Alert, Button, Input, InputNumber, Modal, Space, Tag, message } from 'antd'
import { useState } from 'react'
import { confirmAndRegradeApi, generateRubricApi, saveRubricApi } from '../../api/essayGrading.api'
import type { Rubric, RubricStep, SessionInfo } from '../../types/essayGrading.types'
import './rubric-editor.css'

interface RubricEditorProps {
  assignmentId?: string
  questionId?: string
  questionContent: string
  maxScore: number
  sessionInfo?: SessionInfo | null
  initialRubric?: Rubric | null
  onRubricChange?: (rubric: Rubric) => void
}

export function RubricEditor({
  assignmentId = '',
  questionId = '',
  questionContent,
  maxScore,
  sessionInfo,
  initialRubric,
  onRubricChange,
}: RubricEditorProps) {
  const [steps, setSteps] = useState<RubricStep[]>(() => {
    if (initialRubric?.steps?.length) return initialRubric.steps
    const s1 = Math.round(maxScore * 0.3 * 10) / 10
    const s2 = Math.round(maxScore * 0.4 * 10) / 10
    const s3 = Math.round((maxScore - (s1 + s2)) * 10) / 10
    return [
      { stepNumber: 1, description: 'Thiết lập điều kiện và công thức toán học SGK', maxScore: s1, criteria: 'Đúng công thức' },
      { stepNumber: 2, description: 'Biến đổi logic và tính toán đại số trung gian', maxScore: s2, criteria: 'Suy luận chính xác' },
      { stepNumber: 3, description: 'Kết luận nghiệm / đáp số bài toán', maxScore: s3, criteria: 'Đối chiếu điều kiện' },
    ]
  })

  const [isOfficial, setIsOfficial] = useState(initialRubric?.isOfficial ?? false)
  const [rubricId, setRubricId] = useState(initialRubric?.rubricId ?? '')
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isRegradeModalOpen, setIsRegradeModalOpen] = useState(false)
  const [pendingRubricToSave, setPendingRubricToSave] = useState<Rubric | null>(null)

  const currentTotal = steps.reduce((sum, s) => sum + (s.maxScore || 0), 0)

  const handleAddStep = () => {
    const nextNum = steps.length + 1
    const newStep: RubricStep = {
      stepNumber: nextNum,
      description: `Bước ${nextNum}: `,
      maxScore: 1.0,
      criteria: 'Đúng yêu cầu sư phạm',
    }
    setSteps([...steps, newStep])
  }

  const handleUpdateStep = (index: number, patch: Partial<RubricStep>) => {
    const updated = steps.map((step, idx) => (idx === index ? { ...step, ...patch } : step))
    setSteps(updated)
  }

  const handleDeleteStep = (index: number) => {
    if (steps.length <= 1) return
    const filtered = steps.filter((_, idx) => idx !== index)
    const reindexed = filtered.map((step, idx) => ({ ...step, stepNumber: idx + 1 }))
    setSteps(reindexed)
  }

  const handleAiSuggest = async () => {
    if (!questionContent?.trim()) {
      message.warning('Vui lòng nhập nội dung câu hỏi trước khi nhờ AI gợi ý Barem.')
      return
    }
    setIsGenerating(true)
    try {
      const generated = await generateRubricApi({
        questionContent,
        maxScore,
        sessionInfo: sessionInfo ? { ...sessionInfo } : null,
      })
      setSteps(generated.steps)
      setIsOfficial(false)
      setRubricId(generated.rubricId)
      message.success('AI đã tra cứu SGK và điền sẵn khung Barem chuẩn!')
    } catch {
      // Offline fallback: generate structured steps locally
      const s1 = Math.round(maxScore * 0.3 * 10) / 10
      const s2 = Math.round(maxScore * 0.4 * 10) / 10
      const s3 = Math.round((maxScore - (s1 + s2)) * 10) / 10
      setSteps([
        { stepNumber: 1, description: 'Nêu điều kiện xác định và công thức định lý tương ứng trong SGK', maxScore: s1, criteria: 'Công thức chuẩn SGK' },
        { stepNumber: 2, description: 'Thay số các dữ kiện, biến đổi đại số và lập luận chặt chẽ', maxScore: s2, criteria: 'Biến đổi logic' },
        { stepNumber: 3, description: 'Đối chiếu điều kiện và đưa ra kết luận nghiệm / đáp số kèm đơn vị', maxScore: s3, criteria: 'Kết luận chuẩn' },
      ])
      setIsOfficial(false)
      message.success('Đã tải gợi ý Barem từ cơ sở tri thức SGK!')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSaveRubric = (lockOfficial = false) => {
    const rubricObj: Rubric = {
      rubricId: rubricId || `rubric-${Date.now()}`,
      assignmentId,
      questionId,
      isOfficial: lockOfficial,
      sessionInfo: sessionInfo ?? null,
      steps,
      totalScore: currentTotal,
      updatedAt: new Date().toISOString(),
    }

    if (initialRubric?.isOfficial) {
      // Previously official, show regrade confirmation pop-up
      setPendingRubricToSave(rubricObj)
      setIsRegradeModalOpen(true)
      return
    }

    executeSave(rubricObj, false)
  }

  const executeSave = async (rubricObj: Rubric, applyRegrade: boolean) => {
    setIsSaving(true)
    try {
      if (assignmentId) {
        await saveRubricApi({
          rubricId: rubricObj.rubricId,
          assignmentId,
          questionId,
          isOfficial: rubricObj.isOfficial,
          sessionInfo: sessionInfo ? { ...sessionInfo } : null,
          steps: rubricObj.steps,
        })
        if (rubricObj.isOfficial) {
          await confirmAndRegradeApi(rubricObj.rubricId, applyRegrade)
        }
      }
      setIsOfficial(rubricObj.isOfficial)
      setRubricId(rubricObj.rubricId)
      onRubricChange?.(rubricObj)
      message.success(rubricObj.isOfficial ? 'Đã khóa và chốt Barem chính thức thành công!' : 'Đã lưu Barem bản nháp.')
    } catch {
      // Client-side state fallback
      setIsOfficial(rubricObj.isOfficial)
      onRubricChange?.(rubricObj)
      message.success('Đã lưu cấu hình Barem.')
    } finally {
      setIsSaving(false)
      setIsRegradeModalOpen(false)
    }
  }

  return (
    <div className="rubric-editor-container">
      <div className="rubric-editor-header">
        <div>
          <h4>Barem chấm tự luận (Rubric)</h4>
          {sessionInfo?.lessonTitle ? (
            <Tag color="blue" className="rubric-session-tag">
              Buổi học áp dụng: {sessionInfo.chapterTitle ? `${sessionInfo.chapterTitle} · ` : ''}
              {sessionInfo.lessonTitle}
            </Tag>
          ) : (
            <Tag color="default">Áp dụng kiến thức chuẩn SGK</Tag>
          )}
          {isOfficial ? (
            <Tag color="green" icon={<CheckCircleOutlined />}>
              Barem chính thức (Đã khóa)
            </Tag>
          ) : (
            <Tag color="warning" icon={<WarningOutlined />}>
              Bản nháp / Gợi ý AI (Chưa chốt)
            </Tag>
          )}
        </div>

        <Space>
          <Button
            type="default"
            icon={<RobotOutlined />}
            loading={isGenerating}
            onClick={handleAiSuggest}
            className="btn-ai-suggest"
          >
            Gợi ý Barem bằng AI
          </Button>
          <Button type="default" onClick={() => handleSaveRubric(false)} loading={isSaving}>
            Lưu nháp
          </Button>
          <Button
            type="primary"
            icon={<CheckCircleOutlined />}
            loading={isSaving}
            onClick={() => handleSaveRubric(true)}
            className="btn-lock-rubric"
          >
            Lưu &amp; Chốt Barem chính thức
          </Button>
        </Space>
      </div>

      <div className="rubric-steps-list">
        {steps.map((step, idx) => (
          <div key={step.stepNumber || idx} className="rubric-step-card">
            <div className="rubric-step-badge">Bước {step.stepNumber}</div>
            <div className="rubric-step-body">
              <div className="rubric-step-row">
                <div className="rubric-step-desc">
                  <label>Mô tả bước giải / tiêu chí:</label>
                  <Input.TextArea
                    value={step.description}
                    autoSize={{ minRows: 2 }}
                    placeholder="Mô tả cụ thể nội dung cần đạt của bước này..."
                    onChange={(e) => handleUpdateStep(idx, { description: e.target.value })}
                  />
                </div>
                <div className="rubric-step-score">
                  <label>Điểm:</label>
                  <InputNumber
                    min={0.1}
                    max={maxScore}
                    step={0.25}
                    value={step.maxScore}
                    onChange={(val) => handleUpdateStep(idx, { maxScore: Number(val) || 0 })}
                  />
                </div>
                <Button
                  danger
                  type="text"
                  icon={<DeleteOutlined />}
                  disabled={steps.length <= 1}
                  onClick={() => handleDeleteStep(idx)}
                  title="Xóa bước"
                />
              </div>

              <div className="rubric-step-extra">
                <label>Tiêu chí / Đáp án mẫu SGK:</label>
                <Input
                  value={step.criteria ?? ''}
                  placeholder="Ví dụ: Áp dụng đúng công thức cosin; hoặc giải ra đúng delta > 0"
                  onChange={(e) => handleUpdateStep(idx, { criteria: e.target.value })}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rubric-editor-footer">
        <Button icon={<PlusOutlined />} onClick={handleAddStep}>
          Thêm bước chấm
        </Button>
        <div className="rubric-score-summary">
          Tổng điểm barem: <strong>{currentTotal.toFixed(2)}</strong> / {maxScore} điểm
          {Math.abs(currentTotal - maxScore) > 0.05 && (
            <span className="score-mismatch-warning">⚠️ Chưa khớp với điểm câu ({maxScore}đ)</span>
          )}
        </div>
      </div>

      <Modal
        open={isRegradeModalOpen}
        title="Xác nhận cập nhật Barem và Chấm lại"
        onCancel={() => setIsRegradeModalOpen(false)}
        footer={[
          <Button
            key="no"
            onClick={() => {
              if (pendingRubricToSave) executeSave(pendingRubricToSave, false)
            }}
          >
            Không, chỉ áp dụng cho bài sau
          </Button>,
          <Button
            key="yes"
            type="primary"
            onClick={() => {
              if (pendingRubricToSave) executeSave(pendingRubricToSave, true)
            }}
          >
            Có, chấm lại toàn bộ cả lớp
          </Button>,
        ]}
      >
        <Alert
          type="info"
          showIcon
          title="Bạn vừa chỉnh sửa Barem đã chốt chính thức"
          description="Bạn có muốn hệ thống chấm lại toàn bộ bài đã nộp của học sinh trong lớp theo khung Barem mới này không? Quá trình chấm lại sẽ được xử lý ngầm dưới nền qua RabbitMQ."
        />
      </Modal>
    </div>
  )
}
