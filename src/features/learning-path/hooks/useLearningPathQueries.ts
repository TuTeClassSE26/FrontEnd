import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { learningPathApi } from '../api/learningPath.api'
import type {
  ApplyTemplatePayload,
  CreateLearningPathPayload,
  FlashcardPayload,
  KnowledgeCardPayload,
  LearningPathDetail,
  MatchingPairPayload,
  PublishResult,
  SaveTemplatePayload,
  SubmitActivityPayload,
  TeacherLearningPathFilters,
  UpdateActivityPayload,
} from '../types/learningPathApi.types'

export const learningPathKeys = {
  all: ['learning-paths'] as const,
  teacherLists: ['learning-paths', 'teacher-list'] as const,
  teacherList: (filters: TeacherLearningPathFilters) =>
    ['learning-paths', 'teacher-list', filters.classId ?? 'all', filters.status ?? 'all'] as const,
  suggestion: (classId: string, studentId: string) => ['learning-paths', 'suggestion', classId, studentId] as const,
  forStudent: (classId: string, studentId: string) => ['learning-paths', 'student', classId, studentId] as const,
  teacherDetail: (id: string) => ['learning-paths', 'teacher-detail', id] as const,
  report: (id: string) => ['learning-paths', 'report', id] as const,
  bank: (activityId: string) => ['learning-paths', 'bank', activityId] as const,
  cards: (lessonNodeId: string) => ['learning-paths', 'knowledge-cards', lessonNodeId] as const,
  templateDetail: (id: string) => ['learning-paths', 'template-detail', id] as const,
  templates: (classId: string) => ['learning-paths', 'templates', classId] as const,
  mine: ['learning-paths', 'mine'] as const,
  mineDetail: (id: string) => ['learning-paths', 'mine', id] as const,
  due: (id: string) => ['learning-paths', 'mine', id, 'due'] as const,
}

function noRetryOnClientError(attempt: number, error: unknown) {
  const status = (error as { response?: { status?: number } }).response?.status
  return !(status && status >= 400 && status < 500) && attempt < 1
}

// ── Teacher ────────────────────────────────────────────────────────────────

export function useTeacherLearningPathList(filters: TeacherLearningPathFilters, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: learningPathKeys.teacherList(filters),
    enabled: options.enabled ?? true,
    queryFn: () => learningPathApi.listForTeacher(filters),
    retry: noRetryOnClientError,
    // Students keep working while the teacher watches the page.
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  })
}

export function useLearningPathSuggestion(classId: string, studentId: string) {
  return useQuery({
    queryKey: learningPathKeys.suggestion(classId, studentId),
    queryFn: () => learningPathApi.getSuggestion(classId, studentId),
    retry: noRetryOnClientError,
  })
}

/** Suggestions of several students of a class (one request each, cached like the single-student form). */
export function useClassSuggestions(classId: string | undefined, studentIds: string[]) {
  return useQueries({
    queries: studentIds.map((studentId) => ({
      queryKey: learningPathKeys.suggestion(classId ?? 'none', studentId),
      queryFn: () => learningPathApi.getSuggestion(classId!, studentId),
      enabled: Boolean(classId),
      retry: noRetryOnClientError,
      staleTime: 60_000,
    })),
  })
}

export function useStudentLearningPaths(classId: string, studentId: string) {
  return useQuery({
    queryKey: learningPathKeys.forStudent(classId, studentId),
    queryFn: () => learningPathApi.listForStudent(classId, studentId),
    retry: noRetryOnClientError,
  })
}

export function useTeacherLearningPath(id: string | null) {
  return useQuery({
    queryKey: learningPathKeys.teacherDetail(id ?? 'none'),
    queryFn: () => learningPathApi.getForTeacher(id!),
    enabled: Boolean(id),
    retry: noRetryOnClientError,
  })
}

export function useLearningPathReport(id: string | null, enabled = true) {
  return useQuery({
    queryKey: learningPathKeys.report(id ?? 'none'),
    queryFn: () => learningPathApi.getReport(id!),
    enabled: Boolean(id) && enabled,
    retry: noRetryOnClientError,
  })
}

