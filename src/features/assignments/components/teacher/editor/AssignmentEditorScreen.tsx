import { useAssignmentEditorFlow } from '@/features/assignments/hooks/teacher/useAssignmentEditorFlow'
import {
  CheckOutlined,
  EditOutlined,
  LeftOutlined,
  RightOutlined,
  StarOutlined,
} from '@ant-design/icons'
import { Alert, Button, Splitter } from 'antd'
import { type ReactNode } from 'react'
import { useAssignmentEditorNavigation } from '../../../hooks/teacher/useAssignmentEditorNavigation'
import { useStableSignedUrl } from '../../../hooks/teacher/useStableSignedUrl'
import type { AssignmentEditorScreenProps } from '../../../types/assignmentEditor.types'
import { ASSIGNMENT_MAX_SCORED_QUESTIONS } from '../../../utils/assignmentScoreDistribution'
import '@/shared/components/question-content/rich-editor/assignment-source-editor.css'
import { AssignmentEditorBatchControls } from './AssignmentEditorBatchControls'
import { AssignmentEditorMediaProvider } from './assignmentEditorMedia'
import { AssignmentSourceDocument } from './AssignmentSourceDocument'
import { EditorSaveIndicator } from './EditorSaveIndicator'
import { OriginalExamPreview } from './OriginalExamPreview'
import { QuestionEditor } from './QuestionEditor'
import {
  ReviewQuestionPicker,
  ReviewQuestionStatus,
} from './ReviewQuestionPicker'
import { StudentQuestionPreview } from './StudentQuestionPreview'

export type { SaveAllAssignmentDrafts } from '../../../types/assignmentEditor.types'

function EssayBatchGuard({
  locked,
  children,
}: {
  locked: boolean
  children: ReactNode
}) {
  return (
    <div
      className="assignment-essay-batch-guard"
      inert={locked || undefined}
      aria-busy={locked}
    >
      {children}
    </div>
  )
}

