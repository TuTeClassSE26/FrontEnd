/** Pages of at most `size` items: the island map shows 4 stages and the stage trail 4 tasks per page. */
export const PAGE_SIZE = 4

export function pageCount(total: number, size = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / size))
}

/** The page (0-based) that holds the item at `index`; an unknown index (-1) falls back to the first page. */
export function pageOfIndex(index: number, total: number, size = PAGE_SIZE): number {
  if (index < 0) return 0
  return Math.min(pageCount(total, size) - 1, Math.floor(index / size))
}

export function clampPage(page: number, total: number, size = PAGE_SIZE): number {
  return Math.min(pageCount(total, size) - 1, Math.max(0, page))
}

export function pageSlice<T>(items: T[], page: number, size = PAGE_SIZE): T[] {
  const start = clampPage(page, items.length, size) * size
  return items.slice(start, start + size)
}

/** 1-based inclusive range shown on a page, e.g. "5–8"; "5" when the page holds a single item. */
export function pageRangeLabel(total: number, page: number, size = PAGE_SIZE): string {
  const start = clampPage(page, total, size) * size + 1
  const end = Math.min(total, start + size - 1)
  return start === end ? `${start}` : `${start}–${end}`
}
