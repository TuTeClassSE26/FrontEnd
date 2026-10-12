import { describe, expect, it } from 'vitest'
import { ensureChoiceMathMarkdown, stripTrailingMcqChoiceDump } from '../../../src/features/assignments/components/teacher/editor/questionAiProposal'

describe('question AI proposal helpers', () => {
  it('removes A–D dumped at the end of the stem', () => {
    const stem = [
      'Với $R$ là hằng số khí lí tưởng?',
      'A $k=R^{2} \\cdot N_{A}$',
      'B $k=\\frac{N_{A}}{R}$',
      'C $k=\\frac{R}{N_{A}}$',
      'D $k=R \\cdot N_{A}$',
    ].join(' ')

    expect(stripTrailingMcqChoiceDump(stem)).toBe('Với $R$ là hằng số khí lí tưởng?')
  })

  it('wraps bare LaTeX so Mathpix can render choice content', () => {
    expect(ensureChoiceMathMarkdown('k=\\frac{R}{N_{A}}')).toBe('$k=\\frac{R}{N_{A}}$')
    expect(ensureChoiceMathMarkdown('$k=R\\cdot N_{A}$')).toBe('$k=R\\cdot N_{A}$')
  })
})
