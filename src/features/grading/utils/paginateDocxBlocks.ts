import type { DocxPreviewBlockDto, DocxPreviewInlineDto, DocxPreviewTableRowDto } from '../types/docxPreview.types'

export const DOCX_PAGE = {
  width: 1120,
  height: 1123,
  padding: 36,
  footer: 64,
  gap: 24,
}

export const DOCX_ROW_HEIGHT = 37
export const DOCX_IMAGE_CELL_HEIGHT = 108
export const DOCX_TABLE_CHROME = 36
export const DOCX_IMAGE_HEIGHT = 640
export const DOCX_EQUATION_HEIGHT = 64
export const DOCX_PACK_SAFETY = 48
export const DOCX_INNER_HEIGHT = DOCX_PAGE.height - DOCX_PAGE.padding - DOCX_PAGE.footer

const DOCX_CHARS_PER_LINE = 72
const DOCX_LINE_HEIGHT = 26
const DOCX_PARAGRAPH_MARGIN = 14
const DOCX_INLINE_EQUATION_CHARS = 12

export interface DocxPageItem {
  blockIndex: number
  rowStart?: number
  rowEnd?: number
}

function estimateRowHeight(row?: DocxPreviewTableRowDto | null) {
  if (!row) return DOCX_ROW_HEIGHT
  return row.cells.some((cell) => cell.image) ? DOCX_IMAGE_CELL_HEIGHT : DOCX_ROW_HEIGHT
}

function inlineWeight(inline: DocxPreviewInlineDto) {
  if (inline.type === 'equation') return DOCX_INLINE_EQUATION_CHARS
  return (inline.text ?? '').length
}

export function estimateBlockHeight(block: DocxPreviewBlockDto) {
  if (block.type === 'page_break') return 0
  if (block.type === 'image') return DOCX_IMAGE_HEIGHT
  if (block.type === 'equation') return DOCX_EQUATION_HEIGHT
  if (block.type === 'table') {
    const rows = block.rows ?? []
    const body = rows.reduce((sum, row) => sum + estimateRowHeight(row), 0)
    return DOCX_TABLE_CHROME + Math.max(body, DOCX_ROW_HEIGHT)
  }
  const chars = Math.max(1, (block.inlines ?? []).reduce((sum, inline) => sum + inlineWeight(inline), 0))
  const lines = Math.max(1, Math.ceil(chars / DOCX_CHARS_PER_LINE))
  return lines * DOCX_LINE_HEIGHT + DOCX_PARAGRAPH_MARGIN
}

export function tableSliceHeight(
  rows: DocxPreviewTableRowDto[],
  rowStart: number,
  rowEnd: number,
  repeatHeader: boolean,
) {
  const header = repeatHeader ? estimateRowHeight(rows[0]) : 0
  const body = rows.slice(rowStart, rowEnd).reduce((sum, row) => sum + estimateRowHeight(row), 0)
  return DOCX_TABLE_CHROME + header + Math.max(body, DOCX_ROW_HEIGHT)
}

export function paginateDocxBlocks(blocks: DocxPreviewBlockDto[]): DocxPageItem[][] {
  const inner = DOCX_INNER_HEIGHT - DOCX_PACK_SAFETY
  const pages: DocxPageItem[][] = [[]]
  let used = 0

  const current = () => pages[pages.length - 1]
  const startPage = () => {
    if (current().length === 0) return
    pages.push([])
    used = 0
  }

  const place = (item: DocxPageItem, height: number) => {
    current().push(item)
    used += height
  }

  const packTable = (block: DocxPreviewBlockDto, blockIndex: number) => {
    const rows = block.rows ?? []
    const total = Math.max(rows.length, 1)
    let cursor = 0

    while (cursor < total) {
      const continuation = cursor > 0
      const headerHeight = continuation ? estimateRowHeight(rows[0]) : 0
      const minHeight = DOCX_TABLE_CHROME + headerHeight + estimateRowHeight(rows[Math.min(cursor, rows.length - 1)])
      if (current().length > 0 && used + minHeight > inner) startPage()

      const remaining = Math.max(inner - used, minHeight)
      const budget = remaining - DOCX_TABLE_CHROME - headerHeight
      let take = 0
      let rowsHeight = 0
      while (cursor + take < total) {
        const rowHeight = estimateRowHeight(rows[cursor + take])
        if (take > 0 && rowsHeight + rowHeight > budget) break
        if (take === 0 && rowHeight > budget) {
          take = 1
          rowsHeight = rowHeight
          break
        }
        rowsHeight += rowHeight
        take += 1
      }
      take = Math.max(1, take)
      const height = tableSliceHeight(rows, cursor, cursor + take, continuation)
      place({ blockIndex, rowStart: cursor, rowEnd: cursor + take }, Math.min(height, inner))
      cursor += take
      if (cursor < total) startPage()
    }
  }

  blocks.forEach((block, index) => {
    if (block.type === 'page_break') {
      startPage()
      return
    }

    if (block.type === 'table') {
      packTable(block, index)
      return
    }

    const height = Math.min(Math.max(estimateBlockHeight(block), 1), inner)
    if (current().length > 0 && used + height > inner) startPage()
    place({ blockIndex: index }, height)
  })

  const filled = pages.filter((page) => page.length > 0)
  return filled.length > 0 ? filled : [[]]
}
