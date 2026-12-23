import { restoreImportedContent } from '@/shared/utils/mathliveContent'
import { message } from 'antd'
import { useCallback, useEffect, useRef } from 'react'
import type { AssignmentEditorScreenProps } from '../../types/assignmentEditor.types'
import { useActiveQuestionByScroll } from './useActiveQuestionByScroll'
import type { useAssignmentEditorFlow } from './useAssignmentEditorFlow'
import { useWorkspaceQuestionScrollNav } from './useWorkspaceQuestionScrollNav'

export function useAssignmentEditorNavigation(
  flow: ReturnType<typeof useAssignmentEditorFlow>,
  {
    review,
    sourceEditing,
    onRegisterSaveAll,
  }: Pick<
    AssignmentEditorScreenProps,
    'review' | 'sourceEditing' | 'onRegisterSaveAll'
  >,
) {
  const {
    questionIds,
    activeId,
    activeQuestion,
    activeIndex,
    setActiveId,
    setWorkspaceMode,
    draftFlow,
    workspaceMode,
  } = flow
  const { containerRef, registerQuestion, activateQuestion } =
    useActiveQuestionByScroll({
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
      const original = review.questions.find(
        (question) => question.questionId === draft.questionId,
      )?.content
      const restored = restoreImportedContent(draft.content, original)
      if (restored !== draft.content)
        draftFlow.updateDraft(draft.questionId, {
          ...draft,
          content: restored,
        })
    }
  }, [draftFlow, review.questions])

  const saveAllForTransition = useCallback(async () => {
    const result = await draftFlow.saveAll()
    if (result.success) return await flow.persistReferenceDrafts()
    const firstFailed = result.failedIds[0]
    if (firstFailed) {
      if (sourceEditing) activateQuestion(firstFailed, true)
      else {
        setActiveId(firstFailed)
        setWorkspaceMode('edit')
      }
    }
    void message.error(
      `Không thể lưu ${result.failedIds.length} câu hỏi. Vui lòng kiểm tra lại.`,
    )
    return false
  }, [activateQuestion, draftFlow, flow, sourceEditing])

  useEffect(() => {
    onRegisterSaveAll(saveAllForTransition)
    return () => onRegisterSaveAll(null)
  }, [onRegisterSaveAll, saveAllForTransition])

  const selectQuestion = (questionId: string) => {
    if (activeId && activeId !== questionId)
      void draftFlow.flushQuestion(activeId)
    setActiveId(questionId)
  }

  const moveTo = useCallback(
    (index: number) => {
      const question = draftFlow.drafts[index]
      if (!question) return
      if (sourceEditing) activateQuestion(question.questionId, true)
      else {
        if (activeId && activeId !== question.questionId)
          void draftFlow.flushQuestion(activeId)
        setActiveId(question.questionId)
      }
    },
    [activateQuestion, activeId, draftFlow, sourceEditing],
  )

  const workspaceScrollRef = useRef<HTMLDivElement>(null)
  useWorkspaceQuestionScrollNav({
    scrollRef: workspaceScrollRef,
    activeIndex,
    questionCount: draftFlow.drafts.length,
    onNavigate: moveTo,
    enabled: !sourceEditing,
    bindKey: `${workspaceMode}:${activeId}`,
  })

  return {
    containerRef,
    registerQuestion,
    activateQuestion,
    selectQuestion,
    moveTo,
    workspaceScrollRef,
  }
}