export function useCreateLearningPath(classId: string, studentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateLearningPathPayload) => learningPathApi.create(classId, studentId, payload),
    onSuccess: (detail) => {
      queryClient.setQueryData(learningPathKeys.teacherDetail(detail.summary.learningPathId), detail)
      void queryClient.invalidateQueries({ queryKey: learningPathKeys.forStudent(classId, studentId) })
      void queryClient.invalidateQueries({ queryKey: learningPathKeys.teacherLists })
    },
  })
}

export type TeacherPathAction = 'enrich' | 'hints' | 'fill' | 'bank' | 'cards' | 'publish' | 'publishAsIs' | 'archive' | 'unarchive'

export interface TeacherPathActionResult {
  detail: LearningPathDetail
  added: number | null
  rejected: number | null
  stillMissing?: number
  /** Publish only: what publishing filled in and what went out short. */
  publish?: PublishResult
}

/** Runs one path-level action and writes the returned detail into the cache. */
export function useTeacherPathAction(id: string, classId: string, studentId: string, templateId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (action: TeacherPathAction): Promise<TeacherPathActionResult> => {
      switch (action) {
        case 'enrich':
          return { detail: await learningPathApi.enrichWithAi(id, templateId), added: null, rejected: null }
        case 'hints': {
          const result = await learningPathApi.generateHints(id, templateId)
          return { detail: result.path, added: result.itemsAdded, rejected: result.itemsRejected }
        }
        case 'fill': {
          const result = await learningPathApi.fillQuestions(id, templateId)
          return { detail: result.path, added: result.itemsAdded, rejected: result.itemsRejected }
        }
        case 'bank': {
          const result = await learningPathApi.fillPathFromBank(id, templateId)
          return { detail: result.path, added: result.itemsAdded, rejected: null, stillMissing: result.stillMissing }
        }
        case 'cards': {
          const result = await learningPathApi.refreshCards(id, templateId)
          return { detail: result.path, added: result.activitiesUpdated, rejected: null }
        }
        case 'publish':
        case 'publishAsIs': {
          const result = await learningPathApi.publish(id, action === 'publish')
          return {
            detail: result.path,
            added: result.questionsFromBank + result.questionsFromAi,
            rejected: null,
            publish: result,
          }
        }
        case 'archive':
          return { detail: await learningPathApi.archive(id), added: null, rejected: null }
        case 'unarchive':
          return { detail: await learningPathApi.unarchive(id), added: null, rejected: null }
      }
    },
    onSuccess: ({ detail }) => {
      queryClient.setQueryData(detailKey(id, templateId), detail)
      void queryClient.invalidateQueries({ queryKey: learningPathKeys.forStudent(classId, studentId) })
      void queryClient.invalidateQueries({ queryKey: learningPathKeys.teacherLists })
    },
  })
}

export function useRenameLearningPath(pathId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => learningPathApi.rename(pathId, name),
    onSuccess: (detail) => {
      queryClient.setQueryData(learningPathKeys.teacherDetail(pathId), detail)
      void queryClient.invalidateQueries({ queryKey: learningPathKeys.teacherLists })
    },
  })
}

export function useDeleteLearningPath(classId: string, studentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => learningPathApi.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: learningPathKeys.forStudent(classId, studentId) })
      void queryClient.invalidateQueries({ queryKey: learningPathKeys.teacherLists })
    },
  })
}

// ── Templates ("Kho lộ trình") ──────────────────────────────────────────

export function useLearningPathTemplates(classId: string, enabled: boolean) {
  return useQuery({
    queryKey: learningPathKeys.templates(classId),
    enabled,
    queryFn: () => learningPathApi.listTemplates(classId),
  })
}

export function useLearningPathTemplateDetail(templateId: string | null) {
  return useQuery({
    queryKey: learningPathKeys.templateDetail(templateId ?? 'none'),
    enabled: Boolean(templateId),
    queryFn: () => learningPathApi.getTemplateDetail(templateId!),
  })
}

