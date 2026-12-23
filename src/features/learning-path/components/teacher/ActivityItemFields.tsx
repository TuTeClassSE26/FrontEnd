import { AssignmentRichTextEditor } from '@/shared/components/question-content/rich-editor/AssignmentRichTextEditor'
import { useState } from 'react'
import { Button, Input, Select } from 'antd'
import type { EditorItem, ItemKind } from '../../types/activityItems.types'
import { LIMITS, WORDS } from '../../utils/activityItems'

/** The fields of one item being edited in place: the two sides, and (folded away) the optional details. */
export function ActivityItemFields({
  kind,
  item,
  error,
  knowledgeOptions,
  onChange,
  onDone,
  onCancel,
}: {
  kind: ItemKind
  item: EditorItem
  error: string | null
  knowledgeOptions: { value: string; label: string }[]
  onChange: (patch: Partial<EditorItem>) => void
  onDone: () => void
  onCancel: () => void
}) {
  const words = WORDS[kind]
  const hasDetails = kind === 'FLASHCARD' && Boolean(item.keyword || item.example || item.commonMistake || item.hint)
  const [more, setMore] = useState(hasDetails)
  const id = (name: string) => `lp-ai-${item.key}-${name}`
  return (
    <div className="lp-kc-form">
      <div className="lp-live-field lp-kc-rich">
        <span>{words.left}</span>
        <AssignmentRichTextEditor label={words.left} value={item.left} onChange={(left) => onChange({ left })} compact enableAttachments={false} />
      </div>
      <div className="lp-live-field lp-kc-rich">
        <span>{words.right}</span>
        <AssignmentRichTextEditor label={words.right} value={item.right} onChange={(right) => onChange({ right })} compact enableAttachments={false} />
      </div>
      {kind === 'FLASHCARD' && (
        <>
          <Button type="link" size="small" className="lp-live-back" onClick={() => setMore((v) => !v)}>
            {more ? 'Ẩn chi tiết' : 'Thêm chi tiết (từ khoá điền ô trống, ví dụ, gợi ý…)'}
          </Button>
          {more && (
            <>
              <label className="lp-live-field" htmlFor={id('keyword')}>
                <span>Từ khoá để điền ô trống</span>
                <Input
                  id={id('keyword')}
                  maxLength={LIMITS.keyword}
                  value={item.keyword}
                  placeholder="Phải có trong mặt sau; để trống = điền cả mặt sau"
                  onChange={(e) => onChange({ keyword: e.target.value })}
                />
              </label>
              <label className="lp-live-field" htmlFor={id('example')}>
                <span>Ví dụ</span>
                <Input.TextArea id={id('example')} rows={2} maxLength={LIMITS.note} value={item.example} onChange={(e) => onChange({ example: e.target.value })} />
              </label>
              <label className="lp-live-field" htmlFor={id('mistake')}>
                <span>Lỗi hay gặp</span>
                <Input.TextArea id={id('mistake')} rows={2} maxLength={LIMITS.note} value={item.commonMistake} onChange={(e) => onChange({ commonMistake: e.target.value })} />
              </label>
              <label className="lp-live-field" htmlFor={id('hint')}>
                <span>Gợi ý</span>
                <Input id={id('hint')} maxLength={LIMITS.hint} value={item.hint} onChange={(e) => onChange({ hint: e.target.value })} />
              </label>
              {knowledgeOptions.length > 0 && (
                <label className="lp-live-field" htmlFor={id('node')}>
                  <span>Kiến thức</span>
                  <Select
                    id={id('node')}
                    value={item.knowledgeNodeId ?? undefined}
                    allowClear
                    placeholder="Không gắn kiến thức"
                    options={knowledgeOptions}
                    onChange={(v) => onChange({ knowledgeNodeId: v ?? null })}
                  />
                </label>
              )}
            </>
          )}
        </>
      )}
      {error && <span role="alert" className="lp-live-muted lp-qm-error">{error}</span>}
      <span className="lp-live-actions lp-live-actions--start">
        <Button size="small" type="primary" onClick={onDone}>
          Xong
        </Button>
        <Button size="small" onClick={onCancel}>
          Huỷ
        </Button>
      </span>
    </div>
  )
}
