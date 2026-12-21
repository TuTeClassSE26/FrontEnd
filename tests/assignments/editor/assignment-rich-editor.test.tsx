import '../../support/mathpix'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, waitFor } from '@testing-library/react'
import katex from 'katex'
import 'katex/contrib/mhchem'
import { fileNameOf, resolveImageSource, rewriteMarkdownFileSources, rewriteMarkdownImageSources, rewriteMarkdownImages } from '@/shared/components/question-content/mathpixMarkdown'

vi.mock('mathlive/static.css', () => ({}))
vi.mock('mathlive', () => {
  class MathfieldElement extends HTMLElement {
    defaultMode = 'text'
    smartMode = true
    mathVirtualKeyboardPolicy = 'manual'
    value = ''
    mode = 'text'
    menuItems: unknown[] = []
    setValue(next = '') {
      this.value = next
      this.textContent = next
    }
    executeCommand() { return true }
    hasFocus() { return false }
  }
  if (!customElements.get('math-field')) customElements.define('math-field', MathfieldElement)
  return { MathfieldElement }
})

vi.stubGlobal('mathVirtualKeyboard', { layouts: [], show() {}, hide() {} })
// ProseMirror focus/scroll uses Range geometry, which jsdom does not implement.
Object.defineProperty(Range.prototype, 'getClientRects', { configurable: true, value: () => [new DOMRect()] })
Object.defineProperty(Range.prototype, 'getBoundingClientRect', { configurable: true, value: () => new DOMRect() })

import { markdownToMathlive, mathliveToMarkdown, extractMarkdownImages, restoreMarkdownImages, extractEditorMedia, restoreEditorMedia, valueForTextField, restoreImportedContent, splitEditorSegments, joinEditorSegments, removeEditorSegmentAt, replaceEditorSegmentWithImage, extractFileAttachments, appendFileAttachments } from '@/shared/utils/mathliveContent'
import { markdownToProseHtml, serializeProse, tokenizeProse } from '@/features/assignments/components/teacher/editor/proseContent'
import { markdownToTiptapDoc, serializeTiptapDoc } from '@/features/assignments/components/teacher/editor/tiptapContent'
import { AssignmentRichTextEditor } from '@/features/assignments/components/teacher/editor/AssignmentRichTextEditor'
import { AssignmentEditorMediaProvider, isAllowedFigureFile } from '@/features/assignments/components/teacher/editor/assignmentEditorMedia'
import { createMockPrePublishAssignmentReview } from '@/mocks/assignments/prePublishAssignmentDraft.mock-data'