export function useSaveAsTemplate(classId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SaveTemplatePayload }) => learningPathApi.saveAsTemplate(id, payload),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: learningPathKeys.templates(classId) }),
  })
}

export function useRenameTemplate(classId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ templateId, name }: { templateId: string; name: string }) => learningPathApi.renameTemplate(templateId, { name }),
    onSuccess: (_, { templateId }) => {
      void queryClient.invalidateQueries({ queryKey: learningPathKeys.templates(classId) })
      void queryClient.invalidateQueries({ queryKey: learningPathKeys.templateDetail(templateId) })
    },
  })
}

export function useDeleteTemplate(classId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (templateId: string) => learningPathApi.deleteTemplate(templateId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: learningPathKeys.templates(classId) }),
  })
}

export function useApplyTemplate(classId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ templateId, studentId, payload }: { templateId: string; studentId: string; payload: ApplyTemplatePayload }) =>
      learningPathApi.applyTemplate(templateId, classId, studentId, payload),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: learningPathKeys.teacherLists }),
  })
}

/** Where the edited detail goes: the path's cache, or the template's when editing a template of the library. */
function detailKey(pathId: string, templateId?: string) {
  return templateId ? learningPathKeys.templateDetail(templateId) : learningPathKeys.teacherDetail(pathId)
}

export function useActivityEdit(pathId: string, templateId?: string) {
  const queryClient = useQueryClient()
  const write = (detail: LearningPathDetail) => queryClient.setQueryData(detailKey(pathId, templateId), detail)
  const update = useMutation({
    mutationFn: ({ activityId, payload }: { activityId: string; payload: UpdateActivityPayload }) =>
      learningPathApi.updateActivity(activityId, payload, templateId),
    onSuccess: write,
  })
  const replace = useMutation({
    mutationFn: ({ activityId, questionIds, refill = true }: { activityId: string; questionIds?: string[]; refill?: boolean }) =>
      learningPathApi.replaceQuestions(activityId, questionIds ?? [], refill, templateId),
    onSuccess: write,
  })
  return { update, replace }
}

/** Bank questions of one activity (teacher picker). */
export function useActivityBank(activityId: string | null, templateId?: string) {
  return useQuery({
    queryKey: learningPathKeys.bank(activityId ?? 'none'),
    queryFn: () => learningPathApi.getActivityBank(activityId!, templateId),
    enabled: Boolean(activityId),
    retry: noRetryOnClientError,
  })
}

/** Add / remove / swap / auto-fill / resize the questions of one activity; refreshes the path and the bank view. */
export function useActivityQuestions(pathId: string, activityId: string | null, templateId?: string) {
  const queryClient = useQueryClient()
  const write = (detail: LearningPathDetail) => {
    queryClient.setQueryData(detailKey(pathId, templateId), detail)
    if (activityId) void queryClient.invalidateQueries({ queryKey: learningPathKeys.bank(activityId) })
  }
  const add = useMutation({
    mutationFn: (bankQuestionIds: string[]) => learningPathApi.addBankQuestions(activityId!, bankQuestionIds, templateId),
    onSuccess: write,
  })
  const fill = useMutation({
    mutationFn: () => learningPathApi.fillActivityFromBank(activityId!, templateId),
    onSuccess: (result) => write(result.path),
  })
  const swap = useMutation({
    mutationFn: ({ questionIds, refill }: { questionIds: string[]; refill: boolean }) =>
      learningPathApi.replaceQuestions(activityId!, questionIds, refill, templateId),
    onSuccess: write,
  })
  const resize = useMutation({
    mutationFn: (requestedItemCount: number) => learningPathApi.updateActivity(activityId!, { requestedItemCount }, templateId),
    onSuccess: write,
  })
  const matchText = useMutation({
    mutationFn: ({ questionId, text }: { questionId: string; text: string | null }) =>
      learningPathApi.setMatchText(activityId!, questionId, text, templateId),
    onSuccess: write,
  })
  return { add, fill, swap, resize, matchText }
}

