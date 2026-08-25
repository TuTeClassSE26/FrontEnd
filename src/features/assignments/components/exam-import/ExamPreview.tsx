import { DownloadOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import type { ExamPreviewPage, ReviewQuestion } from '../../types/examImport.types'
import { BboxOverlay } from './BboxOverlay'

interface ExamPreviewProps {
  pages: ExamPreviewPage[]
  pageNumber: number
  selectedQuestion?: ReviewQuestion
  previewPdfUrl: string | null
  onPageChange: (page: number) => void
}

export function ExamPreview({ pages, pageNumber, selectedQuestion, previewPdfUrl, onPageChange }: ExamPreviewProps) {
  const page = pages.find((item) => item.pageNumber === pageNumber) ?? pages[0]
  const pageIndex = page ? pages.indexOf(page) : -1
  return (
    <section className="teacher-exam-import__preview" aria-label="Bản xem trước đề">
      <header>
        <div><strong>Bản xem trước</strong><span>Trang {page?.pageNumber ?? 0}/{pages.length}</span></div>
        {previewPdfUrl && <a href={previewPdfUrl} target="_blank" rel="noreferrer"><DownloadOutlined /> PDF</a>}
      </header>
      <div className="teacher-exam-import__paper-wrap">
        {page ? (
          <div className="teacher-exam-import__paper">
            <img src={page.imageUrl} alt={`Bản xem trước trang ${page.pageNumber}`} />
            {selectedQuestion?.source.pageNumber === page.pageNumber && <BboxOverlay bbox={selectedQuestion.source.bbox} />}
          </div>
        ) : <p>Không có trang xem trước.</p>}
      </div>
      <footer>
        <Button icon={<LeftOutlined />} disabled={pageIndex <= 0} onClick={() => onPageChange(pages[pageIndex - 1].pageNumber)}>Trang trước</Button>
        <Button icon={<RightOutlined />} iconPosition="end" disabled={pageIndex < 0 || pageIndex >= pages.length - 1} onClick={() => onPageChange(pages[pageIndex + 1].pageNumber)}>Trang sau</Button>
      </footer>
    </section>
  )
}

