import '../support/mathpix'
import { describe, expect, it } from 'vitest'
import { getCachedMathpixMarkdown, renderMathpixHtml } from '@/shared/components/question-content/mathpixMarkdown'

describe('question content rendering', () => {
  it('keeps plane names written outside math: (P) is not turned into §', () => {
    const model = getCachedMathpixMarkdown()
    expect(model).toBeTruthy()
    const html = renderMathpixHtml(model!, 'Cho mặt phẳng (P) và (c) với giao tuyến của (P).')
    expect(html).toContain('(P)')
    expect(html).toContain('(c)')
    expect(html).not.toContain('§')
    expect(html).not.toContain('©')
  })
})
