import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { learningPathApi } from '../api/learningPath.api'
import type {
  CreateLearningPathPayload,
  LearningPathDetail,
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
  mine: ['learning-paths', 'mine'] as const,
  mineDetail: (id: string) => ['learning-paths', 'mine', id] as const,
  due: (id: string) => ['learning-paths', 'mine', id, 'due'] as const,
}

function noRetryOnClientError(attempt: number, error: unknown) {
  const status = (error as { response?: { status?: number } }).response?.status
  return !(status && status >= 400 && status < 500) && attempt < 1
}

// ── Teacher ────────────────────────────────────────────────────────────────

export function useTeacherLearningPathList(filters: TeacherLearningPathFilters) {
  return useQuery({
    queryKey: learningPathKeys.teacherList(filters),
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

export type TeacherPathAction = 'enrich' | 'hints' | 'fill' | 'publish' | 'archive'

/** Runs one path-level action and writes the returned detail into the cache. */
export function useTeacherPathAction(id: string, classId: string, studentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (action: TeacherPathAction) => {
      switch (action) {
        case 'enrich':
          return { detail: await learningPathApi.enrichWithAi(id), added: null as number | null, rejected: null as number | null }
        case 'hints': {
          const result = await learningPathApi.generateHints(id)
          return { detail: result.path, added: result.itemsAdded, rejected: result.itemsRejected }
        }
        case 'fill': {
          const result = await learningPathApi.fillQuestions(id)
          return { detail: result.path, added: result.itemsAdded, rejected: result.itemsRejected }
        }
        case 'publish':
          return { detail: await learningPathApi.publish(id), added: null, rejected: null }
        case 'archive':
          return { detail: await learningPathApi.archive(id), added: null, rejected: null }
      }
    },
    onSuccess: ({ detail }) => {
      queryClient.setQueryData(learningPathKeys.teacherDetail(id), detail)
      void queryClient.invalidateQueries({ queryKey: learningPathKeys.forStudent(classId, studentId) })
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

export function useActivityEdit(pathId: string) {
  const queryClient = useQueryClient()
  const write = (detail: LearningPathDetail) => queryClient.setQueryData(learningPathKeys.teacherDetail(pathId), detail)
  const update = useMutation({
    mutationFn: ({ activityId, payload }: { activityId: string; payload: UpdateActivityPayload }) =>
      learningPathApi.updateActivity(activityId, payload),
    onSuccess: write,
  })
  const replace = useMutation({
    mutationFn: ({ activityId, questionIds }: { activityId: string; questionIds?: string[] }) =>
      learningPathApi.replaceQuestions(activityId, questionIds ?? [], true),
    onSuccess: write,
  })
  return { update, replace }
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
