import { describe, expect, it } from 'vitest'
import { pickDefaultTeacherClass } from '@/features/classes'

describe('pickDefaultTeacherClass', () => {
  it('prefers the first active class over a completed one listed earlier', () => {
    const classes = [
      { classId: 'done', status: 'Completed' },
      { classId: 'a', status: 'Active' },
      { classId: 'b', status: 'Active' },
    ]

    expect(pickDefaultTeacherClass(classes)?.classId).toBe('a')
  })

  it('falls back to the first class when no class is active', () => {
    const classes = [
      { classId: 'done-1', status: 'Completed' },
      { classId: 'done-2', status: 'Completed' },
    ]

    expect(pickDefaultTeacherClass(classes)?.classId).toBe('done-1')
  })

  it('returns undefined for an empty or missing list', () => {
    expect(pickDefaultTeacherClass([])).toBeUndefined()
    expect(pickDefaultTeacherClass(undefined)).toBeUndefined()
  })
})
