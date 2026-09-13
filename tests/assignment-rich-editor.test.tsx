import { describe, expect, it } from 'vitest'
import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { Mathematics } from '@tiptap/extension-mathematics'
import { Markdown } from '@tiptap/markdown'
import Image from '@tiptap/extension-image'
import katex from 'katex'
import 'katex/contrib/mhchem'
import { createMockPrePublishAssignmentReview } from '@/mocks/assignments/prePublishAssignmentDraft.mock-data'

describe('rich assignment content', () => {
  it('renders chemistry with the same KaTeX instance used to validate input', () => {
    expect(() => katex.renderToString('\\ce{H2SO4 + 2 NaOH -> Na2SO4 + 2 H2O}', { throwOnError: true })).not.toThrow()
  })
  it('round trips formatting, math, chemistry and images through Markdown', () => {
    const extensions = [StarterKit, Mathematics, Markdown, Image]
    const content = '**Định luật** và *phản ứng* $\\frac{U}{R}$, $\\ce{2 H2 + O2 -> 2 H2O}$.\n\n- Dòng một\n- Dòng hai\n\n![Hình](/assets/test.png)'
    const first = new Editor({ extensions, content, contentType: 'markdown' })
    const second = new Editor({ extensions, content: first.getMarkdown(), contentType: 'markdown' })
    expect(second.getJSON()).toEqual(first.getJSON())
    expect(first.getMarkdown()).toContain('\\ce{2 H2 + O2 -> 2 H2O}')
    expect(first.getMarkdown()).toContain('/assets/test.png')
    first.destroy(); second.destroy()
  })

  it('provides a fixed PDF and meaningful choices with valid tenth-point scores', () => {
    const review = createMockPrePublishAssignmentReview('class-1')
    expect(review.previewPdfUrl).toBe('/assets/mock-assignments/de-goc-25-cau.pdf')
    expect(review.questions).toHaveLength(25)
    expect(review.questions.reduce((total, question) => total + Math.round(question.score * 10), 0)).toBe(100)
    expect(review.questions.flatMap((question) => question.options).every((option) => !option.content.includes('Đáp án A'))).toBe(true)
  })
})
