import { describe, expect, it } from 'vitest'
import { createMockPrePublishAssignmentEditor, createMockPrePublishDraft, MOCK_PRE_PUBLISH_DRAFT_ID } from '@/mocks/assignments/prePublishAssignmentDraft.mock-data'

describe('pre-publish assignment mock', () => {
  it('provides 20 multiple-choice and 5 essay questions totaling 10 points', () => {
    const editor = createMockPrePublishAssignmentEditor('class-1', 'Toán 9A')
    const multipleChoice = editor.questions.filter((question) => question.type === 'MULTIPLE_CHOICE')
    const essay = editor.questions.filter((question) => question.type === 'ESSAY')

    expect(multipleChoice).toHaveLength(20)
    expect(essay).toHaveLength(5)
    expect(multipleChoice.every((question) => question.options.length === 4)).toBe(true)
    expect(editor.questions.reduce((total, question) => total + question.score, 0)).toBeCloseTo(10)
  })

  it('creates a draft row without an import job or AI request', () => {
    const draft = createMockPrePublishDraft('class-1', null)

    expect(draft.jobId).toBe(MOCK_PRE_PUBLISH_DRAFT_ID)
    expect(draft.mockEditorId).toBe(MOCK_PRE_PUBLISH_DRAFT_ID)
    expect(draft.status).toBe('ReviewRequired')
    expect(draft.session).not.toBeNull()
  })
})
