export type DocxPreviewMode = 'structured' | 'libreoffice' | 'docx-preview' | 'mammoth'

export interface DocxPreviewInlineDto {
  type: 'text' | 'equation'
  text?: string | null
  latex?: string | null
  bold?: boolean
  italic?: boolean
}

export interface DocxPreviewImageDto {
  contentType: string
  dataUrl: string
  sha256: string
  altText?: string | null
}

export interface DocxPreviewTableCellDto {
  text: string
  inlines?: DocxPreviewInlineDto[] | null
  image?: DocxPreviewImageDto | null
}

export interface DocxPreviewTableRowDto {
  cells: DocxPreviewTableCellDto[]
}

export interface DocxPreviewBlockDto {
  type: 'paragraph' | 'table' | 'image' | 'equation' | 'page_break'
  inlines?: DocxPreviewInlineDto[] | null
  rows?: DocxPreviewTableRowDto[] | null
  image?: DocxPreviewImageDto | null
  latex?: string | null
}

export interface DocxStructuredPreviewDto {
  fileName: string
  blocks: DocxPreviewBlockDto[]
  stats: {
    paragraphs: number
    tables: number
    tableDataRows: number
    images: number
    equations: number
    processingMilliseconds: number
    sourceSha256: string
  }
  warnings: string[]
}