export function AssignmentEditorScreen({
  jobId,
  review,
  onDirtyChange,
  onRefreshReview,
  onSave,
  onSaveScores = async () => undefined,
  onRegisterSaveAll,
  sourceEditing = false,
  onSaveReferenceDraft,
}: AssignmentEditorScreenProps) {
  const flow = useAssignmentEditorFlow({
    jobId,
    review,
    onDirtyChange,
    onRefreshReview,
    onSave,
    onSaveScores,
    onRegisterSaveAll,
    sourceEditing,
    onSaveReferenceDraft,
  })
  const {
    fullscreen,
    activeId,
    sourceCollapsed,
    setSourceCollapsed,
    workspaceMode,
    setWorkspaceMode,
    finishEditing,
    finishingEdit,
    effectiveJobId,
    effectiveAssignmentId,
    isBatchGenerating,
    batchProgress,
    setBatchModalOpen,
    setBatchMode,
    batchTargetCount,
    isBatchSynchronizing,
    draftFlow,
    prepareReferenceContext,
    scoreBounds,
    activeIndex,
    activeQuestion,
    generationModes,
    singleGenerating,
    updateSingleGenerating,
    isEssayLocked,
    essayCount,
    missingRubricDrafts,
    completedRubricCount,
    isAllRubricsCompleted,
  } = flow

  const records = Object.values(draftFlow.records)
  const reconciliationAlert = <AssignmentEditorBatchControls flow={flow} />
  const saveState = {
    saving: records.some((record) => record.saving),
    dirty: records.some((record) => record.dirty),
    error:
      draftFlow.records[activeQuestion?.questionId ?? '']?.error ??
      records.find((record) => record.error)?.error ??
      null,
  }
  const {
    containerRef,
    registerQuestion,
    activateQuestion,
    selectQuestion,
    moveTo,
    workspaceScrollRef,
  } = useAssignmentEditorNavigation(flow, {
    review,
    sourceEditing,
    onRegisterSaveAll,
  })

  const previewPdfUrl = useStableSignedUrl(review.previewPdfUrl)

  if (!draftFlow.drafts.length)
    return (
      <div className="teacher-exam-import__review-layout">
        <Alert type="info" message="Không có câu hỏi để chỉnh sửa." />
      </div>
    )

  const hasOriginalPreview = Boolean(previewPdfUrl)

  if (sourceEditing) {
    const content = (
      <div
        className={`teacher-exam-import__review-layout${
          hasOriginalPreview
            ? sourceCollapsed
              ? ' is-preview-collapsed'
              : ''
            : ' is-ai-source'
        }`}
      >
        {hasOriginalPreview ? (
          <AssignmentSourceDocument
            url={previewPdfUrl}
            collapsed={sourceCollapsed}
            onToggle={() => setSourceCollapsed((current) => !current)}
          />
        ) : null}
        <section
          className="teacher-exam-import__review-workspace"
          aria-label="Danh sách câu hỏi chỉnh sửa"
        >
          <nav
            className="assignment-source-editor__navigator"
            aria-label="Điều hướng câu hỏi"
          >
            {draftFlow.drafts.map((question, index) => (
              <button
                type="button"
                key={question.questionId}
                aria-current={question.questionId === activeId}
                onClick={() => moveTo(index)}
              >
                {index + 1}
              </button>
            ))}
          </nav>
          {reconciliationAlert}
          {!scoreBounds && (
            <Alert
              type="error"
              showIcon
              message={`Không thể phân bổ tổng 10 điểm cho ${review.questions.length} câu hỏi.`}
              description={`Mỗi câu cần ít nhất 0,10 điểm; đề chỉ hỗ trợ tối đa ${ASSIGNMENT_MAX_SCORED_QUESTIONS} câu.`}
            />
          )}
          <div
            ref={containerRef}
            className="teacher-exam-import__question-editor-list"
          >
            {draftFlow.drafts.map((question) => {
              const record = draftFlow.records[question.questionId]
              const active = question.questionId === activeQuestion?.questionId
              return (
                <article
                  key={question.questionId}
                  ref={registerQuestion(question.questionId)}
                  data-question-id={question.questionId}
                  className={`teacher-exam-import__question-card${active ? ' is-active' : ''}`}
                  onFocusCapture={() => activateQuestion(question.questionId)}
                  onPointerDown={() => activateQuestion(question.questionId)}
                >
                  <EssayBatchGuard locked={isEssayLocked(question)}>
                    <QuestionEditor
                      prepareTeacherReferenceContext={
                        onSaveReferenceDraft || effectiveAssignmentId
                          ? () => prepareReferenceContext(question.questionId)
                          : undefined
                      }
                      onRubricGeneratingChange={(generating) =>
                        updateSingleGenerating(question.questionId, generating)
                      }
                      onAiRubricApplied={() => draftFlow.requestSave(question.questionId)}
                      showSaveIndicator
                      jobId={review.job.jobId}
                      visualDirty={record?.dirty || record?.saving}
                      question={question}
                      subjectId={review.subjectId}
                      gradeId={review.gradeLevel}
                      textbookSeriesId={review.textbookSeriesId}
                      dirty={record?.dirty ?? false}
                      isSaving={record?.saving ?? false}
                      errorMessage={record?.error ?? null}
                      hasConflict={Boolean(record?.conflict)}
                      onKeepMine={() =>
                        draftFlow.keepMineAfterConflict(question.questionId)
                      }
                      onTakeServer={() => {
                        void draftFlow.takeServerAfterConflict(question.questionId)
                      }}
                      onChange={(draft) =>
                        draftFlow.updateDraft(question.questionId, draft)
                      }
                      onScoreChange={(score) => {
                        if (!isEssayLocked(question))
                          draftFlow.updateScore(question.questionId, score)
                      }}
                      scoreMin={scoreBounds?.min}
                      scoreMax={scoreBounds?.max}
                      scoreDisabled={!scoreBounds}
                    />
                  </EssayBatchGuard>
                </article>
              )
            })}
          </div>
        </section>
      </div>
    )
    return (
      <AssignmentEditorMediaProvider
        jobId={review.job.jobId}
        figureUrls={review.figureUrls ?? {}}
      >
        <div
          ref={fullscreen.ref}
          className={`assignment-source-editor${fullscreen.expanded ? ' is-expanded' : ''}`}
        >
          <header>
            <strong>
              {hasOriginalPreview
                ? 'Chỉnh sửa đề · Đối chiếu đề gốc'
                : 'Chỉnh sửa đề tạo bằng AI'}
            </strong>
            <button type="button" onClick={() => void fullscreen.toggle()}>
              {fullscreen.isFullscreen
                ? 'Thoát toàn màn hình'
                : 'Toàn màn hình'}
            </button>
          </header>
          {content}
        </div>
      </AssignmentEditorMediaProvider>
    )
  }

  const sourcePane = hasOriginalPreview ? (
    <OriginalExamPreview
      fileName={review.originalFileName}
      previewUrl={previewPdfUrl}
      pageNumber={activeQuestion?.pageNumber}
      collapsed={sourceCollapsed}
      onToggleCollapsed={() => setSourceCollapsed((current) => !current)}
    />
  ) : null

  const workspacePane = (
    <section
      className="teacher-exam-import__review-workspace"
      aria-label="Xem trước và chỉnh sửa câu hỏi"
    >
      {reconciliationAlert}
      <header className="teacher-exam-import__workspace-head">
        <div className="teacher-exam-import__workspace-status-slot">
          {activeQuestion ? (
            <ReviewQuestionStatus question={activeQuestion} />
          ) : null}
          {essayCount > 0 ? (
            <Button
              type="dashed"
              size="small"
              icon={
                isAllRubricsCompleted ? (
                  <CheckOutlined style={{ color: '#059669' }} />
                ) : (
                  <StarOutlined style={{ color: '#6366f1' }} />
                )
              }
              loading={isBatchGenerating || isBatchSynchronizing}
              disabled={singleGenerating.size > 0}
              onClick={() => {
                setBatchMode(missingRubricDrafts.length ? 'missing' : 'all')
                setBatchModalOpen(true)
              }}
              className={`teacher-exam-import__batch-rubric-btn${isBatchGenerating ? ' is-generating' : ''}${isAllRubricsCompleted ? ' is-completed' : ''}`}
              title={
                isAllRubricsCompleted
                  ? `Đã tạo Barem AI cho tất cả ${essayCount} câu tự luận. Click để tạo lại hàng loạt.`
                  : `Tạo tự động Barem AI cho tất cả ${essayCount} câu tự luận trong đề`
              }
            >
              <span className="teacher-exam-import__batch-rubric-label">
                {isBatchSynchronizing ? (
                  <span className="teacher-exam-import__batch-rubric-text">Đang đồng bộ Barem...</span>
                ) : isBatchGenerating ? (
                  <>
                    <span className="teacher-exam-import__batch-rubric-text">Đang tạo</span>{' '}
                    <span className="teacher-exam-import__batch-rubric-count">{`(${batchProgress}/${batchTargetCount || essayCount})`}</span>
                  </>
                ) : isAllRubricsCompleted ? (
                  <>
                    <span className="teacher-exam-import__batch-rubric-text">Đã tạo Barem</span>{' '}
                    <span className="teacher-exam-import__batch-rubric-count">{`(${essayCount}/${essayCount})`}</span>
                  </>
                ) : completedRubricCount > 0 ? (
                  <>
                    <span className="teacher-exam-import__batch-rubric-text">Đã tạo</span>{' '}
                    <span className="teacher-exam-import__batch-rubric-count">{`${completedRubricCount}/${essayCount}`}</span>{' '}
                    <span className="teacher-exam-import__batch-rubric-text">Barem</span>
                  </>
                ) : (
                  <>
                    <span className="teacher-exam-import__batch-rubric-text">Tạo Barem AI</span>{' '}
                    <span className="teacher-exam-import__batch-rubric-count">{`(${essayCount})`}</span>
                  </>
                )}
              </span>
            </Button>
          ) : null}
        </div>
        <div className="teacher-exam-import__workspace-nav">
          <Button
            aria-label="Câu trước"
            disabled={activeIndex <= 0}
            icon={<LeftOutlined />}
            onClick={() => moveTo(activeIndex - 1)}
          />
          <ReviewQuestionPicker
            questions={draftFlow.drafts}
            activeId={activeId}
            onSelect={selectQuestion}
          />
          <Button
            aria-label="Câu tiếp theo"
            disabled={activeIndex === draftFlow.drafts.length - 1}
            icon={<RightOutlined />}
            onClick={() => moveTo(activeIndex + 1)}
          />
        </div>
        <div className="teacher-exam-import__workspace-actions">
          <EditorSaveIndicator
            dirty={saveState.dirty}
            saving={saveState.saving}
            error={saveState.error}
            manual={workspaceMode === 'edit'}
          />
          {workspaceMode === 'preview' ? (
            <Button
              type="primary"
              icon={<EditOutlined aria-hidden />}
              onClick={() => setWorkspaceMode('edit')}
            >
              Sửa
            </Button>
          ) : (
            <Button
              type="primary"
              icon={<CheckOutlined aria-hidden />}
              loading={finishingEdit}
              title="Lưu câu hỏi và barem"
              onClick={() => void finishEditing()}
            >
              Xong
            </Button>
          )}
        </div>
      </header>
      {!scoreBounds && (
        <Alert
          type="error"
          showIcon
          message={`Không thể phân bổ tổng 10 điểm cho ${review.questions.length} câu hỏi.`}
          description={`Mỗi câu cần ít nhất 0,10 điểm; đề chỉ hỗ trợ tối đa ${ASSIGNMENT_MAX_SCORED_QUESTIONS} câu.`}
        />
      )}
      {draftFlow.drafts
        .filter(
          (question) =>
            question.questionId === activeQuestion?.questionId ||
            singleGenerating.has(question.questionId),
        )
        .map((question) => {
          const active = question.questionId === activeQuestion?.questionId
          const mode =
            generationModes.current.get(question.questionId) ?? workspaceMode
          return (
            <div
              key={question.questionId}
              className="assignment-question-workspace"
              hidden={!active}
            >
              {mode === 'preview' && draftFlow.records[question.questionId]?.conflict ? (
                <Alert
                  type="warning"
                  showIcon
                  title={draftFlow.records[question.questionId]?.error ?? 'Câu hỏi này vừa được cập nhật ở nơi khác.'}
                  description="Chọn bản muốn giữ: bản của bạn sẽ ghi đè bản trên máy chủ, hoặc tải bản mới nhất và bỏ chỉnh sửa chưa lưu."
                  action={(
                    <>
                      <Button size="small" type="primary" onClick={() => draftFlow.keepMineAfterConflict(question.questionId)}>Giữ bản của tôi</Button>
                      <Button size="small" style={{ marginLeft: 8 }} onClick={() => { void draftFlow.takeServerAfterConflict(question.questionId) }}>Tải bản mới nhất</Button>
                    </>
                  )}
                />
              ) : null}
              {mode === 'preview' ? (
                <EssayBatchGuard locked={isEssayLocked(question)}>
                  <StudentQuestionPreview
                    prepareTeacherReferenceContext={
                      onSaveReferenceDraft || effectiveAssignmentId
                        ? () => prepareReferenceContext(question.questionId)
                        : undefined
                    }
                    onRubricGeneratingChange={(generating) =>
                      updateSingleGenerating(question.questionId, generating)
                    }
                    jobId={effectiveJobId}
                    visualDirty={draftFlow.records[question.questionId]?.dirty || draftFlow.records[question.questionId]?.saving}
                    scrollRef={active ? workspaceScrollRef : undefined}
                    question={question}
                    onStartEdit={() => setWorkspaceMode('edit')}
                    onChange={(draft) => {
                      if (!isEssayLocked(question))
                        draftFlow.updateDraft(question.questionId, draft)
                    }}
                  />
                </EssayBatchGuard>
              ) : (
                <div
                  ref={active ? workspaceScrollRef : undefined}
                  className="teacher-exam-import__workspace-body"
                >
                  <article
                    className="teacher-exam-import__question-card is-active"
                    data-question-id={question.questionId}
                  >
                    <EssayBatchGuard locked={isEssayLocked(question)}>
                      <QuestionEditor
                        prepareTeacherReferenceContext={
                          onSaveReferenceDraft || effectiveAssignmentId
                            ? () => prepareReferenceContext(question.questionId)
                            : undefined
                        }
                        onRubricGeneratingChange={(generating) =>
                          updateSingleGenerating(
                            question.questionId,
                            generating,
                          )
                        }
                        onAiRubricApplied={() => draftFlow.requestSave(question.questionId)}
                        showAiAssist
                        jobId={effectiveJobId}
                        visualDirty={draftFlow.records[question.questionId]?.dirty || draftFlow.records[question.questionId]?.saving}
                        question={question}
                        subjectId={review.subjectId}
                        gradeId={review.gradeLevel}
                        textbookSeriesId={review.textbookSeriesId}
                        errorMessage={
                          draftFlow.records[question.questionId]?.error ?? null
                        }
                        hasConflict={Boolean(
                          draftFlow.records[question.questionId]?.conflict,
                        )}
                        onKeepMine={() =>
                          draftFlow.keepMineAfterConflict(question.questionId)
                        }
                        onTakeServer={() => {
                          void draftFlow.takeServerAfterConflict(
                            question.questionId,
                          )
                        }}
                        onChange={(draft) => {
                          if (!isEssayLocked(question))
                            draftFlow.updateDraft(question.questionId, draft)
                        }}
                        onScoreChange={(score) => {
                          if (!isEssayLocked(question))
                            draftFlow.updateScore(question.questionId, score)
                        }}
                        scoreMin={scoreBounds?.min}
                        scoreMax={scoreBounds?.max}
                        scoreDisabled={!scoreBounds}
                      />
                    </EssayBatchGuard>
                  </article>
                </div>
              )}
            </div>
          )
        })}
    </section>
  )

  const wrapPanes = (content: ReactNode, layoutClass = '') => (
    <AssignmentEditorMediaProvider
      jobId={review.job.jobId}
      figureUrls={review.figureUrls ?? {}}
    >
      <div className={`teacher-exam-import__review-layout${layoutClass}`}>
        {content}
      </div>
    </AssignmentEditorMediaProvider>
  )

  // AI jobs have no original PDF — full-width workspace only (do not use is-source-collapsed:
  // that class reserves a 48px rail for a collapsed preview pane).
  if (!hasOriginalPreview) return wrapPanes(workspacePane, ' is-ai-source')

  if (sourceCollapsed)
    return wrapPanes(
      <>
        {sourcePane}
        {workspacePane}
      </>,
      ' is-source-collapsed',
    )

  return wrapPanes(
    <Splitter className="teacher-exam-import__splitter">
      <Splitter.Panel defaultSize="42%" min="280" max="72%">
        {sourcePane}
      </Splitter.Panel>
      <Splitter.Panel min="360">{workspacePane}</Splitter.Panel>
    </Splitter>,
  )
}
