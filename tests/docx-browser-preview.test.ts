import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { renderAsync } from 'docx-preview'
import * as mammoth from 'mammoth'
import {
  isIgnoredOfficeMathWarning,
  ommlToLatex,
  prepareDocxForBrowserPreview,
  prepareDocxForMammoth,
  renderDocxDomNode,
  toMammothInput,
  wrapMammothHtml,
} from '@/features/grading/services/docxBrowserPreview.service'

const fixturePath = `${process.cwd()}/materials/Answerdocx_Toan_Ly_Hoa.docx`

async function fixtureBuffer() {
  const bytes = await readFile(fixturePath)
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
}

describe('DOCX browser preview compatibility', () => {
  it('renders the real DOCX with docx-preview', async () => {
    const container = document.createElement('div')
    const styles = document.createElement('div')
    document.body.append(container, styles)
    const prepared = await prepareDocxForBrowserPreview(await fixtureBuffer())
    await renderAsync(prepared, container, styles, { breakPages: true, useBase64URL: true, h: renderDocxDomNode })
    expect(container.textContent).toContain('BÀI LÀM DOCX HỖN HỢP')
    expect(container.querySelectorAll('table').length).toBeGreaterThanOrEqual(3)
    expect(container.querySelectorAll('img').length).toBeGreaterThanOrEqual(3)
  }, 30_000)

  it('appends children when rendering a document fragment', () => {
    const node = renderDocxDomNode({
      tagName: '#fragment',
      children: [{ tagName: 'span', children: ['hi'] }],
    })
    expect(node.childNodes).toHaveLength(1)
    expect(node.textContent).toBe('hi')
  })

  it('converts OMML fractions to LaTeX', () => {
    const xml = new DOMParser().parseFromString(
      `<m:oMath xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><m:f><m:num><m:r><m:t>a</m:t></m:r></m:num><m:den><m:r><m:t>b</m:t></m:r></m:den></m:f></m:oMath>`,
      'application/xml',
    )
    expect(ommlToLatex(xml.documentElement)).toContain('\\frac{a}{b}')
  })

  it('prepares the real DOCX so Mammoth keeps formulas instead of dropping oMath', async () => {
    const prepared = await prepareDocxForMammoth(await fixtureBuffer())
    const result = await mammoth.convertToHtml(toMammothInput(prepared))
    expect(result.messages.filter((item) => isIgnoredOfficeMathWarning(item.message))).toHaveLength(0)
    expect(result.value).toMatch(/\$\$[\s\S]+\$\$/)
    const html = wrapMammothHtml(result.value)
    expect(html).toContain('katex')
    expect(html).toContain('BÀI LÀM DOCX HỖN HỢP')
  })
})
