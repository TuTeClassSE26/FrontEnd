import { CheckOutlined, EditOutlined, LeftOutlined, RightOutlined, StarOutlined } from '@ant-design/icons'
import { Alert, Button, Splitter, message } from 'antd'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { generateRubricApi, generateRubricsBatchApi, getRubricCacheKey, normalizeRubricPayload } from '@/features/grading'
import { clearBatchRubricPending, isBatchRubricPending, markBatchRubricPending, subscribeBatchRubricStore } from '../../../utils/batchRubricStore'
import { subscribeRubricBatchCompleted } from '@/shared/services/realtime/appHubConnection'
import { useActiveQuestionByScroll } from '../../../hooks/teacher/useActiveQuestionByScroll'
import { useAssignmentFullscreen } from '../../../hooks/teacher/useAssignmentFullscreen'
import { useAssignmentQuestionDrafts } from '../../../hooks/teacher/useAssignmentQuestionDrafts'
import { useWorkspaceQuestionScrollNav } from '../../../hooks/teacher/useWorkspaceQuestionScrollNav'
import { assignmentScoreBounds, ASSIGNMENT_MAX_SCORED_QUESTIONS } from '../../../utils/assignmentScoreDistribution'
import type { AssignmentQuestion, UpdateAssignmentQuestionInput } from '../../../types/assignmentQuestion.types'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import { AssignmentSourceDocument } from './AssignmentSourceDocument'
import { EditorSaveIndicator } from './EditorSaveIndicator'
import { OriginalExamPreview } from './OriginalExamPreview'
import { QuestionEditor } from './QuestionEditor'
import { AssignmentEditorMediaProvider } from './assignmentEditorMedia'
import { ReviewQuestionPicker, ReviewQuestionStatus } from './ReviewQuestionPicker'
import { StudentQuestionPreview } from './StudentQuestionPreview'
import { restoreImportedContent } from './mathliveContent'
import './assignment-source-editor.css'

export type SaveAllAssignmentDrafts = () => Promise<boolean>
type WorkspaceMode = 'preview' | 'edit'

interface AssignmentEditorScreenProps {
  jobId?: string
  sourceEditing?: boolean
  review: AssignmentReview
  onDirtyChange: (dirty: boolean) => void
  onSave: (questionId: string, input: UpdateAssignmentQuestionInput) => Promise<AssignmentQuestion>
  onSaveScores?: (questions: Array<{ questionId: string; score: number }>) => Promise<unknown>
  onRegisterSaveAll: (handler: SaveAllAssignmentDrafts | null) => void
}

