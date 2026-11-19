import { DeleteOutlined, EditOutlined } from '@ant-design/icons'
import { Button, Input, Popover } from 'antd'
import { useState } from 'react'

export interface AssignmentMatrixCounts {
  recognize: number
  understand: number
  apply: number
  mcq: number
  trueFalse: number
  essay: number
}

export const EMPTY_MATRIX_COUNTS: AssignmentMatrixCounts = {
  recognize: 0,
  understand: 0,
  apply: 0,
  mcq: 0,
  trueFalse: 0,
  essay: 0,
}

export interface AssignmentMatrixRowView {
  nodeId: string
  name: string
  requirement: string | null
  requirementLines?: Array<{ text: string; level: string | null }>
  counts: AssignmentMatrixCounts
}

const LEVEL_LABEL: Record<string, string> = {
  Recognize: 'Nhận biết',
  Understand: 'Thông hiểu',
  Apply: 'Vận dụng',
  ApplyHigh: 'Vận dụng cao',
}

const COUNT_KEYS = ['recognize', 'understand', 'apply', 'mcq', 'trueFalse', 'essay'] as const
type CountKey = (typeof COUNT_KEYS)[number]

const LEVEL_COLUMNS: Array<{ key: CountKey; label: string }> = [
  { key: 'recognize', label: 'Nhận biết' },
  { key: 'understand', label: 'Thông hiểu' },
  { key: 'apply', label: 'Vận dụng' },
]
const TYPE_COLUMNS: Array<{ key: CountKey; label: string }> = [
  { key: 'mcq', label: 'TN' },
  { key: 'trueFalse', label: 'DS' },
  { key: 'essay', label: 'TL' },
]

export function matrixLevelTotal(counts: AssignmentMatrixCounts) {
  return counts.recognize + counts.understand + counts.apply
}

export function matrixTypeTotal(counts: AssignmentMatrixCounts) {
  return counts.mcq + counts.trueFalse + counts.essay
}

export function matrixRowIsUnbalanced(counts: AssignmentMatrixCounts) {
  const level = matrixLevelTotal(counts)
  const type = matrixTypeTotal(counts)
  return level !== type && (level > 0 || type > 0)
}

interface AssignmentMatrixTableProps {
  rows: AssignmentMatrixRowView[]
  onCountChange: (nodeId: string, key: CountKey, value: number) => void
  onRequirementEdit: (nodeId: string, value: string) => void
  onRemove: (nodeId: string) => void
}

function RequirementEditor(props: { value: string; onSave: (value: string) => void }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(props.value)
  return (
    <Popover
      trigger="click"
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setDraft(props.value)
      }}
      content={(
        <div className="teacher-exam-import__requirement-editor">
          <Input.TextArea
            rows={4}
            maxLength={2000}
            value={draft}
            placeholder="Thêm hoặc sửa yêu cầu cần đạt"
            onChange={(event) => setDraft(event.target.value)}
          />
          <Button size="small" type="primary" onClick={() => { props.onSave(draft.trim()); setOpen(false) }}>Xong</Button>
        </div>
      )}
    >
      <button type="button" className="teacher-exam-import__matrix-edit" aria-label="Sửa yêu cầu cần đạt">
        <EditOutlined />
      </button>
    </Popover>
  )
}

function CountCell(props: {
  value: number
  onChange: (value: number) => void
}) {
  return (
    <input
      className="teacher-exam-import__matrix-input"
      inputMode="numeric"
      aria-label="Số câu"
      value={props.value === 0 ? '' : String(props.value)}
      onChange={(event) => {
        const digits = event.target.value.replace(/\D/g, '')
        const next = digits === '' ? 0 : Math.min(50, Number(digits))
        props.onChange(next)
      }}
    />
  )
}

function RequirementLines(props: { text: string | null; lines?: Array<{ text: string; level: string | null }> }) {
  const lines = (props.lines ?? []).filter((line) => line.text.trim())
  if (lines.length === 0) {
    const plain = (props.text ?? '').split('\n').map((line) => line.trim()).filter(Boolean)
    if (plain.length === 0) return <span>—</span>
    if (plain.length === 1) return <span>{plain[0]}</span>
    return (
      <ul className="teacher-exam-import__requirement-list">
        {plain.map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}
      </ul>
    )
  }
  return (
    <ul className="teacher-exam-import__requirement-list">
      {lines.map((line) => (
        <li key={`${line.level ?? 'null'}-${line.text}`}>
          <span
            className={line.level ? 'teacher-exam-import__level-tag' : 'teacher-exam-import__level-tag is-empty'}
            title={line.level ? undefined : 'Yêu cầu tổng hợp, không gắn mức độ cố định — câu hỏi theo mức độ bạn phân bổ'}
          >
            {line.level ? LEVEL_LABEL[line.level] ?? line.level : 'Tổng hợp'}
          </span>
          <span>{line.text}</span>
        </li>
      ))}
    </ul>
  )
}

export function AssignmentMatrixTable(props: AssignmentMatrixTableProps) {
  const totals = props.rows.reduce((sum, row) => {
    for (const key of COUNT_KEYS) sum[key] += row.counts[key]
    return sum
  }, { ...EMPTY_MATRIX_COUNTS })

  return (
    <div className="teacher-exam-import__matrix">
      <table>
        <thead>
          <tr>
            <th rowSpan={2}>STT</th>
            <th rowSpan={2}>Nội dung kiến thức</th>
            <th rowSpan={2}>Yêu cầu cần đạt</th>
            <th colSpan={3}>Mức độ nhận thức</th>
            <th colSpan={3}>Số câu</th>
            <th rowSpan={2}>Tổng</th>
            <th rowSpan={2} />
          </tr>
          <tr>
            {LEVEL_COLUMNS.map((column) => <th key={column.key}>{column.label}</th>)}
            {TYPE_COLUMNS.map((column) => <th key={column.key}>{column.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {props.rows.map((row, index) => (
            <tr key={row.nodeId} className={matrixRowIsUnbalanced(row.counts) ? 'is-unbalanced' : undefined}>
              <td className="is-index">{index + 1}</td>
              <td className="is-text">{row.name}</td>
              <td className="is-text">
                <div className="teacher-exam-import__requirement-cell">
                  <RequirementLines text={row.requirement} lines={row.requirementLines} />
                  <RequirementEditor
                    value={row.requirement?.trim() ?? ''}
                    onSave={(value) => props.onRequirementEdit(row.nodeId, value)}
                  />
                </div>
              </td>
              {LEVEL_COLUMNS.map((column) => (
                <td key={column.key}>
                  <CountCell value={row.counts[column.key]} onChange={(value) => props.onCountChange(row.nodeId, column.key, value)} />
                </td>
              ))}
              {TYPE_COLUMNS.map((column) => (
                <td key={column.key}>
                  <CountCell value={row.counts[column.key]} onChange={(value) => props.onCountChange(row.nodeId, column.key, value)} />
                </td>
              ))}
              <td className="is-total">{matrixTypeTotal(row.counts) || ''}</td>
              <td>
                <button type="button" className="teacher-exam-import__matrix-remove" aria-label={`Bỏ ${row.name}`} onClick={() => props.onRemove(row.nodeId)}>
                  <DeleteOutlined />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3}>Tổng</td>
            {LEVEL_COLUMNS.map((column) => <td key={column.key}>{totals[column.key]}</td>)}
            {TYPE_COLUMNS.map((column) => <td key={column.key}>{totals[column.key]}</td>)}
            <td>{matrixTypeTotal(totals)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