/** Save the whole card list of a flashcard activity, or the whole pair list of a matching activity. */
export function useActivityItems(pathId: string, activityId: string | null, templateId?: string) {
  const queryClient = useQueryClient()
  const write = (detail: LearningPathDetail) => queryClient.setQueryData(detailKey(pathId, templateId), detail)
  const saveCards = useMutation({
    mutationFn: (cards: FlashcardPayload[]) => learningPathApi.setFlashcards(activityId!, cards, templateId),
    onSuccess: write,
  })
  const savePairs = useMutation({
    mutationFn: (pairs: MatchingPairPayload[]) => learningPathApi.setMatching(activityId!, pairs, templateId),
    onSuccess: write,
  })
  return { saveCards, savePairs }
}

// ── Knowledge cards ────────────────────────────────────────────────────────

export function useKnowledgeCards(lessonNodeId: string | null) {
  return useQuery({
    queryKey: learningPathKeys.cards(lessonNodeId ?? 'none'),
    queryFn: () => learningPathApi.getKnowledgeCards(lessonNodeId!),
    enabled: Boolean(lessonNodeId),
    retry: noRetryOnClientError,
  })
}

/** Create / edit / delete / approve / AI-draft cards of one lesson; every change reloads the lesson's cards. */
export function useKnowledgeCardEdit(lessonNodeId: string | null) {
  const queryClient = useQueryClient()
  const reload = () => {
    if (lessonNodeId) void queryClient.invalidateQueries({ queryKey: learningPathKeys.cards(lessonNodeId) })
  }
  const save = useMutation({
    mutationFn: ({ cardId, payload }: { cardId?: string; payload: KnowledgeCardPayload }) =>
      cardId ? learningPathApi.updateKnowledgeCard(cardId, payload) : learningPathApi.createKnowledgeCard(payload),
    onSuccess: reload,
  })
  const remove = useMutation({ mutationFn: (cardId: string) => learningPathApi.deleteKnowledgeCard(cardId), onSuccess: reload })
  const approve = useMutation({ mutationFn: (cardIds: string[]) => learningPathApi.approveKnowledgeCards(cardIds), onSuccess: reload })
  const draft = useMutation({
    mutationFn: () => learningPathApi.draftKnowledgeCards(lessonNodeId!),
    onSuccess: (result) => queryClient.setQueryData(learningPathKeys.cards(result.lesson.lessonNodeId), result.lesson),
  })
  return { save, remove, approve, draft }
}

// ── Student ────────────────────────────────────────────────────────────────

export function useMyLearningPaths() {
  return useQuery({ queryKey: learningPathKeys.mine, queryFn: learningPathApi.listMine, retry: noRetryOnClientError })
}

export function useMyLearningPath(id: string | null) {
  return useQuery({
    queryKey: learningPathKeys.mineDetail(id ?? 'none'),
    queryFn: () => learningPathApi.getMine(id!),
    enabled: Boolean(id),
    retry: noRetryOnClientError,
  })
}

export function useSubmitActivity(pathId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ activityId, payload }: { activityId: string; payload: SubmitActivityPayload }) =>
      learningPathApi.submitActivity(activityId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: learningPathKeys.mineDetail(pathId) })
      void queryClient.invalidateQueries({ queryKey: learningPathKeys.mine })
      void queryClient.invalidateQueries({ queryKey: learningPathKeys.due(pathId) })
      void queryClient.invalidateQueries({ queryKey: learningPathKeys.report(pathId) })
    },
  })
}

export function useDueFlashcards(pathId: string | null) {
  return useQuery({
    queryKey: learningPathKeys.due(pathId ?? 'none'),
    queryFn: () => learningPathApi.getDueFlashcards(pathId!),
    enabled: Boolean(pathId),
    retry: noRetryOnClientError,
  })
}

export function useReviewFlashcard(pathId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ cardId, remembered }: { cardId: string; remembered: boolean }) =>
      learningPathApi.reviewFlashcard(pathId, cardId, remembered),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: learningPathKeys.due(pathId) }),
  })
}
