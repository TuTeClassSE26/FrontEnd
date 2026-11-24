import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/services/api/apiClient'
import { learningPathApi } from '@/features/learning-path/api/learningPath.api'

vi.mock('@/services/api/apiClient', () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(apiClient.get).mockResolvedValue({ data: {} })
  vi.mocked(apiClient.post).mockResolvedValue({ data: {} })
  vi.mocked(apiClient.put).mockResolvedValue({ data: {} })
  vi.mocked(apiClient.patch).mockResolvedValue({ data: {} })
  vi.mocked(apiClient.delete).mockResolvedValue({})
})

describe('learning path API client', () => {
  it('uses the teacher routes of the Backend contract', async () => {
    await learningPathApi.getSuggestion('c 1', 's1', ['n1', 'n2'])
    expect(apiClient.get).toHaveBeenCalledWith('/api/classes/c%201/students/s1/learning-paths/suggestion?nodeIds=n1&nodeIds=n2')

    await learningPathApi.getSuggestion('c1', 's1')
    expect(apiClient.get).toHaveBeenLastCalledWith('/api/classes/c1/students/s1/learning-paths/suggestion')

    const payload = { nodeIds: ['n1'], startDate: '2026-11-16', weeks: 2, weekdays: [1, 3], sessionMinutes: 45 }
    await learningPathApi.create('c1', 's1', payload)
    expect(apiClient.post).toHaveBeenCalledWith('/api/classes/c1/students/s1/learning-paths', payload)

    await learningPathApi.publish('p1')
    expect(apiClient.post).toHaveBeenLastCalledWith('/api/learning-paths/p1/publish', null, { timeout: 600_000 })
    await learningPathApi.publish('p1', false)
    expect(apiClient.post).toHaveBeenLastCalledWith('/api/learning-paths/p1/publish', null, { timeout: 600_000, params: { topUp: false } })
    await learningPathApi.refreshCards('p1')
    expect(apiClient.post).toHaveBeenLastCalledWith('/api/learning-paths/p1/refresh-cards')
    await learningPathApi.setMatchText('a 1', 'q1', 'Ngắn')
    expect(apiClient.put).toHaveBeenLastCalledWith('/api/learning-paths/activities/a%201/questions/q1/match-text', { matchText: 'Ngắn' })
    await learningPathApi.getKnowledgeCards('lesson-1')
    expect(apiClient.get).toHaveBeenLastCalledWith('/api/learning-paths/knowledge-cards', { params: { lessonNodeId: 'lesson-1' } })
    await learningPathApi.approveKnowledgeCards(['c1'])
    expect(apiClient.post).toHaveBeenLastCalledWith('/api/learning-paths/knowledge-cards/approve', { cardIds: ['c1'] })
    await learningPathApi.draftKnowledgeCards('lesson-1')
    expect(apiClient.post).toHaveBeenLastCalledWith('/api/learning-paths/knowledge-cards/ai-draft', { lessonNodeId: 'lesson-1' }, { timeout: 300_000 })
    await learningPathApi.remove('p1')
    expect(apiClient.delete).toHaveBeenCalledWith('/api/learning-paths/p1')
    await learningPathApi.updateActivity('a1', { maxAttempts: 3 })
    expect(apiClient.patch).toHaveBeenCalledWith('/api/learning-paths/activities/a1', { maxAttempts: 3 })
    await learningPathApi.replaceQuestions('a1')
    expect(apiClient.post).toHaveBeenLastCalledWith('/api/learning-paths/activities/a1/questions/replace', { questionIds: [], refill: true })
  })

  it('gives AI calls a long timeout instead of the 15 s default', async () => {
    await learningPathApi.enrichWithAi('p1')
    await learningPathApi.generateHints('p1')
    await learningPathApi.fillQuestions('p1')

    const calls = vi.mocked(apiClient.post).mock.calls
    expect(calls.map((c) => c[0])).toEqual([
      '/api/learning-paths/p1/ai-enrich',
      '/api/learning-paths/p1/ai-hints',
      '/api/learning-paths/p1/ai-fill-questions',
    ])
    calls.forEach((c) => expect((c[2] as { timeout: number }).timeout).toBeGreaterThanOrEqual(120_000))
  })

  it('uses the student routes', async () => {
    await learningPathApi.listMine()
    expect(apiClient.get).toHaveBeenCalledWith('/api/student/learning-paths')
    await learningPathApi.submitActivity('a1', { knownCardIds: ['c1'] })
    expect(apiClient.post).toHaveBeenCalledWith('/api/student/learning-paths/activities/a1/submit', { knownCardIds: ['c1'] })
    await learningPathApi.getDueFlashcards('p1')
    expect(apiClient.get).toHaveBeenLastCalledWith('/api/student/learning-paths/p1/flashcards/due')
    await learningPathApi.reviewFlashcard('p1', 'c1', false)
    expect(apiClient.post).toHaveBeenLastCalledWith('/api/student/learning-paths/p1/flashcards/review', { cardId: 'c1', remembered: false })
    await learningPathApi.getReport('p1')
    expect(apiClient.get).toHaveBeenLastCalledWith('/api/learning-paths/p1/report')
  })

  it('propagates errors', async () => {
    vi.mocked(apiClient.post).mockRejectedValue(new Error('400'))
    await expect(learningPathApi.create('c1', 's1', { nodeIds: [], startDate: '', weeks: 1, weekdays: [], sessionMinutes: 45 })).rejects.toThrow('400')
  })
})
