import {
  BulbOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  ExclamationCircleOutlined,
  InfoCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
  RobotOutlined,
} from '@ant-design/icons'
import { Alert, Button, Collapse, Empty, Input, InputNumber, Modal, Space, Tag, message } from 'antd'
import { useEffect, useState } from 'react'
import { confirmAndRegradeApi, generateRubricApi, getRubricApi, saveRubricApi } from '../../api/essayGrading.api'
import type { Rubric, RubricStep, SessionInfo } from '../../types/essayGrading.types'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import './rubric-editor.css'

interface RubricEditorProps {
  assignmentId?: string
  questionId?: string
  questionContent: string
  maxScore: number
  sessionInfo?: SessionInfo | null
  initialRubric?: Rubric | null
  onRubricChange?: (rubric: Rubric) => void
  onFinalAnswerChange?: (finalAnswer: string) => void
}

function isValidPersistedUuid(id?: string): boolean {
  if (!id) return false
  const trimmed = id.trim()
  if (!trimmed || trimmed === '00000000-0000-0000-0000-000000000000') return false
  if (trimmed.startsWith('temp-') || trimmed.startsWith('draft-')) return false
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)
}

function normalizeSteps(rawSteps: RubricStep[] | undefined, maxScore: number): RubricStep[] {
  if (!rawSteps || rawSteps.length === 0) {
    return []
  }
  return rawSteps.map((step, idx) => ({
    ...step,
    stepNumber: idx + 1,
    maxScore:
      typeof step.maxScore === 'number' && step.maxScore > 0
        ? step.maxScore
        : Math.round((maxScore / rawSteps.length) * 10) / 10,
    description: step.description ?? '',
    solutionKey: step.solutionKey ?? step.criteria ?? '',
    criteria: step.criteria ?? step.solutionKey ?? '',
  }))
}

