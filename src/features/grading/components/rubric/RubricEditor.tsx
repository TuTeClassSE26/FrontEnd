import { AssignmentRichTextEditor } from '@/features/assignments'
import { QueryBoundary } from '@/shared/components/QueryBoundary'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import {
BulbOutlined,
CheckCircleOutlined,
DeleteOutlined,
EditOutlined,
PlusOutlined,
StarOutlined
} from '@ant-design/icons'
import { useState } from 'react'
import { RubricAnswerConfirmModal } from './RubricAnswerConfirmModal'
import { Alert,Button,Collapse,InputNumber,Segmented,Space,Spin,Switch,Tag,Tooltip } from 'antd'
import { useRubricEditor } from '../../hooks/useRubricEditor'
import { useTeacherReferencePreviews } from '../../hooks/useTeacherReferencePreviews'
import { attachRubricReference } from '../../services/rubricTeacherReference'
import type { RubricEditorProps } from '../../types/rubricEditor.types'
import './rubric-editor.css'
import { CommonPitfallsPanel } from './CommonPitfallsPanel'
import { RubricReviewWarnings } from './RubricReviewWarnings'
import { RubricEditorDialogs } from './RubricEditorDialogs'
export { getRubricCacheKey } from '../../utils/rubricEditor'

const OPTIONAL_STEP_HINT='Tắt khi đây là bước trình bày phụ: học sinh bỏ qua bước này nhưng làm đúng các bước sau vẫn được tính điểm bước này.'

