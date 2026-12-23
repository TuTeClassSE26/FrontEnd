import { useState } from 'react'
import { Button } from './LearningPathButton'

interface Props {
  className: string
  students: readonly string[]
  selected: string[]
  onChange: (students: string[]) => void
  onDone: () => void
}

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('vi')
    .replace(/đ/g, 'd')
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map(part => part[0])
    .join('')
    .toLocaleUpperCase('vi')
}

export function LearningPathGroupPicker({ className, students, selected, onChange, onDone }: Props) {
  const [query, setQuery] = useState('')
  const visible = students.filter(name => normalize(name).includes(normalize(query.trim())))
  const toggle = (name: string, checked: boolean) =>
    onChange(checked ? [...selected, name] : selected.filter(item => item !== name))

  return (
    <div className="lp-group-picker">
      <div className="lp-group-picker-toolbar">
        <label htmlFor="lp-group-search">Tìm học sinh</label>
        <input
          id="lp-group-search"
          type="search"
          autoComplete="off"
          placeholder="Nhập tên học sinh…"
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
        <p>
          {selected.length} học sinh đã chọn · {className}
        </p>
      </div>
      <div className="lp-group-picker-list" role="group" aria-label="Danh sách học sinh">
        {visible.map(name => (
          <label key={name} className="lp-group-member">
            <input
              type="checkbox"
              aria-label={name}
              checked={selected.includes(name)}
              onChange={event => toggle(name, event.target.checked)}
            />
            <span className="lp-group-avatar" aria-hidden="true">
              {initials(name)}
            </span>
            <span className="lp-group-name">{name}</span>
          </label>
        ))}
        {visible.length === 0 && <p className="lp-group-empty">Không tìm thấy học sinh phù hợp.</p>}
      </div>
      <div className="lp-group-picker-footer">
        <Button kind="primary" onClick={onDone}>
          Xong
        </Button>
      </div>
    </div>
  )
}