export function RubricEditor({
  assignmentId = '',
  questionId = '',
  questionContent,
  maxScore,
  sessionInfo,
  initialRubric,
  onRubricChange,
  onFinalAnswerChange,
}: RubricEditorProps) {
  const isPersisted = isValidPersistedUuid(assignmentId)

  const [steps, setSteps] = useState<RubricStep[]>(() => {
    if (initialRubric?.steps?.length) return normalizeSteps(initialRubric.steps, maxScore)
    return []
  })

  const [isOfficial, setIsOfficial] = useState(initialRubric?.isOfficial ?? false)
  const [rubricId, setRubricId] = useState(initialRubric?.rubricId ?? '')
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isRegradeModalOpen, setIsRegradeModalOpen] = useState(false)
  const [pendingRubricToSave, setPendingRubricToSave] = useState<Rubric | null>(null)

  // AI Metadata Insights
  const [coreConcept, setCoreConcept] = useState(initialRubric?.coreConcept ?? '')
  const [solutionMethodName, setSolutionMethodName] = useState(initialRubric?.solutionMethodName ?? '')
  const [commonPitfalls, setCommonPitfalls] = useState<string[]>(initialRubric?.commonPitfalls ?? [])
  const [finalAnswer, setFinalAnswer] = useState(initialRubric?.finalAnswer ?? '')

  // Feedback Modal state for Regeneration
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false)
  const [teacherFeedback, setTeacherFeedback] = useState('')

  // Sync and fetch rubric for the specific question whenever questionId, maxScore or initialRubric changes
  useEffect(() => {
    let active = true

    const loadRubric = async () => {
      if (initialRubric?.steps?.length) {
        setSteps(normalizeSteps(initialRubric.steps, maxScore))
        setIsOfficial(initialRubric.isOfficial ?? false)
        setRubricId(initialRubric.rubricId ?? '')
        setCoreConcept(initialRubric.coreConcept ?? '')
        setSolutionMethodName(initialRubric.solutionMethodName ?? '')
        setCommonPitfalls(initialRubric.commonPitfalls ?? [])
        setFinalAnswer(initialRubric.finalAnswer ?? '')
        return
      }

      // Only fetch from server if this is an already-persisted assignment in PostgreSQL
      if (isValidPersistedUuid(assignmentId) && questionId) {
        try {
          const remoteRubric = await getRubricApi(assignmentId, questionId)
          if (active && remoteRubric?.steps?.length) {
            setSteps(normalizeSteps(remoteRubric.steps, maxScore))
            setIsOfficial(remoteRubric.isOfficial ?? false)
            setRubricId(remoteRubric.rubricId ?? '')
            setCoreConcept(remoteRubric.coreConcept ?? '')
            setSolutionMethodName(remoteRubric.solutionMethodName ?? '')
            setCommonPitfalls(remoteRubric.commonPitfalls ?? [])
            setFinalAnswer(remoteRubric.finalAnswer ?? '')
            return
          }
        } catch {
          // No saved rubric found on server
        }
      }

      if (active) {
        setSteps([])
        setIsOfficial(false)
        setRubricId('')
        setCoreConcept('')
        setSolutionMethodName('')
        setCommonPitfalls([])
        setFinalAnswer('')
      }
    }

    void loadRubric()

    return () => {
      active = false
    }
  }, [assignmentId, questionId, initialRubric, maxScore])

  const currentTotal = steps.reduce((sum, s) => sum + (s.maxScore || 0), 0)

  const handleAddStep = () => {
    const nextNum = steps.length + 1
    const newStep: RubricStep = {
      stepNumber: nextNum,
      description: '',
      maxScore: steps.length === 0 ? maxScore : Math.round((maxScore / nextNum) * 10) / 10,
      criteria: '',
    }
    const updated = [...steps, newStep]
    setSteps(updated)
    onRubricChange?.({
      rubricId: rubricId || `rubric-${Date.now()}`,
      assignmentId,
      questionId,
      isOfficial,
      sessionInfo: sessionInfo ?? null,
      steps: updated,
      finalAnswer,
      coreConcept,
      solutionMethodName,
      commonPitfalls,
      totalScore: updated.reduce((sum, s) => sum + (s.maxScore || 0), 0),
      updatedAt: new Date().toISOString(),
    })
  }

  const handleUpdateStep = (index: number, patch: Partial<RubricStep>) => {
    const updated = steps.map((step, idx) => (idx === index ? { ...step, ...patch, stepNumber: idx + 1 } : step))
    setSteps(updated)
    onRubricChange?.({
      rubricId: rubricId || `rubric-${Date.now()}`,
      assignmentId,
      questionId,
      isOfficial,
      sessionInfo: sessionInfo ?? null,
      steps: updated,
      finalAnswer,
      coreConcept,
      solutionMethodName,
      commonPitfalls,
      totalScore: updated.reduce((sum, s) => sum + (s.maxScore || 0), 0),
      updatedAt: new Date().toISOString(),
    })
  }

  const handleDeleteStep = (index: number) => {
    const filtered = steps.filter((_, idx) => idx !== index)
    const reindexed = filtered.map((step, idx) => ({ ...step, stepNumber: idx + 1 }))
    setSteps(reindexed)
    onRubricChange?.({
      rubricId: rubricId || `rubric-${Date.now()}`,
      assignmentId,
      questionId,
      isOfficial,
      sessionInfo: sessionInfo ?? null,
      steps: reindexed,
      finalAnswer,
      coreConcept,
      solutionMethodName,
      commonPitfalls,
      totalScore: reindexed.reduce((sum, s) => sum + (s.maxScore || 0), 0),
      updatedAt: new Date().toISOString(),
    })
  }

  const handleTriggerAiGeneration = async (feedbackText?: string) => {
    if (!questionContent?.trim()) {
      message.warning('Vui lòng nhập nội dung câu hỏi trước khi nhờ AI gợi ý Barem.')
      return
    }
    setIsGenerating(true)
    try {
      const currentRubricPayload: Rubric | null = steps.length > 0 ? {
        rubricId: rubricId || `rubric-${Date.now()}`,
        assignmentId,
        questionId,
        isOfficial,
        sessionInfo: sessionInfo ?? null,
        steps,
        finalAnswer,
        coreConcept,
        solutionMethodName,
        commonPitfalls,
        totalScore: currentTotal,
        updatedAt: new Date().toISOString(),
      } : null

      const generated = await generateRubricApi({
        questionContent,
        maxScore,
        sessionInfo: sessionInfo ? { ...sessionInfo } : null,
        currentRubric: currentRubricPayload,
        teacherFeedback: feedbackText?.trim() || undefined,
      })

      if (generated?.steps?.length) {
        const normalized = normalizeSteps(generated.steps, maxScore)
        setSteps(normalized)
        setIsOfficial(Boolean(generated.isOfficial))
        setRubricId(generated.rubricId || '')

        // Extract metadata if returned from AI
        const rawGen = generated as unknown as Record<string, unknown>
        const extractedFinalAnswer =
          (rawGen.finalAnswer as string) ||
          (rawGen.final_answer as string) ||
          (rawGen.solutionSummary as string) ||
          normalized[normalized.length - 1]?.solutionKey ||
          ''

        const extractedCoreConcept = (rawGen.coreConcept as string) || (rawGen.core_concept as string) || ''
        const rawMethod = rawGen.solutionMethod as { methodName?: string } | undefined
        const extractedMethodName =
          (rawGen.solutionMethodName as string) ||
          rawMethod?.methodName ||
          ''
        const extractedPitfalls = (rawGen.commonPitfalls as string[]) || (rawGen.common_pitfalls as string[]) || []

        setFinalAnswer(extractedFinalAnswer)
        setCoreConcept(extractedCoreConcept)
        setSolutionMethodName(extractedMethodName)
        setCommonPitfalls(extractedPitfalls)

        if (extractedFinalAnswer) {
          onFinalAnswerChange?.(extractedFinalAnswer)
        }

        onRubricChange?.({
          rubricId: generated.rubricId || `rubric-${Date.now()}`,
          assignmentId,
          questionId,
          isOfficial: Boolean(generated.isOfficial),
          sessionInfo: sessionInfo ?? null,
          steps: normalized,
          finalAnswer: extractedFinalAnswer,
          coreConcept: extractedCoreConcept,
          solutionMethodName: extractedMethodName,
          commonPitfalls: extractedPitfalls,
          totalScore: normalized.reduce((sum, s) => sum + (s.maxScore || 0), 0),
          updatedAt: new Date().toISOString(),
        })

        if (feedbackText?.trim()) {
          message.success('AI đã tạo lại Barem dựa trên yêu cầu điều chỉnh của bạn!')
          setIsFeedbackModalOpen(false)
          setTeacherFeedback('')
        } else {
          message.success('AI đã tạo Barem và phân tích đáp án thành công!')
        }
      } else {
        message.warning('AI không tìm thấy gợi ý Barem phù hợp cho câu hỏi này.')
      }
    } catch (err: unknown) {
      console.error('Error generating rubric from AI:', err)
      message.error('Không thể lấy gợi ý Barem từ AI. Vui lòng kiểm tra lại dịch vụ AI.')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSaveRubric = (lockOfficial = false) => {
    if (steps.length === 0) {
      message.warning('Vui lòng thêm ít nhất 1 bước chấm trước khi lưu Barem.')
      return
    }

    const rubricObj: Rubric = {
      rubricId: rubricId || `rubric-${Date.now()}`,
      assignmentId,
      questionId,
      isOfficial: lockOfficial,
      sessionInfo: sessionInfo ?? null,
      steps: steps.map((s, idx) => ({ ...s, stepNumber: idx + 1 })),
      finalAnswer,
      coreConcept,
      solutionMethodName,
      commonPitfalls,
      totalScore: currentTotal,
      updatedAt: new Date().toISOString(),
    }

    if (isPersisted && initialRubric?.isOfficial) {
      // Previously official in DB, show regrade confirmation pop-up
      setPendingRubricToSave(rubricObj)
      setIsRegradeModalOpen(true)
      return
    }

    executeSave(rubricObj, false)
  }

  const executeSave = async (rubricObj: Rubric, applyRegrade: boolean) => {
    // Scenario 1: New Assignment Draft (embedded mode - not yet saved in DB)
    if (!isPersisted) {
      setIsOfficial(rubricObj.isOfficial)
      setRubricId(rubricObj.rubricId)
      onRubricChange?.(rubricObj)
      message.success(
        rubricObj.isOfficial
          ? 'Đã chốt Barem cho câu hỏi (sẽ được lưu chính thức cùng Đề thi).'
          : 'Đã lưu Barem vào bản nháp câu hỏi.',
      )
      setIsRegradeModalOpen(false)
      return
    }

    // Scenario 2: Persisted Assignment in PostgreSQL (direct DB update)
    setIsSaving(true)
    try {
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
      setIsOfficial(rubricObj.isOfficial)
      setRubricId(rubricObj.rubricId)
      onRubricChange?.(rubricObj)
      message.success(rubricObj.isOfficial ? 'Đã khóa và chốt Barem chính thức thành công!' : 'Đã lưu Barem bản nháp.')
    } catch (err: unknown) {
      console.warn('Failed to save rubric directly via API, updating draft state:', err)
      setIsOfficial(rubricObj.isOfficial)
      setRubricId(rubricObj.rubricId)
      onRubricChange?.(rubricObj)
      message.success('Đã lưu cấu hình Barem vào bản nháp.')
    } finally {
      setIsSaving(false)
      setIsRegradeModalOpen(false)
    }
  }

  const hasExistingSteps = steps.length > 0

  return (
    <div className="rubric-editor-container">
      {/* 1. Header & Meta Information */}
      <div className="rubric-editor-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <h4 style={{ margin: 0 }}>Barem chấm tự luận (Rubric)</h4>
          {sessionInfo?.lessonTitle && (
            <Tag color="blue" className="rubric-session-tag">
              {sessionInfo.gradeLevel ? `${sessionInfo.gradeLevel} · ` : ''}
              {sessionInfo.chapterTitle ? `${sessionInfo.chapterTitle} · ` : ''}
              {sessionInfo.lessonTitle}
            </Tag>
          )}
          {hasExistingSteps && (
            isOfficial ? (
              <Tag color="green" icon={<CheckCircleOutlined />}>
                Chính thức (Official)
              </Tag>
            ) : (
              <Tag color="orange">
                Bản nháp (AI Draft)
              </Tag>
            )
          )}
        </div>

        <Space wrap>
          {/* Lần đầu: Gợi ý Barem bằng AI | Lần sau: Tạo lại Barem từ AI */}
          {!hasExistingSteps ? (
            <Button
              type="primary"
              icon={<RobotOutlined />}
              loading={isGenerating}
              onClick={() => handleTriggerAiGeneration()}
              className="btn-ai-suggest-primary"
            >
              Gợi ý Barem bằng AI
            </Button>
          ) : (
            <Button
              type="default"
              icon={<ReloadOutlined />}
              loading={isGenerating}
              onClick={() => setIsFeedbackModalOpen(true)}
              className="btn-ai-regenerate"
            >
              Tạo lại Barem từ AI
            </Button>
          )}

          {hasExistingSteps && (
            <>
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
            </>
          )}
        </Space>
      </div>

      {/* 2. AI Insights & Guidance (Chắt lọc từ AI / SGK) */}
      {(coreConcept || solutionMethodName || commonPitfalls.length > 0 || finalAnswer) && (
        <div className="rubric-ai-insights">
          <Collapse
            defaultActiveKey={['insights']}
            ghost
            items={[
              {
                key: 'insights',
                label: (
                  <span style={{ fontWeight: 600, color: '#0369a1', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <BulbOutlined style={{ color: '#eab308' }} />
                    Thông tin phân tích &amp; Hướng dẫn chuyên môn từ AI
                  </span>
                ),
                children: (
                  <div className="rubric-insights-body">
                    <div className="rubric-insights-tags">
                      {coreConcept && (
                        <Tag color="cyan">
                          <strong>Trọng tâm:</strong> {coreConcept}
                        </Tag>
                      )}
                      {solutionMethodName && (
                        <Tag color="geekblue">
                          <strong>Phương pháp:</strong> {solutionMethodName}
                        </Tag>
                      )}
                    </div>

                    {finalAnswer && (
                      <div className="rubric-insights-final-answer">
                        <span className="insights-label">🎯 Đáp án cuối cùng chuẩn:</span>
                        <div className="insights-latex-content">
                          <AssignmentRichContent content={finalAnswer} />
                        </div>
                      </div>
                    )}

                    {commonPitfalls.length > 0 && (
                      <Alert
                        type="warning"
                        showIcon
                        icon={<ExclamationCircleOutlined />}
                        className="rubric-pitfalls-alert"
                        message={<span style={{ fontWeight: 600 }}>Lưu ý khi chấm / Các bẫy học sinh hay mắc:</span>}
                        description={
                          <ul style={{ margin: '4px 0 0 0', paddingLeft: 18 }}>
                            {commonPitfalls.map((pitfall, pIdx) => (
                              <li key={pIdx}>{pitfall}</li>
                            ))}
                          </ul>
                        }
                      />
                    )}
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* 3. Bảng Barem chi tiết */}
      <div className="rubric-steps-list">
        {!hasExistingSteps ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Chưa có Barem chấm cho câu hỏi này"
          >
            <Space size="middle">
              <Button
                type="primary"
                icon={<RobotOutlined />}
                loading={isGenerating}
                onClick={() => handleTriggerAiGeneration()}
                className="btn-ai-suggest-primary"
              >
                Gợi ý Barem bằng AI
              </Button>
              <Button icon={<PlusOutlined />} onClick={handleAddStep}>
                Thêm bước chấm thủ công
              </Button>
            </Space>
          </Empty>
        ) : (
          steps.map((step, idx) => {
            const stepNum = idx + 1
            return (
              <div key={stepNum} className="rubric-step-card">
                <div className="rubric-step-badge">Bước {stepNum}</div>
                <div className="rubric-step-body">
                  <div className="rubric-step-row">
                    <div className="rubric-step-desc">
                      <label>Nội dung bước giải (Yêu cầu cần đạt):</label>
                      <Input.TextArea
                        value={step.description}
                        autoSize={{ minRows: 2 }}
                        placeholder="Mô tả nội dung học sinh cần làm ở bước này..."
                        onChange={(e) => handleUpdateStep(idx, { description: e.target.value })}
                      />
                      {step.description?.trim() && (step.description.includes('$') || step.description.includes('\\')) ? (
                        <div className="rubric-editor-live" aria-label="Xem trước nội dung bước giải">
                          <AssignmentRichContent content={step.description} />
                        </div>
                      ) : null}
                    </div>
                    <div className="rubric-step-score">
                      <label>Điểm tối đa:</label>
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
                      onClick={() => handleDeleteStep(idx)}
                      title="Xóa bước"
                    />
                  </div>

                  <div className="rubric-step-extra">
                    <label>Đáp án mẫu / Công thức chuẩn (Hỗ trợ LaTeX):</label>
                    <Input.TextArea
                      value={step.solutionKey ?? step.criteria ?? ''}
                      autoSize={{ minRows: 1 }}
                      placeholder="Ví dụ: x >= 2 hoặc công thức y' = 3x^2 - 6mx"
                      onChange={(e) => handleUpdateStep(idx, { solutionKey: e.target.value, criteria: e.target.value })}
                    />
                    {(step.solutionKey || step.criteria)?.trim() ? (
                      <div className="rubric-editor-live" aria-label="Xem trước đáp án mẫu / công thức chuẩn">
                        <AssignmentRichContent content={step.solutionKey || step.criteria || ''} />
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* 4. Footer & Score Summary */}
      {hasExistingSteps && (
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
      )}

      {/* Modal: Giáo viên gửi Feedback/Lời sửa để AI tạo lại Barem */}
      <Modal
        open={isFeedbackModalOpen}
        title={
          <Space>
            <ReloadOutlined style={{ color: '#0284c7' }} />
            <span>Tạo lại Barem từ AI kèm Yêu cầu điều chỉnh</span>
          </Space>
        }
        onCancel={() => setIsFeedbackModalOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setIsFeedbackModalOpen(false)} disabled={isGenerating}>
            Hủy bỏ
          </Button>,
          <Button
            key="submit"
            type="primary"
            icon={<RobotOutlined />}
            loading={isGenerating}
            onClick={() => handleTriggerAiGeneration(teacherFeedback)}
          >
            Gửi yêu cầu &amp; Tạo lại Barem
          </Button>,
        ]}
      >
        <Alert
          type="info"
          showIcon
          icon={<InfoCircleOutlined />}
          style={{ marginBottom: 16 }}
          message="Hướng dẫn AI điều chỉnh lại Barem"
          description="Barem hiện tại có thể chưa chính xác hoặc thiếu bước. Vui lòng nêu rõ các lỗi cần sửa hoặc yêu cầu cụ thể của bạn để AI tái sinh barem chuẩn xác nhất."
        />

        <div style={{ marginBottom: 8, fontWeight: 500, color: '#334155' }}>
          Lời sửa / Yêu cầu điều chỉnh của Giáo viên (Prompt Feedback):
        </div>
        <Input.TextArea
          rows={4}
          value={teacherFeedback}
          onChange={(e) => setTeacherFeedback(e.target.value)}
          placeholder="Ví dụ: Bước 1 chưa đúng, cần đặt điều kiện xác định x >= 0 trước rồi mới giải phương trình. Tách bước tính đạo hàm thành 2 bước riêng..."
        />
      </Modal>

      {/* Modal: Xác nhận Regrade khi sửa barem đã chốt */}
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
