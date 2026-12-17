import { pageRangeLabel } from '../../utils/pagination'

interface StudentPagerProps {
  /** Items in all pages (stages or tasks). */
  total: number
  /** Current page, 0-based. */
  page: number
  pages: number
  /** Noun of one item, e.g. "Chặng" or "Nhiệm vụ". */
  noun: string
  onChange: (page: number) => void
  className?: string
}

/** ‹ Chặng 5–8 · Trang 2/3 › — only shown when there is more than one page. */
export function StudentPager({ total, page, pages, noun, onChange, className }: StudentPagerProps) {
  if (pages <= 1) return null
  return (
    <nav className={`slp-pager ${className ?? ''}`.trim()} aria-label={`Phân trang ${noun.toLowerCase()}`}>
      <button
        type="button"
        className="slp-pager__btn"
        onClick={() => onChange(page - 1)}
        disabled={page <= 0}
        aria-label={`${noun} trước`}
      >
        ‹
      </button>
      <span className="slp-pager__label" aria-live="polite">
        {noun} {pageRangeLabel(total, page)} <span aria-hidden="true">·</span> Trang {page + 1}/{pages}
      </span>
      <button
        type="button"
        className="slp-pager__btn"
        onClick={() => onChange(page + 1)}
        disabled={page >= pages - 1}
        aria-label={`${noun} tiếp theo`}
      >
        ›
      </button>
    </nav>
  )
}
