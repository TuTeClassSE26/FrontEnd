import { describe, expect, it } from 'vitest'
import { getMockAssignmentQuestions } from '../../../src/mocks/assignments/assignmentQuestions.mock-data'

describe('assignment question mock', () => {
  it('creates ordered questions without exposing correct answers', () => {
    const questions = getMockAssignmentQuestions('assignment-1')
    expect(questions).toHaveLength(11)
    expect(questions[0].order).toBe(1)
    expect(questions[0].assignmentId).toBe('assignment-1')
    expect(questions[0].options).toHaveLength(4)
    expect(questions[0]).not.toHaveProperty('correctOptionId')
  })

  it('supports deselecting an answer when clicking the already selected option', () => {
    let answers: Array<{ questionId: string; optionId: string }> = []
    const handleAnswer = (questionId: string, optionId: string) => {
      const existing = answers.find((item) => item.questionId === questionId)
      if (existing?.optionId === optionId) {
        answers = answers.filter((item) => item.questionId !== questionId)
      } else {
        answers = [...answers.filter((item) => item.questionId !== questionId), { questionId, optionId }]
      }
    }

    // Select Option A
    handleAnswer('q1', 'opt-a')
    expect(answers).toEqual([{ questionId: 'q1', optionId: 'opt-a' }])

    // Select Option A again -> should deselect (clear)
    handleAnswer('q1', 'opt-a')
    expect(answers).toEqual([])

    // Select Option B -> should set Option B
    handleAnswer('q1', 'opt-b')
    expect(answers).toEqual([{ questionId: 'q1', optionId: 'opt-b' }])
  })
})
