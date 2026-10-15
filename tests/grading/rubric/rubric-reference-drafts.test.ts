import { describe, expect, it, vi } from 'vitest'

describe('reference attachment recovery', () => {
  it('restores managed files after a reload without caching private URLs or local-only bytes', async () => {
    const questionId = 'reference-reload-test'
    const marker = 'teacher-reference-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.png'
    const { setRubricReferenceDraft } = await import('@/features/grading/services/rubricReferenceDrafts')
    setRubricReferenceDraft(questionId, `![answer.png](${marker})\n\n![pending](teacher-reference-local-bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb.png)`)
    vi.resetModules()
    const { getRubricReferenceDraft } = await import('@/features/grading/services/rubricReferenceDrafts')
    expect(getRubricReferenceDraft(questionId)).toContain(marker)
    expect(getRubricReferenceDraft(questionId)).not.toContain('teacher-reference-local-')
    sessionStorage.clear()
  })
})
