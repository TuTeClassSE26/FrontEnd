import { generateRubricApi, type Rubric } from '@/features/grading'
import { useMutation } from '@tanstack/react-query'
import type { TextAreaRef } from 'antd/es/input/TextArea'
import { useCallback, useEffect, useRef, useState } from 'react'
import { mapAssignmentQuestionResponse } from '../../services/assignmentReviewMapper'
import type { AssignmentQuestionDraft, ProposalRubricState } from '../../types/assignmentQuestion.types'
import type { ExamImportReviewQuestionResponseDto, QuestionAiEditFigureAction } from '../../types/assignmentReview.types'
import { assignmentDraftToUpdateInput, assignmentQuestionToDraft } from '../../utils/assignmentQuestionDraft'
import { ensureChoiceMathMarkdown, stripTrailingMcqChoiceDump } from '../../utils/questionAiProposal'
import {
  readAiEditSession,
  readAppliedFigure,
  writeAiEditSession,
  writeAppliedFigure,
  type StoredAppliedFigure,
} from '../../utils/questionAiEditSession'
import { useQuestionAiEdit } from './useQuestionAiEdit'

/** An AI proposal shown under the editor until the teacher applies or drops it. */
export interface AiProposal {
  draft: AssignmentQuestionDraft
  figureAction: QuestionAiEditFigureAction
  figureSource: string | null
  figurePreviewUrl: string | null
}

interface UseQuestionAiProposalOptions {
  question: AssignmentQuestionDraft
  jobId?: string
  onChange: (question: AssignmentQuestionDraft) => void
  /** An applied proposal carries a figure or a barem: the caller saves it right away. */
  onAiProposalApplied?: () => void
}

const IDLE_RUBRIC: ProposalRubricState = { status: 'idle', rubric: null }

const persistedRubricId = (rubric?: Rubric | null) =>
  rubric?.rubricId && !rubric.rubricId.startsWith('rubric-') ? rubric.rubricId : ''

/** The figure fields of a proposal restored after a reload, before its result is loaded again. */
const restoredFigure = (proposal: AiProposal | null) =>
  proposal && (proposal.figureAction === 'redraw' || proposal.figureAction === 'remove')
    ? { figureAction: proposal.figureAction, figureSource: proposal.figureSource, figurePreviewUrl: proposal.figurePreviewUrl }
    : null

/** The figure a follow-up prompt edits: the one the unapplied proposal would save. */
const proposalFigure = (proposal: AiProposal) =>
  proposal.figureAction === 'redraw'
    ? { figureSource: proposal.figureSource, hasFigure: true }
    : proposal.figureAction === 'remove'
      ? { figureSource: null, hasFigure: false }
      : undefined

function applyProposedQuestion(current: AssignmentQuestionDraft, proposed: ExamImportReviewQuestionResponseDto): AssignmentQuestionDraft {
  const isMcq = proposed.questionType === 'MCQ'
  const choices = (proposed.choices ?? []).map((choice) => ({
    ...choice,
    content: ensureChoiceMathMarkdown(choice.content),
  }))
  const mapped = assignmentQuestionToDraft(mapAssignmentQuestionResponse({
    ...proposed,
    content: isMcq ? stripTrailingMcqChoiceDump(proposed.content) : proposed.content,
    questionId: current.questionId,
    score: current.score,
    reviewIssues: proposed.reviewIssues ?? [],
    choices,
    imageKey: current.imageKey,
    imageUrl: current.imageUrl,
    pageNumber: current.pageNumber,
  }))
  // The proposal changes only the question itself. Everything else (question version and snapshot the save is
  // checked against, curriculum tags, order...) stays the current question's.
  return {
    ...current,
    type: mapped.type,
    selectionMode: mapped.selectionMode,
    content: mapped.content,
    contentFormat: mapped.contentFormat,
    options: mapped.options,
    explanation: mapped.explanation,
    preservedMcqOptions: mapped.preservedMcqOptions,
    preservedMcqExplanation: mapped.preservedMcqExplanation,
    preservedEssayExplanation: mapped.preservedEssayExplanation,
    // The rubric was written for the old question: the proposal's (usually none) replaces it, as before.
    rubric: mapped.rubric,
  }
}

/**
 * The "Sửa bằng AI" flow of one question: the prompt, the AI proposal and the barem written for it,
 * the figure an applied proposal draws, and the session kept across a reload.
 */