describe('rich assignment content', () => {
  it.each([
    String.raw`Tính \(\frac{1}{2}\)`,
    String.raw`Kết quả \[\frac{1}{2}\]`,
    'Cách làm:\n```latex\n\\frac{1}{2}\n```',
    String.raw`\begin{aligned}x &= \frac{1}{2}\end{aligned}`,
  ])('renders backend math formats directly in editable rubric inputs: %s', async value => {
    const view = render(<AssignmentEditorMediaProvider><AssignmentRichTextEditor label="Cách làm công thức" value={value} onChange={vi.fn()} compact /></AssignmentEditorMediaProvider>)
    await waitFor(() => expect(view.container.querySelector('.assignment-prose-formula .katex')).toBeTruthy())
    expect(view.container.querySelector('.tiptap')?.textContent).not.toContain('\\frac')
  })
  it('renders multiline display formulas in edit mode instead of exposing LaTeX text', async () => {
    const value = String.raw`Lời giải:
$$
\begin{aligned}
x &= 1 \\
y &= 2
\end{aligned}
$$
Kết luận $x+y=3$.`
    const view = render(<AssignmentEditorMediaProvider><AssignmentRichTextEditor label="Bước giải nhiều dòng" value={value} onChange={vi.fn()} /></AssignmentEditorMediaProvider>)
    await waitFor(() => expect(view.container.querySelectorAll('.assignment-prose-formula')).toHaveLength(2))
    expect(view.container.querySelector('.assignment-prose-formula.is-display .katex')).toBeTruthy()
    expect(view.container.querySelector('.tiptap')?.textContent).not.toContain('\\begin{aligned}')
    expect(serializeTiptapDoc(markdownToTiptapDoc(value))).toContain('\\begin{aligned}')
  })
  it('opens an attached image preview in read-only mode without starting an edit', async () => {
    const onRequestEdit = vi.fn()
    const view = render(<AssignmentEditorMediaProvider><AssignmentRichTextEditor label="Read-only answer" value="Answer\n\n![answer.png](answer.png)" onChange={vi.fn()} attachmentsBelow readOnly onRequestEdit={onRequestEdit} resolveAttachment={() => 'blob:preview'} /></AssignmentEditorMediaProvider>)
    await waitFor(() => expect(view.container.querySelector('.assignment-file-tile.is-image')).toBeTruthy())
    fireEvent.click(view.container.querySelector('.assignment-file-tile.is-image')!)
    await waitFor(() => expect(document.querySelector('.ant-modal img')).toHaveAttribute('src', 'blob:preview'))
    expect(onRequestEdit).not.toHaveBeenCalled()
    expect(view.container.querySelector('.assignment-file-tile__remove')).toBeNull()
    expect(view.container.querySelector('.tiptap')).toHaveAttribute('contenteditable', 'false')
  })
  it('shows attached images below the answer input as files rather than inline images', async () => {
    const onChange = vi.fn()
    const upload = vi.fn(() => ({ filename: 'answer.png', imageUrl: 'blob:answer' }))
    const view = render(<AssignmentEditorMediaProvider><AssignmentRichTextEditor label="Answer with files" value="Answer text" onChange={onChange} attachmentsBelow onUploadAttachment={upload} /></AssignmentEditorMediaProvider>)
    await waitFor(() => expect(view.container.querySelector('.tiptap')).toBeTruthy())
    const input = view.container.querySelector('input[type="file"]')!
    fireEvent.change(input, { target: { files: [new File(['image'], 'answer.png', { type: 'image/png' })] } })
    await waitFor(() => expect(view.container.querySelector('.assignment-file-tile.is-image')).toBeTruthy())
    expect(view.container.querySelector('.tiptap img')).toBeNull()
    expect(view.container.querySelector('.tiptap')?.textContent).toContain('Answer text')
    expect(onChange.mock.calls.at(-1)?.[0]).toContain('![answer.png](answer.png)')
  })
  it('does not request private teacher-reference markers as page-relative assets', () => {
    const marker = 'teacher-reference-60a1a33e-3b8a-4f4f-a8cc-1bde72e38476.png'
    expect(resolveImageSource(marker)).toBe('')
    expect(resolveImageSource(`http://localhost/teacher/assignments/imports/${marker}`)).toBe('')
    expect(resolveImageSource(marker, null, null, { [marker]: 'blob:preview' })).toBe('blob:preview')
    expect(rewriteMarkdownImages(`<img src="${marker}" alt="answer">`)).not.toContain('<img')
    expect(rewriteMarkdownImages(`<a href="${marker.replace('.png', '.pdf')}">answer.pdf</a>`)).not.toContain('href=')
  })
  it('rewrites figure filenames to signed urls before preview sanitizes them', () => {
    expect(rewriteMarkdownImageSources('Cho hình\n![](fig_1.png)', null, null, { 'fig_1.png': 'https://signed/fig_1.png' }))
      .toContain('![](https://signed/fig_1.png)')
  })

  it('rewrites pdf attachments to signed urls', () => {
    expect(rewriteMarkdownFileSources('Xem [bang.pdf](guid.pdf)', null, null, { 'guid.pdf': 'https://signed/guid.pdf' }))
      .toContain('[bang.pdf](https://signed/guid.pdf)')
  })

  it('round trips pdf and docx attachments through the Tiptap document model', () => {
    const markdown = 'Xem [bang.pdf](guid.pdf) và [ghi chu.docx](note.docx)'
    const { body, files } = extractFileAttachments(markdown)
    expect(files).toEqual([
      { src: 'guid.pdf', title: 'bang.pdf' },
      { src: 'note.docx', title: 'ghi chu.docx' },
    ])
    expect(serializeTiptapDoc(markdownToTiptapDoc(markdown))).toContain('Xem')
    expect(serializeTiptapDoc(markdownToTiptapDoc(markdown))).not.toContain('guid.pdf')
    expect(appendFileAttachments(body, files)).toContain('[bang.pdf](guid.pdf)')
    expect(appendFileAttachments(body, files)).toContain('[ghi chu.docx](note.docx)')
  })

  it('keeps pdf and docx in a separate file tray instead of the cursor', async () => {
    const { container, findByText } = render(
      <AssignmentEditorMediaProvider>
        <AssignmentRichTextEditor label="Nội dung câu hỏi" value={'Đề bài\n\n[bang.pdf](guid.pdf)'} onChange={vi.fn()} />
      </AssignmentEditorMediaProvider>,
    )
    await waitFor(() => expect(container.querySelector('.tiptap')).toBeTruthy())
    expect(await findByText('1 file')).toBeInTheDocument()
    expect(container.querySelector('.assignment-file-tile.is-pdf')).toBeTruthy()
    expect(container.querySelector('.tiptap')?.textContent).toContain('Đề bài')
    expect(container.querySelector('.tiptap')?.textContent).not.toContain('bang.pdf')
  })

  it('accepts pdf and docx on the paperclip helper', () => {
    expect(isAllowedFigureFile(new File(['x'], 'a.png', { type: 'image/png' }))).toBe(true)
    expect(isAllowedFigureFile(new File(['x'], 'de.pdf', { type: 'application/pdf' }))).toBe(true)
    expect(isAllowedFigureFile(new File(['x'], 'de.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }))).toBe(true)
    expect(isAllowedFigureFile(new File(['x'], 'de.gif', { type: 'image/gif' }))).toBe(false)
  })

  it('resolves relative markdown images from the figure url map', () => {
    expect(resolveImageSource('fig_1.png', 'fig_cover.png', 'https://cover', { 'fig_1.png': 'https://signed/fig_1.png' })).toBe('https://signed/fig_1.png')
    expect(resolveImageSource(
      'http://localhost:8081/student/assignments/a/attempts/fig_1.png',
      null,
      null,
      { 'fig_1.png': 'https://signed/fig_1.png' },
    )).toBe('https://signed/fig_1.png')
    expect(fileNameOf('imports/job/figures/fig_1.png')).toBe('fig_1.png')
  })
  it('renders chemistry with the same KaTeX instance used to validate input', () => {
    expect(() => katex.renderToString('\\ce{H2SO4 + 2 NaOH -> Na2SO4 + 2 H2O}', { throwOnError: true })).not.toThrow()
  })

  it('round trips mixed Vietnamese text and formulas through MathLive latex', () => {
    const markdown = 'Cho số đúng $\\bar{a}$ và số gần đúng $a$. Sai số tuyệt đối là:'
    const mathlive = markdownToMathlive(markdown)
    expect(mathlive).toContain('\\text{Cho số đúng }')
    expect(mathlive).toContain('\\bar{a}')
    expect(mathlive).not.toContain('$')
    expect(mathliveToMarkdown(mathlive)).toBe(markdown)
  })

  it('round trips a formula-only choice', () => {
    const markdown = '$\\Delta_{a}=|\\bar{a}-a|$'
    expect(mathliveToMarkdown(markdownToMathlive(markdown))).toBe(markdown)
  })

  it('turns imported exam latex into MathLive mixed text instead of dollar delimiters', () => {
    const markdown = 'Cho bốn điểm phân biệt $A, B, C, D$. Vectơ tổng $A B+C D+B C+D A$ bằng'
    const mathlive = markdownToMathlive(markdown)
    expect(mathlive).toContain('\\text{Cho bốn điểm phân biệt }')
    expect(mathlive).toContain('A, B, C, D')
    expect(mathlive).not.toContain('$')
    expect(mathliveToMarkdown(mathlive).replace(/\s+/g, '')).toBe(markdown.replace(/\s+/g, ''))
  })

  it('keeps markdown dollars for the text-mode editor and strips image syntax', () => {
    const markdown = 'Trong mặt phẳng $Oxy$, cho vectơ $a$ được biểu diễn như hình vẽ.\n![](https://cdn.mathpix.com/cropped/demo.png)'
    const { text, images } = extractMarkdownImages(markdown)
    expect(text).toContain('Trong mặt phẳng $Oxy$, cho vectơ $a$ được biểu diễn như hình vẽ.')
    expect(text).toContain('<!--tute-media-0-->')
    expect(images).toEqual([{ kind: 'image', markdown: '![](https://cdn.mathpix.com/cropped/demo.png)', alt: '', src: 'https://cdn.mathpix.com/cropped/demo.png' }])
    expect(valueForTextField('Trong mặt phẳng $Oxy$, cho vectơ $a$ được biểu diễn như hình vẽ.')).toBe('Trong mặt phẳng $Oxy$, cho vectơ $a$ được biểu diễn như hình vẽ.')
    expect(restoreMarkdownImages(text, images)).toContain('![](https://cdn.mathpix.com/cropped/demo.png)')
    expect(restoreMarkdownImages(text, images)).toContain('Trong mặt phẳng $Oxy$')
  })

  it('pulls LaTeX tabular out of the MathLive field so the variation table can render', () => {
    const markdown = String.raw`Cho hàm số $y=f(x)$ có bảng biến thiên sau.
\begin{tabular}[t]{|c|c|} \hline $x$ & $y$ \\ \hline 1 & 2 \\ \hline \end{tabular}
Khẳng định nào sau đây là đúng?`
    const { text, blocks } = extractEditorMedia(markdown)
    expect(text).toContain('Cho hàm số $y=f(x)$ có bảng biến thiên sau.')
    expect(text).toContain('<!--tute-media-0-->')
    expect(text).toContain('Khẳng định nào sau đây là đúng?')
    expect(blocks).toHaveLength(1)
    expect(blocks[0]).toMatchObject({ kind: 'table' })
    expect(blocks[0].markdown).toContain('\\begin{tabular}')
    const restored = restoreEditorMedia(text, blocks)
    expect(restored.indexOf('\\begin{tabular}')).toBeGreaterThan(restored.indexOf('sau.'))
    expect(restored.indexOf('Khẳng định')).toBeGreaterThan(restored.indexOf('\\end{tabular}'))
    const segments = splitEditorSegments(markdown)
    expect(segments.map((segment) => segment.kind)).toEqual(['text', 'media', 'text'])
    expect(joinEditorSegments(segments)).toContain('\\begin{tabular}')
    const withoutTable = removeEditorSegmentAt(segments, 1)
    expect(withoutTable.map((segment) => segment.kind)).toEqual(['text', 'text'])
    expect(joinEditorSegments(withoutTable)).not.toContain('\\begin{tabular}')
    const replaced = replaceEditorSegmentWithImage(segments, 1, 'fig_new.png')
    expect(replaced[1]).toMatchObject({ kind: 'media', block: { kind: 'image', src: 'fig_new.png' } })
    expect(joinEditorSegments(replaced)).toContain('![](fig_new.png)')
  })

  it('lets teachers edit the stem around a rendered bảng biến thiên instead of duplicating LaTeX', async () => {
    const markdown = String.raw`Cho hàm số $y=f(x)$ có bảng biến thiên sau.
\begin{tabular}[t]{|c|c|} \hline $x$ & $y$ \\ \hline 1 & 2 \\ \hline \end{tabular}
Khẳng định nào sau đây là đúng?`
    const { container } = render(
      <AssignmentEditorMediaProvider>
        <AssignmentRichTextEditor label="Nội dung câu hỏi" value={markdown} onChange={vi.fn()} />
      </AssignmentEditorMediaProvider>,
    )
    await waitFor(() => expect(container.querySelector('.tiptap')).toBeTruthy())
    expect(container.querySelectorAll('.tiptap')).toHaveLength(1)
    expect(container.querySelector('.assignment-tiptap-mathpix, .assignment-math-editor__media')).toBeTruthy()
    expect(container.textContent).not.toContain('\\begin{tabular}')
    expect(container.textContent).toContain('Cho hàm số')
    expect(container.textContent).toContain('Khẳng định nào sau đây là đúng?')
  })

  it('shows Vietnamese stem as wrapping prose with visual formulas instead of a math-field', async () => {
    const markdown = 'Cho bốn điểm phân biệt $A, B, C, D$. Vectơ tổng $AB+CD+BC+DA$ bằng'
    const { container } = render(
      <AssignmentEditorMediaProvider>
        <AssignmentRichTextEditor label="Nội dung câu hỏi" value={markdown} onChange={vi.fn()} />
      </AssignmentEditorMediaProvider>,
    )
    await waitFor(() => expect(container.querySelector('.tiptap')).toBeTruthy())
    const editor = container.querySelector('.tiptap, .assignment-prose-editor')
    expect(editor).toBeTruthy()
    expect(editor).toHaveAttribute('contenteditable', 'true')
    expect(container.querySelector('math-field')).toBeNull()
    expect(container.querySelectorAll('.assignment-prose-formula')).toHaveLength(2)
    expect(container.querySelector('.katex')).toBeTruthy()
    expect(editor?.textContent).toContain('Cho bốn điểm phân biệt')
    expect(editor?.textContent).not.toContain('$A, B, C, D$')
  })

  it('rejoins latex commands that were split into a newline and a command tail', () => {
    const broken = '$\\left(3\\sqrt{3}\night)\\vec i$, $x \neq 0$'
    const tokens = tokenizeProse(broken)
    const math = tokens.filter((token) => token.kind === 'math').map((token) => token.latex)
    expect(math[0]).toContain('\\right')
    expect(math[1]).toContain('\\neq')
    expect(tokenizeProse('Xem\nho học sinh')[0]).toMatchObject({ kind: 'text', value: 'Xem\nho học sinh' })
  })

  it('round trips mixed Vietnamese text and formulas through the prose serializer', () => {
    const markdown = 'Cho số đúng $\\bar{a}$ và số gần đúng $a$.\nSai số tuyệt đối là:'
    const host = document.createElement('div')
    host.innerHTML = markdownToProseHtml(markdown)
    expect(tokenizeProse(markdown).map((token) => token.kind)).toEqual(['text', 'math', 'text', 'math', 'text'])
    expect(serializeProse(host)).toBe(markdown)
  })

  it('round trips a stem with image, tabular and math through the Tiptap document model', () => {
    const markdown = String.raw`Cho hàm $y=f(x)$.
![](fig_1.png)
\begin{tabular}[t]{|c|} \hline 1 \\ \hline \end{tabular}
Khẳng định đúng?`
    expect(serializeTiptapDoc(markdownToTiptapDoc(markdown))).toContain('$y=f(x)$')
    expect(serializeTiptapDoc(markdownToTiptapDoc(markdown))).toContain('![](fig_1.png)')
    expect(serializeTiptapDoc(markdownToTiptapDoc(markdown))).toContain('\\begin{tabular}')
  })

  it('keeps the attach-image control on compact choice editors', async () => {
    const { findByRole } = render(
      <AssignmentEditorMediaProvider>
        <AssignmentRichTextEditor compact label="Phương án A" value="(a), (b), (d)." onChange={vi.fn()} />
      </AssignmentEditorMediaProvider>,
    )
    expect(await findByRole('button', { name: 'Thêm hình hoặc tệp vào Phương án A' })).toBeInTheDocument()
    expect(await findByRole('button', { name: 'Mở bàn phím công thức cho Phương án A' })).toBeInTheDocument()
  })
  it('uses the rubric attachment handler while keeping files in the existing answer editor', async () => {
    const onChange = vi.fn()
    const onUploadAttachment = vi.fn(async () => ({ filename: 'teacher-reference-local-test.pdf', imageUrl: 'blob:preview' }))
    const { container, findByRole } = render(<AssignmentEditorMediaProvider>
      <AssignmentRichTextEditor label="Đáp án chuẩn" value="Teacher text" onChange={onChange} onUploadAttachment={onUploadAttachment} />
    </AssignmentEditorMediaProvider>)
    await findByRole('button', { name: 'Thêm hình hoặc tệp vào Đáp án chuẩn' })
    const file = new File(['pdf'], 'answer.pdf', { type: 'application/pdf' })
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } })
    await waitFor(() => expect(onUploadAttachment).toHaveBeenCalledWith(file))
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(expect.stringContaining('[answer.pdf](teacher-reference-local-test.pdf)')))
    expect(String(onChange.mock.calls.at(-1)?.[0])).toContain('Teacher text')
  })

  it('deletes an inline image from the unified editor', async () => {
    const onChange = vi.fn()
    const { container, findByRole } = render(
      <AssignmentEditorMediaProvider>
        <AssignmentRichTextEditor
          label="Nội dung câu hỏi"
          value={'Đề bài\n![](https://cdn.mathpix.com/cropped/demo.png)\nPhần sau'}
          onChange={onChange}
        />
      </AssignmentEditorMediaProvider>,
    )
    await waitFor(() => expect(container.querySelector('.assignment-tiptap-image')).toBeTruthy())
    fireEvent.click(container.querySelector('.assignment-tiptap-image')!)
    fireEvent.click(await findByRole('button', { name: 'Xóa' }))
    await waitFor(() => expect(onChange).toHaveBeenCalled())
    const next = String(onChange.mock.calls.at(-1)?.[0] ?? '')
    expect(next).toContain('Đề bài')
    expect(next).toContain('Phần sau')
    expect(next).not.toContain('demo.png')
  })

  it('restores imported tabular content after MathLive spaced the dollar signs', () => {
    const original = String.raw`Cho hàm số $y=f(x)$ có bảng biến thiên sau.\begin{tabular}[t]{|c|c|}\hline $x$ & $y$\end{tabular}`
    const corrupted = 'Cho hàm số $ y=f(x) $ có bảng biến thiên sau. $ x $'
    expect(restoreImportedContent(corrupted, original)).toBe(original)
  })

  it('does not bring back a table or image the teacher deleted (scanned school-name header)', () => {
    const original = '<table><tr><td>SỞ GD&ĐT</td><td>ĐỀ KIỂM TRA</td></tr></table>\n\nCâu 1. Tính $1+1$.'
    expect(restoreImportedContent('Câu 1. Tính $1+1$.', original)).toBe('Câu 1. Tính $1+1$.')
    expect(restoreImportedContent('Đề bài', 'Đề bài\n![](fig_1.png)')).toBe('Đề bài')
  })

  it('compacts leftover spaced dollars so bảng biến thiên math can render', () => {
    const spaced = String.raw`Cho hàm số $ y=f(x) $ có bảng biến thiên sau.\begin{tabular}[t]{|c|c|}\hline $ x $ & $ y $\end{tabular}`
    const restored = restoreImportedContent(spaced, spaced)
    expect(restored).toContain('$y=f(x)$')
    expect(restored).toContain('$x$ & $y$')
    expect(restored).not.toMatch(/\$ x \$/)
  })

  it('repairs MathLive-escaped tabular so preview and the editor can read it again', () => {
    const escaped = 'Cho hàm số $ y=f(x) $ có bảng biến thiên sau. \\textbackslash begin\\textbraceleft tabular\\textbraceright\\lbrack t\\rbrack{|l|l|l|} \\textbackslash hline $ x $ \\textbackslash end\\textbraceleft tabular\\textbraceright Khẳng định nào sau đây là đúng?'
    const { text, blocks } = extractEditorMedia(escaped)
    expect(text).toContain('Cho hàm số $ y=f(x) $ có bảng biến thiên sau.')
    expect(text).toContain('Khẳng định nào sau đây là đúng?')
    expect(text).not.toContain('tabular')
    expect(blocks.some((block) => block.kind === 'table' && block.markdown.includes('\\begin{tabular}[t]'))).toBe(true)
  })

  it('does not throw on unbalanced dollar signs', () => {
    expect(() => markdownToMathlive('Giá trị $a và $b$ còn lại')).not.toThrow()
  })

  it('provides a fixed PDF and meaningful choices with valid tenth-point scores', () => {
    const review = createMockPrePublishAssignmentReview('class-1')
    expect(review.previewPdfUrl).toBe('/assets/mock-assignments/de-goc-25-cau.pdf')
    expect(review.questions).toHaveLength(25)
    expect(review.questions.reduce((total, question) => total + Math.round(question.score * 10), 0)).toBe(100)
    expect(review.questions.flatMap((question) => question.options).every((option) => !option.content.includes('Đáp án A'))).toBe(true)
  })
})