function RubricEditorView(props: RubricEditorProps) {
  const {
    conflictSnapshot,
    keepLocalConflict,
    referenceContent,
    handleAnswerWithAttachmentsEdit,
    maxScore,
    sessionInfo,
    finalAnswerLabel,
    isEditing,
    setIsEditing,
    startEditingMode,
    methods,
    activeMethodIndex,
    setActiveMethodIndex,
    isOfficial,
    hasBackendConflict,
    setSyncVersion,
    confirmRetryRef,
    isGenerating,
    isSaving,
    isRegradeModalOpen,
    setIsRegradeModalOpen,
    pendingRubricToSave,
    commonPitfalls,
    reviewWarnings,
    finalAnswer,
    finalAnswerSource,
    isFeedbackModalOpen,
    setIsFeedbackModalOpen,
    teacherFeedback,
    setTeacherFeedback,
    savingRef,
    regradeState,
    regradeOperationRef,
    isCurrent,
    beginRegradePolling,
    currentSteps,
    currentTotal,
    handleUpdateMethodName,
    handleSetPrimaryMethod,
    handleAddMethod,
    handleDeleteMethod,
    handleSaveRubric,
    handleAddStep,
    handleUpdateStep,
    handleDeleteStep,
    handleTriggerAiGeneration,
    executeSave,
    hasExistingSteps,
  }=useRubricEditor(props)
  const [methodCardOpen, setMethodCardOpen]=useState(false)
  // While authoring, a generation waits for the teacher to confirm the question and answer. Grading is not affected.
  const [pendingGeneration, setPendingGeneration]=useState<{ feedback?: string }|null>(null)
  const requestGeneration=(feedback?: string) => {
    if(props.confirmGeneration) setPendingGeneration({ feedback })
    else void handleTriggerAiGeneration(feedback)
  }
  const showMethodCard=methods.length>0&&(props.autosave
    ? methods.length>1||Boolean(methods[0]?.methodName)||methodCardOpen
    : isEditing||methods.some((m) => m.steps.length>0||Boolean(m.methodName)))
  const baremTexts = methods.flatMap(method => [method.methodName, ...method.steps.flatMap(step => [step.description, step.solutionKey ?? '', step.criteria ?? ''])]).join('\n')
  const resolveReferencePreview = useTeacherReferencePreviews(`${finalAnswer}\n${referenceContent ?? ''}\n${teacherFeedback}\n${baremTexts}`)
  // Read-only rendering resolves server-managed files through figureUrls (marker -> signed URL).
  const figuresFor = (text?: string) => Object.fromEntries(
    (text?.match(/teacher-reference-(?:[0-9a-f-]{36}|local-[0-9a-f-]{36})\.[a-z0-9]+/gi) ?? [])
      .flatMap(src => { const url = resolveReferencePreview(src); return url ? [[src, url]] : [] }))
  return (
    <Spin spinning={isGenerating} description="Đang xử lý lời giải và tạo Barem..." size="large">
      <div className="rubric-editor-container" inert={isGenerating || undefined} aria-busy={isGenerating}>
        {hasBackendConflict&&!props.autosave&&<Alert type="warning" showIcon title="Có Barem mới từ máy chủ. Các chỉnh sửa của bạn được giữ lại."
          description={conflictSnapshot?.steps.map(step => `${step.description} (${step.maxScore})`).join('; ')}
          action={<Space><Button disabled={isSaving} onClick={() => { confirmRetryRef.current=null; setIsRegradeModalOpen(false); setSyncVersion(value => value+1) }}>Tải bản máy chủ</Button>{conflictSnapshot&&<Button disabled={isSaving} onClick={keepLocalConflict}>Giữ bản chỉnh sửa</Button>}</Space>} />}
        {regradeState&&<Alert showIcon type={regradeState==='failed'||regradeState==='unauthorized'? 'error':regradeState==='completed'? 'success':'info'}
          title={{ processing: 'Đang chấm lại bài nộp...', retrying: 'Đang thử đồng bộ kết quả chấm lại...', completed: 'Đã đồng bộ kết quả chấm lại.', failed: 'Chấm lại thất bại. Kết quả hiện có đã được tải lại.', unknown: 'Chưa xác định được kết quả chấm lại. Vui lòng thử đồng bộ lại.', unauthorized: 'Không có quyền tải tiến trình chấm lại. Vui lòng kiểm tra đăng nhập.' }[regradeState]}
          action={(regradeState==='unknown'||regradeState==='failed')&&<Button onClick={() => { const operation=regradeOperationRef.current; if(operation&&isCurrent(operation.epoch)) beginRegradePolling(operation.jobId, operation.epoch) }}>Đồng bộ lại</Button>} />}

        <Collapse
          defaultActiveKey={['rubric-main']}
          className="rubric-main-collapse"
          items={[
            {
              key: 'rubric-main',
              forceRender: true,
              label: (
                <div className="rubric-editor-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <h4 style={{ margin: 0 }}>
                      <BulbOutlined style={{ color: '#6366f1' }} />
                      {hasExistingSteps? 'Đáp án & Barem':'Đáp án'}
                    </h4>
                    {sessionInfo?.lessonTitle&&(
                      <Tag color="blue" className="rubric-session-tag">
                        {sessionInfo.gradeLevel? `${sessionInfo.gradeLevel} · `:''}
                        {sessionInfo.chapterTitle? `${sessionInfo.chapterTitle} · `:''}
                        {sessionInfo.lessonTitle}
                      </Tag>
                    )}
                    {hasExistingSteps&&(
                      isOfficial? (
                        <Tag color="green" icon={<CheckCircleOutlined />}>
                          Chính thức
                        </Tag>
                      ):!props.autosave&&(
                        <Tag color="orange">
                          Bản nháp
                        </Tag>
                      )
                    )}
                  </div>

                  <Space wrap onClick={(e) => e.stopPropagation()}>
                    {hasExistingSteps&&(
                      <>
                        <Button
                          type="primary"
                          icon={<StarOutlined />}
                          loading={isGenerating}
                          disabled={isSaving}
                          onClick={() => setIsFeedbackModalOpen(true)}
                          className="btn-ai-suggest-primary"
                        >
                          Tạo lại bằng AI
                        </Button>
                        {isEditing&&(
                          <>
                          {!props.autosave&&!props.hideLockAction&&(
                            <Button
                              type="primary"
                              icon={<CheckCircleOutlined />}
                              loading={isSaving}
                              disabled={isGenerating}
                              onClick={() => handleSaveRubric(true)}
                              className="btn-lock-rubric"
                            >
                              Chốt
                            </Button>
                          )}
                          </>
                        )}
                      </>
                    )}
                  </Space>
                </div>
              ),
              children: (
                <div className="rubric-main-body">
                  {/* Top Unified Section: Đáp án chuẩn & Insights */}
                  <div className="rubric-top-section">
                    <div className="rubric-final-answer-header">
                      <span className="insights-label">
                        <strong>Đáp án chuẩn</strong>
                      </span>
                      {finalAnswerSource==='TEACHER'? (
                        <Tag color="purple" icon={<EditOutlined />}>
                          Giáo viên sửa
                        </Tag>
                      ):(
                        <Tag color="blue" icon={<StarOutlined />}>
                          AI gợi ý
                        </Tag>
                      )}
                    </div>

                    {isEditing? (
                      <AssignmentRichTextEditor
                        label={finalAnswerLabel}
                        value={[finalAnswer, referenceContent ?? ''].filter(Boolean).join('\n\n')}
                        onChange={(val) => handleAnswerWithAttachmentsEdit(val)}
                        enableAttachments={true}
                        attachmentsBelow
                        onUploadAttachment={attachRubricReference}
                        resolveAttachment={resolveReferencePreview}
                        compact
                      />
                    ):(
                      <div
                        className="rubric-view-editor-wrapper"
                        style={{ cursor: 'pointer', position: 'relative' }}
                        title="Nhấp vào đây để nhập đáp án chuẩn"
                      >
                        <AssignmentRichTextEditor
                          label={finalAnswerLabel}
                          value={[finalAnswer, referenceContent ?? ''].filter(Boolean).join('\n\n') || 'Nhập đáp án tại đây'}
                          onChange={() => { }}
                          readOnly
                          onRequestEdit={startEditingMode}
                          enableAttachments={true}
                          attachmentsBelow
                          onUploadAttachment={attachRubricReference}
                          resolveAttachment={resolveReferencePreview}
                          compact
                        />

                      </div>
                    )}

                    {!isOfficial&&<RubricReviewWarnings warnings={reviewWarnings} />}
                    <CommonPitfallsPanel pitfalls={commonPitfalls} />
                  </div>

                  {/* Unified Method Selector & Description Header */}
                  {!showMethodCard&&props.autosave&&methods.length>0&&(
                    <Button
                      type="link"
                      size="small"
                      icon={<PlusOutlined />}
                      onClick={() => setMethodCardOpen(true)}
                    >
                      Thêm phương pháp giải
                    </Button>
                  )}
                  {showMethodCard&&(
                    <div className="rubric-method-header-card">
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, paddingBottom: 10, borderBottom: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                          <span className="insights-label" style={{ fontSize: 13.5 }}>
                            <strong>Phương pháp giải:</strong>
                          </span>
                          <Segmented
                            size="small"
                            value={activeMethodIndex}
                            onChange={(val) => setActiveMethodIndex(Number(val))}
                            options={methods.map((m, idx) => ({
                              label: (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', fontWeight: idx===activeMethodIndex? 700:500 }}>
                                  Cách {idx+1}
                                  {m.isPrimary&&(
                                    <Tag color="blue" style={{ marginLeft: 2, marginRight: 0, padding: '0 4px', fontSize: 10, lineHeight: '16px', fontWeight: 600 }}>
                                      Chính
                                    </Tag>
                                  )}
                                </span>
                              ),
                              value: idx,
                            }))}
                          />
                          {isEditing&&(
                            <Space size={4}>
                              <Button
                                size="small"
                                type="text"
                                icon={<PlusOutlined />}
                                onClick={handleAddMethod}
                                title="Thêm cách giải mới"
                              />
                              <Button
                                size="small"
                                type="text"
                                danger
                                icon={<DeleteOutlined />}
                                onClick={() => handleDeleteMethod(activeMethodIndex)}
                                title="Xóa phương pháp giải và các bước của nó"
                                aria-label="Xóa phương pháp giải"
                              />
                            </Space>
                          )}
                        </div>

                        {isEditing? (
                          <Space size={6} style={{ fontSize: 12.5, color: '#334155', fontWeight: 500 }}>
                            <span>Đặt làm cách chính</span>
                            <Switch
                              size="small"
                              checked={methods[activeMethodIndex]?.isPrimary??false}
                              onChange={() => handleSetPrimaryMethod(activeMethodIndex)}
                            />
                          </Space>
                        ):methods[activeMethodIndex]?.isPrimary? (
                          <Tag color="blue" style={{ fontWeight: 600 }}>Cách chính</Tag>
                        ):null}
                      </div>

                      {/* Active Method Content / Description directly underneath */}
                      <div style={{ marginTop: 12 }}>
                        {isEditing? (
                          <div>
                            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                              Nội dung phương pháp:
                            </label>
                            <AssignmentRichTextEditor
                              label="Mô tả phương pháp giải"
                              value={methods[activeMethodIndex]?.methodName??''}
                              onChange={(val) => handleUpdateMethodName(activeMethodIndex, val)}
                              enableAttachments={true}
                              onUploadAttachment={attachRubricReference}
                              resolveAttachment={resolveReferencePreview}
                              compact
                            />
                          </div>
                        ):(
                          methods[activeMethodIndex]?.methodName? (
                            <div className="rubric-view-content" aria-label="Nội dung phương pháp giải">
                              <AssignmentRichContent content={methods[activeMethodIndex].methodName} figureUrls={figuresFor(methods[activeMethodIndex].methodName)} />
                            </div>
                          ):null
                        )}
                      </div>
                    </div>
                  )}

                  {/* Bảng Barem chi tiết */}
                  <div className="rubric-steps-list">
                    {!hasExistingSteps? (
                      <div className="rubric-empty-inline" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, margin: '8px 0', fontSize: 12.5, color: '#64748b' }}>
                        <span>Chưa có barem chi tiết (không bắt buộc).</span>
                        <Button
                          type="link"
                          size="small"
                          icon={<StarOutlined />}
                          loading={isGenerating}
                          disabled={isSaving}
                          onClick={() => {
                            if(!isEditing) setIsEditing(true)
                            requestGeneration()
                          }}
                        >
                          Tạo barem bằng AI
                        </Button>
                        <span aria-hidden="true">·</span>
                        <Button
                          type="link"
                          size="small"
                          icon={<PlusOutlined />}
                          onClick={() => {
                            if(!isEditing) setIsEditing(true)
                            handleAddStep()
                          }}
                        >
                          Thêm bước thủ công
                        </Button>
                      </div>
                    ):(
                      currentSteps.map((step, idx) => {
                        const stepNum=idx+1
                        return (
                          <div key={stepNum} className="rubric-step-row-item">
                            <div className="rubric-step-badge">Bước {stepNum}</div>
                            <div className="rubric-step-body">
                              <div className="rubric-step-row">
                                <div className="rubric-step-desc">
                                  <label>Bước giải:</label>
                                  {isEditing? (
                                    <AssignmentRichTextEditor
                                      label={`Bước giải ${stepNum}`}
                                      value={step.description}
                                      onChange={(val) => handleUpdateStep(idx, { description: val })}
                                      enableAttachments={true}
                                      onUploadAttachment={attachRubricReference}
                                      resolveAttachment={resolveReferencePreview}
                                      compact
                                    />
                                  ):(
                                    <div className="rubric-view-content" aria-label="Nội dung bước giải">
                                      <AssignmentRichContent content={step.description||'Chưa có mô tả bước giải'} figureUrls={figuresFor(step.description)} />
                                    </div>
                                  )}
                                </div>
                                <div className="rubric-step-score">
                                  <label>Điểm:</label>
                                  {isEditing? (
                                    <InputNumber
                                      min={0.01}
                                      max={maxScore}
                                      step={0.25}
                                      value={step.maxScore}
                                      onChange={(val) => handleUpdateStep(idx, { maxScore: val===null? 0:Number(val) })}
                                      style={{ width: 85 }}
                                    />
                                  ):(
                                    <Tag color="blue" style={{ fontWeight: 600, margin: 0, padding: '4px 8px', fontSize: 13 }}>
                                      {step.maxScore} điểm
                                    </Tag>
                                  )}
                                  {isEditing? (
                                    <Tooltip title={OPTIONAL_STEP_HINT}>
                                      <span className="rubric-step-mandatory">
                                        <Switch
                                          size="small"
                                          checked={step.isMandatory!==false}
                                          onChange={(checked) => handleUpdateStep(idx, { isMandatory: checked })}
                                          aria-label={`Bước ${stepNum} bắt buộc`}
                                        />
                                        Bắt buộc
                                      </span>
                                    </Tooltip>
                                  ):step.isMandatory===false&&(
                                    <Tooltip title={OPTIONAL_STEP_HINT}>
                                      <Tag className="rubric-step-optional-tag">Không bắt buộc</Tag>
                                    </Tooltip>
                                  )}
                                </div>
                                {isEditing&&(
                                  <Button
                                    danger
                                    type="text"
                                    icon={<DeleteOutlined />}
                                    onClick={() => handleDeleteStep(idx)}
                                    title="Xóa bước"
                                    style={{ marginTop: 20 }}
                                  />
                                )}
                              </div>

                              <div className="rubric-step-extra">
                                <label>Cách làm:</label>
                                {isEditing? (
                                  <AssignmentRichTextEditor
                                    label={`Cách làm bước ${stepNum}`}
                                    value={step.solutionKey||''}
                                    onChange={(val) => handleUpdateStep(idx, { solutionKey: val })}
                                    enableAttachments={true}
                                    onUploadAttachment={attachRubricReference}
                                    resolveAttachment={resolveReferencePreview}
                                    compact
                                  />
                                ):step.solutionKey?.trim()? (
                                  <div className="rubric-view-content" aria-label="Đáp án mẫu / công thức chuẩn">
                                    <AssignmentRichContent content={step.solutionKey} figureUrls={figuresFor(step.solutionKey)} />
                                  </div>
                                ):null}
                              </div>
                            </div>
                          </div>
                        )
                      })
                    )}
                  </div>

                  {/* 4. Footer & Score Summary */}
                  {hasExistingSteps&&(
                    <div className="rubric-editor-footer">
                      {isEditing? (
                        <Button icon={<PlusOutlined />} onClick={handleAddStep}>
                          Thêm bước chấm
                        </Button>
                      ):<div />}
                      <div className="rubric-score-summary">
                        Tổng điểm: <strong>{currentTotal.toFixed(2)}</strong> / {maxScore} điểm
                        {Math.abs(currentTotal-maxScore)>0.05&&(
                          <span className="score-mismatch-warning">⚠️ Lệch điểm</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ),
            },
          ]}
        />

      </div>
      <RubricEditorDialogs {...{ isFeedbackModalOpen, isGenerating, setIsFeedbackModalOpen, teacherFeedback, handleTriggerAiGeneration: requestGeneration, setTeacherFeedback, isRegradeModalOpen, savingRef, setIsRegradeModalOpen, confirmRetryRef, isSaving, pendingRubricToSave, executeSave }} />
      {pendingGeneration&&<RubricAnswerConfirmModal
        items={[{ label: props.confirmGeneration ?? '', answer: [finalAnswer, referenceContent ?? ''].filter(Boolean).join('\n\n') }]}
        onCancel={() => setPendingGeneration(null)}
        onConfirm={() => {
          setPendingGeneration(null)
          void handleTriggerAiGeneration(pendingGeneration.feedback)
        }}
      />}
    </Spin>
  )
}

export function RubricEditor(props: RubricEditorProps) {
  return <QueryBoundary><RubricEditorView {...props} /></QueryBoundary>
}
