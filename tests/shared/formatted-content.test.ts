import { describe, expect, it } from 'vitest'
import type { JSONContent } from '@tiptap/core'
import {
  formattedMarkdownToDoc,
  serializeFormattedDoc,
} from '@/shared/components/question-content/rich-editor/formattedContent'

const text = (value: string, ...marks: string[]): JSONContent =>
  marks.length ? { type: 'text', text: value, marks: marks.map(type => ({ type })) } : { type: 'text', text: value }
const formula = (latex: string): JSONContent => ({ type: 'formula', attrs: { latex, display: false } })
const p = (...content: JSONContent[]): JSONContent => ({ type: 'paragraph', content })
const item = (...content: JSONContent[]): JSONContent => ({ type: 'listItem', content: [p(...content)] })
const doc = (...content: JSONContent[]): JSONContent => ({ type: 'doc', content })

describe('formatted lesson content', () => {
  it('stores marks as tags the renderer allows and lists as markdown lines', () => {
    const stored = serializeFormattedDoc(doc(
      p(text('Ôn '), text('định lý', 'bold'), text(' và '), text('hệ quả', 'italic', 'underline'), text(' '), formula('a^2+b^2=c^2')),
      { type: 'bulletList', content: [item(text('Bài 1')), item(text('Bài 2', 'highlight'))] },
      { type: 'orderedList', attrs: { start: 1 }, content: [item(text('Đọc trước')), item(text('Sai', 'strike'))] },
    ))

    expect(stored).toBe([
      'Ôn <strong>định lý</strong> và <em><span style="text-decoration: underline">hệ quả</span></em> $a^2+b^2=c^2$',
      '- Bài 1\n- <span style="background-color: #fef08a">Bài 2</span>',
      '1. Đọc trước\n2. <span style="text-decoration: line-through">Sai</span>',
    ].join('\n\n'))
  })

  it('reads stored text back into the same document', () => {
    const original = doc(
      p(text('Ôn '), text('định lý', 'bold'), text(' – '), text('nhớ kỹ', 'bold', 'italic'), text(' '), formula('\\frac{a}{b}')),
      { type: 'bulletList', content: [item(text('Một')), item(text('Hai', 'highlight'))] },
      { type: 'orderedList', attrs: { start: 1 }, content: [item(text('Ba', 'underline'))] },
      p(text('Dòng 1'), { type: 'hardBreak' }, text('Dòng 2', 'strike')),
    )

    const parsed = formattedMarkdownToDoc(serializeFormattedDoc(original))

    expect(serializeFormattedDoc(parsed)).toBe(serializeFormattedDoc(original))
    expect(parsed.content?.[0].content?.[1]).toEqual(text('định lý', 'bold'))
    expect(parsed.content?.[0].content?.at(-1)).toEqual(formula('\\frac{a}{b}'))
    expect(parsed.content?.[1].type).toBe('bulletList')
    expect(parsed.content?.[2].type).toBe('orderedList')
  })

  it('keeps characters that look like formatting as plain text', () => {
    const original = doc(p(text('2 * 3 < 7 & a_b ~ c')), p(text('1. không phải danh sách')), p(text('- cũng không')), p(text('# không phải tiêu đề')))

    const stored = serializeFormattedDoc(original)
    expect(stored).toContain('2 \\* 3 &lt; 7 &amp; a\\_b \\~ c')
    expect(stored).toContain('1\\. không phải danh sách')

    const parsed = formattedMarkdownToDoc(stored)
    expect(parsed.content?.map(block => block.type)).toEqual(['paragraph', 'paragraph', 'paragraph', 'paragraph'])
    expect(parsed.content?.map(block => block.content?.[0]?.text)).toEqual([
      '2 * 3 < 7 & a_b ~ c',
      '1. không phải danh sách',
      '- cũng không',
      '# không phải tiêu đề',
    ])
  })

  it('reads older plain text and formulas unchanged', () => {
    const parsed = formattedMarkdownToDoc('Ôn lại hệ thức lượng.\nLàm bài $x^2$ trang 68.')

    expect(parsed.content).toEqual([
      p(text('Ôn lại hệ thức lượng.'), { type: 'hardBreak' }, text('Làm bài '), formula('x^2'), text(' trang 68.')),
    ])
  })

  it('nests an indented list under the previous item', () => {
    const parsed = formattedMarkdownToDoc('- Chương 1\n   - Bài 1\n   - Bài 2\n- Chương 2')
    const outer = parsed.content?.[0]

    expect(outer?.content).toHaveLength(2)
    expect(outer?.content?.[0].content?.[1].type).toBe('bulletList')
    expect(serializeFormattedDoc(parsed)).toBe('- Chương 1\n   - Bài 1\n   - Bài 2\n- Chương 2')
  })
})
