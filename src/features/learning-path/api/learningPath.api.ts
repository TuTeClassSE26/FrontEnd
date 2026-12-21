import { apiClient } from '@/services/api/apiClient'
import type {
  ActivityBank,
  ApplyTemplatePayload,
  AiFillResult,
  BankFillResult,
  CardRefreshResult,
  CreateLearningPathPayload,
  FlashcardPayload,
  KnowledgeCard,
  KnowledgeCardDraftResult,
  KnowledgeCardLesson,
  KnowledgeCardPayload,
  PublishResult,
  SaveTemplatePayload,
  FlashcardReviewQueue,
  FlashcardReviewResult,
  LearningPathDetail,
  LearningPathReport,
  LearningPathSuggestion,
  LearningPathSummary,
  LearningPathTemplate,
  LearningPathTracking,
  MatchingPairPayload,
  TeacherLearningPathFilters,
  CheckedItem,
  SubmitActivityPayload,
  SubmitActivityResult,
  UpdateActivityPayload,
} from '../types/learningPathApi.types'

/** AI calls run the generation pipeline synchronously; the default 15 s client timeout is far too short. */
const AI_TIMEOUT_MS = 300_000

/** Publishing may run up to 4 minutes of AI calls (the API stops starting new ones after that) plus the last one. */
const PUBLISH_TIMEOUT_MS = 600_000

const CARDS = '/api/learning-paths/knowledge-cards'

const studentBase = (classId: string, studentId: string) =>
  `/api/classes/${encodeURIComponent(classId)}/students/${encodeURIComponent(studentId)}/learning-paths`
const path = (id: string) => `/api/learning-paths/${encodeURIComponent(id)}`
const activity = (id: string) => `/api/learning-paths/activities/${encodeURIComponent(id)}`
/** A path, or a template of the library for the whole-path actions (AI, bank, cards). */
const scopeOf = (id: string, templateId?: string) =>
  templateId ? `/api/learning-path-templates/${encodeURIComponent(templateId)}` : path(id)
/** An activity of a path, or of a template of the library when `templateId` is given (same operations). */
const activityAt = (id: string, templateId?: string) =>
  templateId ? `/api/learning-path-templates/${encodeURIComponent(templateId)}/activities/${encodeURIComponent(id)}` : activity(id)
const mine = (id: string) => `/api/student/learning-paths/${encodeURIComponent(id)}`