export function AssignmentEditorScreen({ jobId, review, onDirtyChange, onSave, onSaveScores = async () => undefined, onRegisterSaveAll, sourceEditing = false }: AssignmentEditorScreenProps) {
  const fullscreen = useAssignmentFullscreen()
  const firstId = review.questions[0]?.questionId ?? ''
  const [activeId, setActiveId] = useState(firstId)
  const [sourceCollapsed, setSourceCollapsed] = useState(false)
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('preview')

  const effectiveJobId = jobId || review.job?.jobId || (review.job as any)?.assignmentId || 'draft'
  const effectiveAssignmentId = (review.job as any)?.assignmentId || review.job?.jobId || jobId || ''

  const [isBatchGenerating, setIsBatchGenerating] = useState(() => isBatchRubricPending(effectiveJobId) || isBatchRubricPending(effectiveAssignmentId))
  const [batchProgress, setBatchProgress] = useState(0)

  useEffect(() => {
    const checkState = () => {
      setIsBatchGenerating(isBatchRubricPending(effectiveJobId) || isBatchRubricPending(effectiveAssignmentId))
    }
    checkState()
    return subscribeBatchRubricStore(checkState)
  }, [effectiveJobId, effectiveAssignmentId])

  const draftFlow = useAssignmentQuestionDrafts({ jobId: effectiveJobId, questions: review.questions, onDirtyChange, onSave, onSaveScores })
  const scoreBounds = assignmentScoreBounds(review.questions.length)
  const questionIds = useMemo(() => review.questions.map((question) => question.questionId), [review.questions])
  const activeIndex = Math.max(0, questionIds.indexOf(activeId))
  const activeQuestion = draftFlow.drafts[activeIndex]
  const activeRecord = activeQuestion ? draftFlow.records[activeQuestion.questionId] : undefined

  const essayDrafts = useMemo(() => draftFlow.drafts.filter((q) => q.type === 'ESSAY'), [draftFlow.drafts])
  const essayCount = essayDrafts.length
  const completedRubricCount = useMemo(
    () =>
      essayDrafts.filter(
        (q) =>
          Boolean(q.rubric?.steps?.length) ||
          Boolean(q.rubric?.methods?.length) ||
          Boolean(q.rubric?.finalAnswer?.trim()) ||
          Boolean(q.explanation?.trim()),
      ).length,
    [essayDrafts],
  )
  const isAllRubricsCompleted = essayCount > 0 && completedRubricCount === essayCount

  // SignalR Subscriptions for Async Batch Rubric Generation (RabbitMQ Worker -> C# SignalR -> Frontend)
  useEffect(() => {
    const unsubCompleted = subscribeRubricBatchCompleted((payload) => {
      const pJobId = payload.jobId || (payload as any).job_id || (payload as any).JobId
      const pAssignmentId = payload.assignmentId || (payload as any).assignment_id || (payload as any).AssignmentId

      const candidateIds = new Set(
        [
          jobId,
          review.job?.jobId,
          (review.job as any)?.jobId,
          (review.job as any)?.assignmentId,
          effectiveJobId,
        ].filter(Boolean) as string[],
      )

      if (pJobId || pAssignmentId) {
        const isMatching = (pJobId && candidateIds.has(pJobId)) || (pAssignmentId && candidateIds.has(pAssignmentId))
        if (!isMatching) return
      }

      setIsBatchGenerating(false)
      setBatchProgress(0)

      if (payload.status === 'FAILED') {
        message.error('Tạo Barem AI thất bại. Vui lòng thử lại.')
        return
      }

      if (payload.rubrics?.length) {
        let appliedCount = 0
        payload.rubrics.forEach((rawGen) => {
          const targetId = rawGen.questionId || (rawGen as any).question_id || (rawGen as any).QuestionId
          if (!targetId) return

          const question = draftFlow.drafts.find((q) => String(q.questionId).trim() === String(targetId).trim())
          if (!question) return

          appliedCount += 1
          const normalizedRubric = normalizeRubricPayload(rawGen)
          const extractedFinalAnswer = normalizedRubric.finalAnswer || question.explanation
          const updatedExplanation = extractedFinalAnswer || question.explanation

          draftFlow.updateDraft(question.questionId, {
            ...question,
            rubric: normalizedRubric,
            explanation: updatedExplanation,
            preservedEssayExplanation: updatedExplanation,
          })

          if (typeof window !== 'undefined') {
            try {
              const cacheKey = getRubricCacheKey(effectiveJobId, question.questionId, question.content)
              sessionStorage.setItem(cacheKey, JSON.stringify(normalizedRubric))
            } catch {
              // Ignore cache error
            }
          }
        })
        message.success(`Đã nhận kết quả tạo Barem AI thành công cho ${appliedCount} câu tự luận!`)
      }
    })

    return () => {
      unsubCompleted()
    }
  }, [draftFlow, effectiveJobId, jobId, review.job])

  const handleBatchGenerateRubrics = async () => {
    if (!essayCount || isBatchGenerating) return
    setIsBatchGenerating(true)
    setBatchProgress(0)

    const effectiveJobId = jobId || review.job?.jobId || (review.job as any)?.jobId || (review.job as any)?.assignmentId || ''
    const effectiveAssignmentId = (review.job as any)?.assignmentId || review.job?.jobId || jobId || ''
    const questionIds = essayDrafts.map((q) => q.questionId)

    markBatchRubricPending(effectiveJobId)
    if (effectiveAssignmentId) markBatchRubricPending(effectiveAssignmentId)

    try {
      const res = await generateRubricsBatchApi({
        jobId: effectiveJobId,
        assignmentId: effectiveAssignmentId,
        questionIds,
      })
      const batchJobId =
        (res as any)?.batchJobId ||
        (res as any)?.BatchJobId ||
        (res as any)?.data?.batchJobId ||
        (res as any)?.data?.BatchJobId ||
        (res as any)?.id
      if (batchJobId || res) {
        const msg = (res as any)?.message || (res as any)?.Message || `Đang tạo Barem AI cho ${essayCount} câu tự luận...`
        message.info(msg)
        return
      }
    } catch (batchErr: any) {
      const status = batchErr?.response?.status
      const errorData = batchErr?.response?.data
      console.error('❌ Batch API (/api/v1/rubrics/generate-batch) error:', {
        status,
        statusText: batchErr?.response?.statusText,
        data: errorData,
        message: batchErr?.message,
      })
      console.warn('Batch trigger endpoint failed or returned error, executing direct HTTP fallback:', batchErr)
    }

    // Fallback: Direct HTTP loop if C# batch endpoint is not yet active
    let successCount = 0
    try {
      for (let i = 0; i < essayDrafts.length; i += 1) {
        const question = essayDrafts[i]
        setBatchProgress(i + 1)
        if (!question.content?.trim()) continue

        try {
          const generated = await generateRubricApi({
            questionContent: question.content,
            maxScore: question.score || 1,
            assignmentId: effectiveAssignmentId || undefined,
            questionId: question.questionId || undefined,
          })
          if (generated) {
            successCount += 1
            const rawGen = (generated as any)?.data || (generated as any)?.result || generated
            const extractedFinalAnswer =
              (rawGen.finalAnswer as string) ||
              (rawGen.final_answer as string) ||
              (rawGen.solutionSummary as string) ||
              ''

            const updatedExplanation = extractedFinalAnswer || question.explanation

            draftFlow.updateDraft(question.questionId, {
              ...question,
              rubric: rawGen,
              explanation: updatedExplanation,
              preservedEssayExplanation: updatedExplanation,
            })

            if (typeof window !== 'undefined') {
              try {
                const cacheKey = getRubricCacheKey(effectiveJobId, question.questionId, question.content)
                sessionStorage.setItem(cacheKey, JSON.stringify(rawGen))
              } catch {
                // Ignore cache error
              }
            }
          }
        } catch (err) {
          console.warn(`Batch rubric generation failed for question ${question.questionId}:`, err)
        }
      }
      message.success(`Đã tự động tạo Barem AI cho ${successCount}/${essayCount} câu tự luận!`)
    } catch {
      message.error('Có lỗi xảy ra khi tạo Barem hàng loạt.')
    } finally {
      setIsBatchGenerating(false)
      setBatchProgress(0)
    }
  }
  const records = Object.values(draftFlow.records)
  const saveState = {
    saving: records.some((record) => record.saving),
    dirty: records.some((record) => record.dirty),
    error: activeRecord?.error ?? records.find((record) => record.error)?.error ?? null,
  }
  const { containerRef, registerQuestion, activateQuestion } = useActiveQuestionByScroll({
    questionIds,
    activeId: activeQuestion?.questionId ?? '',
    onActiveChange: setActiveId,
  })

  useEffect(() => {
    if (!questionIds.length) setActiveId('')
    else if (!questionIds.includes(activeId)) setActiveId(questionIds[0])
  }, [activeId, questionIds])

  useEffect(() => {
    for (const draft of draftFlow.drafts) {
      const original = review.questions.find((question) => question.questionId === draft.questionId)?.content
      const restored = restoreImportedContent(draft.content, original)
      if (restored !== draft.content) draftFlow.updateDraft(draft.questionId, { ...draft, content: restored })
    }
  }, [draftFlow, review.questions])

  const saveAllForTransition = useCallback(async () => {
    const result = await draftFlow.saveAll()
    if (result.success) return true
    const firstFailed = result.failedIds[0]
    if (firstFailed) {
      if (sourceEditing) activateQuestion(firstFailed, true)
      else {
        setActiveId(firstFailed)
        setWorkspaceMode('edit')
      }
    }
    void message.error(`Không thể lưu ${result.failedIds.length} câu hỏi. Vui lòng kiểm tra lại.`)
    return false
  }, [activateQuestion, draftFlow, sourceEditing])

  useEffect(() => {
    onRegisterSaveAll(saveAllForTransition)
    return () => onRegisterSaveAll(null)
  }, [onRegisterSaveAll, saveAllForTransition])

  const selectQuestion = (questionId: string) => {
    if (activeId && activeId !== questionId) void draftFlow.flushQuestion(activeId)
    setActiveId(questionId)
  }

  const moveTo = useCallback((index: number) => {
    const question = draftFlow.drafts[index]
    if (!question) return
    if (sourceEditing) activateQuestion(question.questionId, true)
    else {
      if (activeId && activeId !== question.questionId) void draftFlow.flushQuestion(activeId)
      setActiveId(question.questionId)
    }
  }, [activateQuestion, activeId, draftFlow, sourceEditing])

  const workspaceScrollRef = useRef<HTMLDivElement>(null)
  useWorkspaceQuestionScrollNav({
    scrollRef: workspaceScrollRef,
    activeIndex,
    questionCount: draftFlow.drafts.length,
    onNavigate: moveTo,
    enabled: !sourceEditing,
    bindKey: `${workspaceMode}:${activeId}`,
  })

  if (!draftFlow.drafts.length) return <div className="teacher-exam-import__review-layout"><Alert type="info" message="Không có câu hỏi để chỉnh sửa." /></div>

  if (sourceEditing) {
    const content = (
      <div className={`teacher-exam-import__review-layout${sourceCollapsed ? ' is-preview-collapsed' : ''}`}>
        <AssignmentSourceDocument url={review.previewPdfUrl} collapsed={sourceCollapsed} onToggle={() => setSourceCollapsed((current) => !current)} />
        <section className="teacher-exam-import__review-workspace" aria-label="Danh sách câu hỏi chỉnh sửa">
          <nav className="assignment-source-editor__navigator" aria-label="Điều hướng câu hỏi">
            {draftFlow.drafts.map((question, index) => (
              <button type="button" key={question.questionId} aria-current={question.questionId === activeId} onClick={() => moveTo(index)}>{index + 1}</button>
            ))}
          </nav>
          {!scoreBounds && <Alert type="error" showIcon message={`Không thể phân bổ tổng 10 điểm cho ${review.questions.length} câu hỏi.`} description={`Mỗi câu cần ít nhất 0,10 điểm; đề chỉ hỗ trợ tối đa ${ASSIGNMENT_MAX_SCORED_QUESTIONS} câu.`} />}
          <div ref={containerRef} className="teacher-exam-import__question-editor-list">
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
                  <QuestionEditor
                    showSaveIndicator
                    jobId={review.job.jobId}
                    question={question}
                    dirty={record?.dirty ?? false}
                    isSaving={record?.saving ?? false}
                    errorMessage={record?.error ?? null}
                    onChange={(draft) => draftFlow.updateDraft(question.questionId, draft)}
                    onScoreChange={(score) => draftFlow.updateScore(question.questionId, score)}
                    scoreMin={scoreBounds?.min}
                    scoreMax={scoreBounds?.max}
                    scoreDisabled={!scoreBounds}
                  />
                </article>
              )
            })}
          </div>
        </section>
      </div>
    )
    return (
      <AssignmentEditorMediaProvider jobId={review.job.jobId} figureUrls={review.figureUrls ?? {}}>
      <div ref={fullscreen.ref} className={`assignment-source-editor${fullscreen.expanded ? ' is-expanded' : ''}`}>
        <header>
          <strong>Chỉnh sửa đề · Đối chiếu đề gốc</strong>
          <button type="button" onClick={() => void fullscreen.toggle()}>{fullscreen.isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}</button>
        </header>
        {content}
      </div>
      </AssignmentEditorMediaProvider>
    )
  }

  const sourcePane = (
    <OriginalExamPreview
      fileName={review.originalFileName}
      previewUrl={review.previewPdfUrl}
      pageNumber={activeQuestion?.pageNumber}
      collapsed={sourceCollapsed}
      onToggleCollapsed={() => setSourceCollapsed((current) => !current)}
    />
  )

  const workspacePane = (
    <section className="teacher-exam-import__review-workspace" aria-label="Xem trước và chỉnh sửa câu hỏi">
      <header className="teacher-exam-import__workspace-head">
        <div className="teacher-exam-import__workspace-status-slot">
          {activeQuestion ? <ReviewQuestionStatus question={activeQuestion} /> : null}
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
              loading={isBatchGenerating}
              onClick={handleBatchGenerateRubrics}
              className={`teacher-exam-import__batch-rubric-btn${isBatchGenerating ? ' is-generating' : ''}${isAllRubricsCompleted ? ' is-completed' : ''}`}
              title={
                isAllRubricsCompleted
                  ? `Đã tạo Barem AI cho tất cả ${essayCount} câu tự luận. Click để tạo lại hàng loạt.`
                  : `Tạo tự động Barem AI cho tất cả ${essayCount} câu tự luận trong đề`
              }
            >
              {isBatchGenerating
                ? `Đang tạo (${batchProgress}/${essayCount})`
                : isAllRubricsCompleted
                ? `Đã tạo Barem (${essayCount}/${essayCount})`
                : completedRubricCount > 0
                ? `Đã tạo ${completedRubricCount}/${essayCount} Barem`
                : `Tạo Barem AI (${essayCount})`}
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
          <EditorSaveIndicator dirty={saveState.dirty} saving={saveState.saving} error={saveState.error} />
          {workspaceMode === 'preview'
            ? <Button type="primary" icon={<EditOutlined aria-hidden />} onClick={() => setWorkspaceMode('edit')}>Sửa</Button>
            : <Button icon={<CheckOutlined aria-hidden />} onClick={() => setWorkspaceMode('preview')}>Xong</Button>}
        </div>
      </header>
      {!scoreBounds && <Alert type="error" showIcon message={`Không thể phân bổ tổng 10 điểm cho ${review.questions.length} câu hỏi.`} description={`Mỗi câu cần ít nhất 0,10 điểm; đề chỉ hỗ trợ tối đa ${ASSIGNMENT_MAX_SCORED_QUESTIONS} câu.`} />}
      {workspaceMode === 'preview' || !activeQuestion ? (
        <StudentQuestionPreview
          jobId={effectiveJobId}
          scrollRef={workspaceScrollRef}
          question={activeQuestion}
          onStartEdit={() => setWorkspaceMode('edit')}
          onChange={activeQuestion ? (draft) => draftFlow.updateDraft(activeQuestion.questionId, draft) : undefined}
        />
      ) : (
        <div ref={workspaceScrollRef} className="teacher-exam-import__workspace-body">
          <article className="teacher-exam-import__question-card is-active" data-question-id={activeQuestion.questionId}>
            <QuestionEditor
              showAiAssist
              jobId={effectiveJobId}
              question={activeQuestion}
              errorMessage={activeRecord?.error ?? null}
              onChange={(draft) => draftFlow.updateDraft(activeQuestion.questionId, draft)}
              onScoreChange={(score) => draftFlow.updateScore(activeQuestion.questionId, score)}
              scoreMin={scoreBounds?.min}
              scoreMax={scoreBounds?.max}
              scoreDisabled={!scoreBounds}
            />
          </article>
        </div>
      )}
    </section>
  )

  const wrapPanes = (content: ReactNode) => (
    <AssignmentEditorMediaProvider jobId={review.job.jobId} figureUrls={review.figureUrls ?? {}}>
      <div className={`teacher-exam-import__review-layout${sourceCollapsed ? ' is-source-collapsed' : ''}`}>
        {content}
      </div>
    </AssignmentEditorMediaProvider>
  )

  if (sourceCollapsed) return wrapPanes(<>{sourcePane}{workspacePane}</>)

  return wrapPanes(
    <Splitter className="teacher-exam-import__splitter">
      <Splitter.Panel defaultSize="42%" min="280" max="72%">
        {sourcePane}
      </Splitter.Panel>
      <Splitter.Panel min="360">
        {workspacePane}
      </Splitter.Panel>
    </Splitter>,
  )
}