export function useQuestionAiProposal({ question, jobId, onChange, onAiProposalApplied }: UseQuestionAiProposalOptions) {
  const [aiPrompt, setAiPrompt] = useState('')
  const aiPromptRef = useRef<TextAreaRef>(null)
  const [proposal, setProposal] = useState<AiProposal | null>(null)
  const [proposalRubric, setProposalRubric] = useState<ProposalRubricState>(IDLE_RUBRIC)
  const rubricRequestRef = useRef(0)
  const { mutate: generateProposalRubric } = useMutation({
    mutationFn: (input: Parameters<typeof generateRubricApi>[0]) => generateRubricApi(input),
  })
  // Set when an applied AI proposal needs a figure; the visual panel generates it after the save.
  const [figureRequested, setFigureRequested] = useState(false)
  // The figure an applied proposal drew: shown at once, and kept across a reload, until the question has its own.
  const [appliedFigure, setAppliedFigure] = useState<StoredAppliedFigure | null>(null)
  const clearFigureRequest = useCallback(() => {
    setFigureRequested(false)
    setAppliedFigure((current) => current ? { ...current, requested: false } : current)
  }, [])
  const aiEdit = useQuestionAiEdit(jobId)
  // A reload while a proposal was open: the figure the last follow-up carried over.
  const restoredFigureRef = useRef<AiProposal | null>(null)
  const resetAiEditRef = useRef(aiEdit.reset)
  resetAiEditRef.current = aiEdit.reset
  const resumeAiEditRef = useRef(aiEdit.resume)
  resumeAiEditRef.current = aiEdit.resume
  const questionRef = useRef(question)
  questionRef.current = question

  useEffect(() => {
    setAiPrompt('')
    setProposal(null)
    setFigureRequested(false)
    setAppliedFigure(null)
    restoredFigureRef.current = null
    resetAiEditRef.current()
    if (!jobId) return
    // Back after a reload: reopen the pending AI proposal and the figure of the one just applied.
    const session = readAiEditSession(jobId, question.questionId)
    if (session) {
      setAiPrompt(session.prompt)
      if (session.figure) {
        restoredFigureRef.current = { draft: questionRef.current, ...session.figure }
      }
      if (session.editId) resumeAiEditRef.current(session.editId)
    }
    const figure = readAppliedFigure(jobId, question.questionId)
    if (figure) {
      setAppliedFigure(figure)
      if (figure.requested) setFigureRequested(true)
    }
  }, [question.questionId, jobId])

  const { proposedQuestion, figureAction, figureSource, figurePreviewUrl } = aiEdit
  useEffect(() => {
    // A follow-up keeps the last proposal on screen until its own result arrives.
    if (!proposedQuestion) return
    setProposal((current) => {
      const previous = current ?? restoredFigureRef.current
      restoredFigureRef.current = null
      // A follow-up that leaves the figure alone keeps the figure the previous proposal would save.
      const carried = previous
        && (figureAction === 'keep' || figureAction === 'none')
        && (previous.figureAction === 'redraw' || previous.figureAction === 'remove')
      const action = carried ? previous.figureAction : figureAction
      const draft = applyProposedQuestion(questionRef.current, proposedQuestion)
      return {
        // A redrawn figure replaces the picture the question showed: the proposal's stem no longer embeds it.
        draft: action === 'redraw' ? { ...draft, imageKey: null, imageUrl: null } : draft,
        figureAction: action,
        figureSource: carried ? previous.figureSource : figureSource,
        figurePreviewUrl: carried ? previous.figurePreviewUrl : figurePreviewUrl,
      }
    })
  }, [proposedQuestion, figureAction, figureSource, figurePreviewUrl])

  const aiEditId = aiEdit.editId
  const proposalFigureAction = proposal?.figureAction
  const proposalFigureSource = proposal?.figureSource ?? null
  const proposalFigurePreview = proposal?.figurePreviewUrl ?? null
  useEffect(() => {
    if (!jobId) return
    writeAiEditSession(jobId, question.questionId, {
      editId: aiEditId,
      prompt: aiPrompt,
      figure: proposalFigureAction === 'redraw' || proposalFigureAction === 'remove'
        ? { figureAction: proposalFigureAction, figureSource: proposalFigureSource, figurePreviewUrl: proposalFigurePreview }
        : restoredFigure(restoredFigureRef.current),
    })
  }, [jobId, question.questionId, aiEditId, aiPrompt, proposalFigureAction, proposalFigureSource, proposalFigurePreview])
  useEffect(() => {
    if (jobId) writeAppliedFigure(jobId, question.questionId, appliedFigure)
  }, [jobId, question.questionId, appliedFigure])

  const proposalDraft = proposal?.draft ?? null
  useEffect(() => {
    // An essay whose question or answer changed gets its barem written before the teacher applies it.
    const requestId = ++rubricRequestRef.current
    const current = questionRef.current
    if (!proposalDraft || proposalDraft.type !== 'ESSAY'
      || (proposalDraft.content === current.content && proposalDraft.explanation === current.explanation)) {
      setProposalRubric(IDLE_RUBRIC)
      return
    }
    setProposalRubric({ status: 'loading', rubric: null })
    generateProposalRubric(
      {
        questionContent: proposalDraft.content,
        maxScore: proposalDraft.score,
        rawSolution: proposalDraft.explanation.trim() || null,
      },
      {
        onSuccess: (rubric) => {
          if (requestId === rubricRequestRef.current) setProposalRubric({ status: 'ready', rubric })
        },
        onError: () => {
          if (requestId === rubricRequestRef.current) setProposalRubric({ status: 'failed', rubric: null })
        },
      },
    )
  }, [proposalDraft, generateProposalRubric])

  const closeProposal = () => {
    rubricRequestRef.current += 1
    aiEdit.reset()
    setProposal(null)
    setProposalRubric(IDLE_RUBRIC)
  }

  const applyProposal = (applied: AiProposal) => {
    const current = questionRef.current
    const rubric = proposalRubric.status === 'ready' && proposalRubric.rubric ? proposalRubric.rubric : null
    const action = applied.figureAction
    onChange({
      ...applied.draft,
      ...(rubric ? {
        rubric: {
          ...rubric,
          // Same stored barem, rewritten: saving updates it rather than adding a second one.
          rubricId: persistedRubricId(current.rubric),
          assignmentId: current.rubric?.assignmentId ?? jobId ?? '',
          questionId: current.questionId,
          isOfficial: false,
          finalAnswer: applied.draft.explanation || rubric.finalAnswer,
        },
      } : {}),
      // The figure goes away: the proposal already states its data in the stem.
      ...(action === 'remove' ? { dropFigure: true } : {}),
      ...(action === 'redraw' && applied.figureSource ? { figureSource: applied.figureSource } : {}),
    })
    if (action === 'redraw') {
      setFigureRequested(true)
      setAppliedFigure({ previewUrl: applied.figurePreviewUrl, requested: true, savedAt: Date.now() })
    } else if (action === 'remove') {
      setAppliedFigure(null)
    }
    // Save right away so the figure and barem are stored with the applied question.
    if (action !== 'none' || rubric) onAiProposalApplied?.()
    closeProposal()
    setAiPrompt('')
  }

  /** Sends the prompt for the open proposal, or for the question when there is none. */
  const sendPrompt = () => {
    const current = questionRef.current
    const snapshot = assignmentDraftToUpdateInput(proposal?.draft ?? current)
    const figure = proposal ? proposalFigure(proposal) : undefined
    void aiEdit.request(current.questionId, {
      ...(figure ? { figure } : {}),
      chapterName: current.chapterName ?? null,
      lessonName: current.lessonName ?? null,
      knowledgeName: current.knowledgeName ?? null,
      cognitiveLevel: current.cognitiveLevel ?? null,
      prompt: aiPrompt.trim(),
      content: snapshot.content,
      questionType: snapshot.questionType,
      explanation: snapshot.explanation ?? null,
      choices: snapshot.options.map((option) => ({
        optionId: option.optionId,
        content: option.content,
        isCorrect: Boolean(option.isCorrect),
        orderIndex: option.orderIndex ?? 0,
        label: option.label,
      })),
    })
  }

  /** Puts a prompt suggested elsewhere (the figure panel) into the box and brings the box into view. */
  const askAi = (prompt: string) => {
    setAiPrompt(prompt)
    aiPromptRef.current?.focus()
    aiPromptRef.current?.resizableTextArea?.textArea.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  return {
    aiEdit,
    aiPrompt,
    setAiPrompt,
    aiPromptRef,
    proposal,
    proposalRubric,
    figureRequested,
    appliedFigure,
    clearFigureRequest,
    closeProposal,
    applyProposal,
    sendPrompt,
    askAi,
  }
}

export type QuestionAiProposalFlow = ReturnType<typeof useQuestionAiProposal>