export const learningPathApi = {
  // ── Teacher ──
  /** Every path of the teacher with the student's position and schedule lag. */
  async listForTeacher(filters: TeacherLearningPathFilters = {}): Promise<LearningPathTracking[]> {
    const response = await apiClient.get<LearningPathTracking[]>('/api/learning-paths', {
      params: { classId: filters.classId || undefined, status: filters.status || undefined },
    })
    return response.data
  },

  async getSuggestion(classId: string, studentId: string, nodeIds?: string[]): Promise<LearningPathSuggestion> {
    const params = new URLSearchParams()
    nodeIds?.forEach((id) => params.append('nodeIds', id))
    const query = params.toString()
    const response = await apiClient.get<LearningPathSuggestion>(
      `${studentBase(classId, studentId)}/suggestion${query ? `?${query}` : ''}`,
    )
    return response.data
  },

  async listForStudent(classId: string, studentId: string): Promise<LearningPathSummary[]> {
    return (await apiClient.get<LearningPathSummary[]>(studentBase(classId, studentId))).data
  },

  async create(classId: string, studentId: string, payload: CreateLearningPathPayload): Promise<LearningPathDetail> {
    return (await apiClient.post<LearningPathDetail>(studentBase(classId, studentId), payload)).data
  },

  async getForTeacher(id: string): Promise<LearningPathDetail> {
    return (await apiClient.get<LearningPathDetail>(path(id))).data
  },

  async enrichWithAi(id: string, templateId?: string): Promise<LearningPathDetail> {
    return (await apiClient.post<LearningPathDetail>(`${scopeOf(id, templateId)}/ai-enrich`, null, { timeout: AI_TIMEOUT_MS })).data
  },

  async generateHints(id: string, templateId?: string): Promise<AiFillResult> {
    return (await apiClient.post<AiFillResult>(`${scopeOf(id, templateId)}/ai-hints`, null, { timeout: AI_TIMEOUT_MS })).data
  },

  async fillQuestions(id: string, templateId?: string): Promise<AiFillResult> {
    return (await apiClient.post<AiFillResult>(`${scopeOf(id, templateId)}/ai-fill-questions`, null, { timeout: AI_TIMEOUT_MS })).data
  },

  /**
   * Fills gaps first (knowledge cards → bank → AI), so it can take minutes. `topUp: false` publishes with the
   * current questions: no bank / AI top-up, short tasks go out short (empty ones are still dropped).
   */
  async publish(id: string, topUp = true): Promise<PublishResult> {
    return (
      await apiClient.post<PublishResult>(`${path(id)}/publish`, null, {
        timeout: PUBLISH_TIMEOUT_MS,
        params: topUp ? undefined : { topUp: false },
      })
    ).data
  },

  async refreshCards(id: string, templateId?: string): Promise<CardRefreshResult> {
    return (await apiClient.post<CardRefreshResult>(`${scopeOf(id, templateId)}/refresh-cards`)).data
  },

  async setMatchText(activityId: string, questionId: string, matchText: string | null, templateId?: string): Promise<LearningPathDetail> {
    return (
      await apiClient.put<LearningPathDetail>(
        `${activityAt(activityId, templateId)}/questions/${encodeURIComponent(questionId)}/match-text`,
        { matchText },
      )
    ).data
  },

  /** Replaces all cards of an untouched flashcard activity (1–30). */
  async setFlashcards(activityId: string, cards: FlashcardPayload[], templateId?: string): Promise<LearningPathDetail> {
    return (await apiClient.put<LearningPathDetail>(`${activityAt(activityId, templateId)}/flashcards`, { cards })).data
  },

  /** Replaces all pairs of an untouched matching activity (2–30, right texts all different). */
  async setMatching(activityId: string, pairs: MatchingPairPayload[], templateId?: string): Promise<LearningPathDetail> {
    return (await apiClient.put<LearningPathDetail>(`${activityAt(activityId, templateId)}/matching`, { pairs })).data
  },

  // ── Knowledge cards ──
  async getKnowledgeCards(lessonNodeId: string): Promise<KnowledgeCardLesson> {
    return (await apiClient.get<KnowledgeCardLesson>(CARDS, { params: { lessonNodeId } })).data
  },

  async createKnowledgeCard(payload: KnowledgeCardPayload): Promise<KnowledgeCard> {
    return (await apiClient.post<KnowledgeCard>(CARDS, payload)).data
  },

  async updateKnowledgeCard(cardId: string, payload: KnowledgeCardPayload): Promise<KnowledgeCard> {
    return (await apiClient.put<KnowledgeCard>(`${CARDS}/${encodeURIComponent(cardId)}`, payload)).data
  },

  async deleteKnowledgeCard(cardId: string): Promise<void> {
    await apiClient.delete(`${CARDS}/${encodeURIComponent(cardId)}`)
  },

  async approveKnowledgeCards(cardIds: string[]): Promise<number> {
    return (await apiClient.post<number>(`${CARDS}/approve`, { cardIds })).data
  },

  async draftKnowledgeCards(lessonNodeId: string): Promise<KnowledgeCardDraftResult> {
    return (await apiClient.post<KnowledgeCardDraftResult>(`${CARDS}/ai-draft`, { lessonNodeId }, { timeout: AI_TIMEOUT_MS })).data
  },

  async archive(id: string): Promise<LearningPathDetail> {
    return (await apiClient.post<LearningPathDetail>(`${path(id)}/archive`)).data
  },

  async rename(id: string, name: string): Promise<LearningPathDetail> {
    return (await apiClient.patch<LearningPathDetail>(path(id), { name })).data
  },

  /** Brings a hidden path back for the student. */
  async unarchive(id: string): Promise<LearningPathDetail> {
    return (await apiClient.post<LearningPathDetail>(`${path(id)}/unarchive`)).data
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(path(id))
  },

  // ── Templates ("Kho lộ trình") ──────────────────────────────────────

  async saveAsTemplate(id: string, payload: SaveTemplatePayload): Promise<LearningPathTemplate> {
    return (await apiClient.post<LearningPathTemplate>(`${path(id)}/template`, payload)).data
  },

  /** With a class: only the templates of its subject (the ones that can be given to it). */
  async listTemplates(classId?: string): Promise<LearningPathTemplate[]> {
    return (await apiClient.get<LearningPathTemplate[]>('/api/learning-path-templates', { params: { classId } })).data
  },

  /** The template as a read-only path, for the "Chi tiết lộ trình" popup. */
  async getTemplateDetail(templateId: string): Promise<LearningPathDetail> {
    return (await apiClient.get<LearningPathDetail>(`/api/learning-path-templates/${encodeURIComponent(templateId)}`)).data
  },

  async renameTemplate(templateId: string, payload: SaveTemplatePayload): Promise<LearningPathTemplate> {
    return (await apiClient.patch<LearningPathTemplate>(`/api/learning-path-templates/${encodeURIComponent(templateId)}`, payload)).data
  },

  async deleteTemplate(templateId: string): Promise<void> {
    await apiClient.delete(`/api/learning-path-templates/${encodeURIComponent(templateId)}`)
  },

  async applyTemplate(templateId: string, classId: string, studentId: string, payload: ApplyTemplatePayload): Promise<LearningPathDetail> {
    return (
      await apiClient.post<LearningPathDetail>(
        `/api/learning-path-templates/${encodeURIComponent(templateId)}/classes/${encodeURIComponent(classId)}/students/${encodeURIComponent(studentId)}/learning-paths`,
        payload,
      )
    ).data
  },

  async updateActivity(activityId: string, payload: UpdateActivityPayload, templateId?: string): Promise<LearningPathDetail> {
    return (await apiClient.patch<LearningPathDetail>(activityAt(activityId, templateId), payload)).data
  },

  async replaceQuestions(activityId: string, questionIds: string[] = [], refill = true, templateId?: string): Promise<LearningPathDetail> {
    return (await apiClient.post<LearningPathDetail>(`${activityAt(activityId, templateId)}/questions/replace`, { questionIds, refill })).data
  },

  async getActivityBank(activityId: string, templateId?: string): Promise<ActivityBank> {
    return (await apiClient.get<ActivityBank>(`${activityAt(activityId, templateId)}/bank`)).data
  },

  async addBankQuestions(activityId: string, bankQuestionIds: string[], templateId?: string): Promise<LearningPathDetail> {
    return (await apiClient.post<LearningPathDetail>(`${activityAt(activityId, templateId)}/questions/add`, { bankQuestionIds })).data
  },

  async fillActivityFromBank(activityId: string, templateId?: string): Promise<BankFillResult> {
    return (await apiClient.post<BankFillResult>(`${activityAt(activityId, templateId)}/questions/fill-from-bank`)).data
  },

  async fillPathFromBank(id: string, templateId?: string): Promise<BankFillResult> {
    return (await apiClient.post<BankFillResult>(`${scopeOf(id, templateId)}/fill-from-bank`)).data
  },

  // ── Both ──
  async getReport(id: string): Promise<LearningPathReport> {
    return (await apiClient.get<LearningPathReport>(`${path(id)}/report`)).data
  },

  // ── Student ──
  async listMine(): Promise<LearningPathSummary[]> {
    return (await apiClient.get<LearningPathSummary[]>('/api/student/learning-paths')).data
  },

  async getMine(id: string): Promise<LearningPathDetail> {
    return (await apiClient.get<LearningPathDetail>(mine(id))).data
  },

  /** Practice games only (QUIZ / MATCHING): which answered items are right, without recording an attempt. */
  async checkActivity(activityId: string, payload: SubmitActivityPayload): Promise<CheckedItem[]> {
    const { data } = await apiClient.post<CheckedItem[]>(`/api/student/learning-paths/activities/${encodeURIComponent(activityId)}/check`, payload)
    return data
  },

  async submitActivity(activityId: string, payload: SubmitActivityPayload): Promise<SubmitActivityResult> {
    return (
      await apiClient.post<SubmitActivityResult>(
        `/api/student/learning-paths/activities/${encodeURIComponent(activityId)}/submit`,
        payload,
      )
    ).data
  },

  async getDueFlashcards(id: string): Promise<FlashcardReviewQueue> {
    return (await apiClient.get<FlashcardReviewQueue>(`${mine(id)}/flashcards/due`)).data
  },

  async reviewFlashcard(id: string, cardId: string, remembered: boolean): Promise<FlashcardReviewResult> {
    return (await apiClient.post<FlashcardReviewResult>(`${mine(id)}/flashcards/review`, { cardId, remembered })).data
  },
}
