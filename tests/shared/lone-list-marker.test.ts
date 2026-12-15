import { describe, expect, it } from 'vitest'
import { prepareAssignmentMarkdown } from '@/shared/components/question-content/mathpixMarkdown'

describe('prepareAssignmentMarkdown', () => {
  it.each([
    ['10.', '10\\.'],
    ['2.', '2\\.'],
    ['3)', '3\\)'],
    ['- 1.', '\\-1\\.'],
    ['- 2', '\\-2'],
    ['\u2212 0,5', '\\-0,5'],
    ['- Bước một', '- Bước một'],
    ['0,4', '0,4'],
    ['10', '10'],
    ['1. Bước một', '1. Bước một'],
  ])('%s stays visible text', (input, expected) => {
    expect(prepareAssignmentMarkdown(input)).toBe(expected)
  })
})
