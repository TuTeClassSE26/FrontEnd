import { useEffect, useId, useRef, useState } from 'react'

interface Option {
  value: string
  label: string
}
interface Props {
  label: string
  value: string
  options: readonly Option[]
  onChange: (value: string) => void
  placeholder: string
}

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('vi-VN')

export function LearningPathSearchSelect({ label, value, options, onChange, placeholder }: Props) {
  const id = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const selected = options.find(option => option.value === value)
  const filtered = options.filter(option => normalize(option.label).includes(normalize(query)))

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [])

  const choose = (option: Option) => {
    onChange(option.value)
    setQuery('')
    setOpen(false)
    inputRef.current?.blur()
  }

  return (
    <div className="lp-search-select" ref={rootRef}>
      <label htmlFor={id}>{label}</label>
      <div className={`lp-search-select-control ${open ? 'is-open' : ''}`}>
        <span className="lp-search-select-icon" aria-hidden="true">
          ⌕
        </span>
        <input
          id={id}
          ref={inputRef}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-activedescendant={open && filtered[activeIndex] ? `${id}-option-${activeIndex}` : undefined}
          value={open ? query : (selected?.label ?? '')}
          placeholder={placeholder}
          onFocus={() => {
            setQuery('')
            setActiveIndex(0)
            setOpen(true)
          }}
          onChange={event => {
            setQuery(event.target.value)
            setActiveIndex(0)
            setOpen(true)
          }}
          onKeyDown={event => {
            if (event.key === 'Escape') {
              setOpen(false)
              inputRef.current?.blur()
            }
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              setOpen(true)
              setActiveIndex(index => Math.min(index + 1, Math.max(0, filtered.length - 1)))
            }
            if (event.key === 'ArrowUp') {
              event.preventDefault()
              setActiveIndex(index => Math.max(index - 1, 0))
            }
            if (event.key === 'Enter' && open && filtered[activeIndex]) {
              event.preventDefault()
              choose(filtered[activeIndex])
            }
          }}
        />
      </div>
      {open && (
        <div className="lp-search-select-menu" id={`${id}-list`} role="listbox" aria-label={label}>
          {filtered.length ? (
            filtered.map((option, index) => (
              <button
                key={option.value}
                id={`${id}-option-${index}`}
                type="button"
                role="option"
                aria-selected={option.value === value}
                className={index === activeIndex ? 'is-active' : ''}
                onMouseDown={event => event.preventDefault()}
                onClick={() => choose(option)}
              >
                {option.label}
                {option.value === value && <span aria-hidden="true">✓</span>}
              </button>
            ))
          ) : (
            <p>Không tìm thấy kết quả</p>
          )}
        </div>
      )}
    </div>
  )
}
