import { CheckOutlined, EditOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons'
import { Alert, Button, Splitter, message } from 'antd'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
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
  sourceEditing?: boolean
  review: AssignmentReview
  onDirtyChange: (dirty: boolean) => void
  onSave: (questionId: string, input: UpdateAssignmentQuestionInput) => Promise<AssignmentQuestion>
  onSaveScores?: (questions: Array<{ questionId: string; score: number }>) => Promise<unknown>
  onRegisterSaveAll: (handler: SaveAllAssignmentDrafts | null) => void
}

export function AssignmentEditorScreen({ review, onDirtyChange, onSave, onSaveScores = async () => undefined, onRegisterSaveAll, sourceEditing = false }: AssignmentEditorScreenProps) {
  const fullscreen = useAssignmentFullscreen()
  const firstId = review.questions[0]?.questionId ?? ''
  const [activeId, setActiveId] = useState(firstId)
  const [sourceCollapsed, setSourceCollapsed] = useState(false)
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('preview')
  const draftFlow = useAssignmentQuestionDrafts({ questions: review.questions, onDirtyChange, onSave, onSaveScores })
  const scoreBounds = assignmentScoreBounds(review.questions.length)
  const questionIds = useMemo(() => review.questions.map((question) => question.questionId), [review.questions])
  const activeIndex = Math.max(0, questionIds.indexOf(activeId))
  const activeQuestion = draftFlow.drafts[activeIndex]
  const activeRecord = activeQuestion ? draftFlow.records[activeQuestion.questionId] : undefined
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

  const hasOriginalPreview = Boolean(review.previewPdfUrl)

  if (sourceEditing) {
    const content = (
      <div className={`teacher-exam-import__review-layout${hasOriginalPreview ? (sourceCollapsed ? ' is-preview-collapsed' : '') : ' is-ai-source'}`}>
        {hasOriginalPreview ? (
          <AssignmentSourceDocument url={review.previewPdfUrl} collapsed={sourceCollapsed} onToggle={() => setSourceCollapsed((current) => !current)} />
        ) : null}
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
          <strong>{hasOriginalPreview ? 'Chỉnh sửa đề · Đối chiếu đề gốc' : 'Chỉnh sửa đề tạo bằng AI'}</strong>
          <button type="button" onClick={() => void fullscreen.toggle()}>{fullscreen.isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}</button>
        </header>
        {content}
      </div>
      </AssignmentEditorMediaProvider>
    )
  }

  const sourcePane = hasOriginalPreview ? (
    <OriginalExamPreview
      fileName={review.originalFileName}
      previewUrl={review.previewPdfUrl}
      pageNumber={activeQuestion?.pageNumber}
      collapsed={sourceCollapsed}
      onToggleCollapsed={() => setSourceCollapsed((current) => !current)}
    />
  ) : null

  const workspacePane = (
    <section className="teacher-exam-import__review-workspace" aria-label="Xem trước và chỉnh sửa câu hỏi">
      <header className="teacher-exam-import__workspace-head">
        <div className="teacher-exam-import__workspace-status-slot">
          {activeQuestion ? <ReviewQuestionStatus question={activeQuestion} /> : null}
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
          scrollRef={workspaceScrollRef}
          question={activeQuestion}
          onChange={activeQuestion ? (draft) => draftFlow.updateDraft(activeQuestion.questionId, draft) : undefined}
        />
      ) : (
        <div ref={workspaceScrollRef} className="teacher-exam-import__workspace-body">
          <article className="teacher-exam-import__question-card is-active" data-question-id={activeQuestion.questionId}>
            <QuestionEditor
              showAiAssist
              jobId={review.job.jobId}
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

  const wrapPanes = (content: ReactNode, layoutClass = '') => (
    <AssignmentEditorMediaProvider jobId={review.job.jobId} figureUrls={review.figureUrls ?? {}}>
      <div className={`teacher-exam-import__review-layout${layoutClass}`}>
        {content}
      </div>
    </AssignmentEditorMediaProvider>
  )

  // AI jobs have no original PDF — full-width workspace only (do not use is-source-collapsed:
  // that class reserves a 48px rail for a collapsed preview pane).
  if (!hasOriginalPreview) return wrapPanes(workspacePane, ' is-ai-source')

  if (sourceCollapsed) return wrapPanes(<>{sourcePane}{workspacePane}</>, ' is-source-collapsed')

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
