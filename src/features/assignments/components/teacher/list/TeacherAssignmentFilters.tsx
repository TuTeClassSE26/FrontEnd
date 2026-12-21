import { SearchOutlined, SortAscendingOutlined, SortDescendingOutlined } from '@ant-design/icons'
import { Input, type InputRef } from 'antd'
import { useEffect, useRef } from 'react'

export type TeacherAssignmentStatusFilter = 'all' | 'needs-grading' | 'draft'
export type TeacherAssignmentSortOrder = 'newest' | 'oldest'

const SORT_OPTIONS: Array<{ value: TeacherAssignmentSortOrder; label: string }> = [
  { value: 'newest', label: 'Buổi học mới nhất' },
  { value: 'oldest', label: 'Buổi học cũ nhất' },
]

interface TeacherAssignmentSearchProps {
  value: string
  onChange: (value: string) => void
}

interface TeacherAssignmentStatusChipsProps {
  status: string
  counts: Record<TeacherAssignmentStatusFilter, number>
  onStatusChange: (value: TeacherAssignmentStatusFilter) => void
}

const STATUS_CHIPS: Array<{ value: TeacherAssignmentStatusFilter; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 'needs-grading', label: 'Cần chấm' },
  { value: 'draft', label: 'Bản nháp' },
]

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

export function TeacherAssignmentSearch({ value, onChange }: TeacherAssignmentSearchProps) {
  const inputRef = useRef<InputRef>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isCtrlK = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k'
      const isSlash = event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !isTypingTarget(event.target)
      if (!isCtrlK && !isSlash) return
      event.preventDefault()
      inputRef.current?.focus()
      inputRef.current?.select()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return <div className="teacher-assignments__search">
    <Input
      ref={inputRef}
      prefix={<SearchOutlined />}
      suffix={value ? undefined : <kbd className="teacher-assignments__search-hint" aria-hidden="true">/</kbd>}
      allowClear
      aria-label="Tìm bài tập hoặc buổi học"
      placeholder="Tìm bài tập hoặc buổi học..."
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          if (value) onChange('')
          else inputRef.current?.blur()
        }
      }}
    />
  </div>
}

export function TeacherAssignmentStatusChips({ status, counts, onStatusChange }: TeacherAssignmentStatusChipsProps) {
  return <div className="teacher-assignments__chips" role="group" aria-label="Lọc theo trạng thái">
    {STATUS_CHIPS.map((chip) => {
      const isActive = status === chip.value
      const isAlert = chip.value === 'needs-grading' && counts[chip.value] > 0
      return <button
        key={chip.value}
        type="button"
        aria-pressed={isActive}
        className={`teacher-assignments__chip${isActive ? ' is-active' : ''}${isAlert ? ' is-alert' : ''}`}
        onClick={() => onStatusChange(chip.value)}
      >
        {chip.label} <span className="teacher-assignments__chip-count">{counts[chip.value]}</span>
      </button>
    })}
  </div>
}

export function TeacherAssignmentSort({ value, onChange }: { value: TeacherAssignmentSortOrder; onChange: (value: TeacherAssignmentSortOrder) => void }) {
  const next: TeacherAssignmentSortOrder = value === 'newest' ? 'oldest' : 'newest'
  const label = SORT_OPTIONS.find((option) => option.value === value)?.label ?? ''
  const nextLabel = SORT_OPTIONS.find((option) => option.value === next)?.label ?? ''
  return <button
    type="button"
    className="teacher-assignments__sort-btn"
    aria-label={`Sắp xếp: ${label}. Bấm để đổi sang ${nextLabel}`}
    title={`Bấm để đổi sang: ${nextLabel}`}
    onClick={() => onChange(next)}
  >
    {value === 'newest' ? <SortDescendingOutlined /> : <SortAscendingOutlined />}
    <span>{label}</span>
  </button>
}
