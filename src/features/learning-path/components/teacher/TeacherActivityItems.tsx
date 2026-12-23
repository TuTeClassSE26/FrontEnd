import { useMemo, useState } from 'react'
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import { Alert, App, Button, Checkbox, Empty, Modal, Skeleton, Tabs, Tag, Tooltip } from 'antd'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useActivityItems, useKnowledgeCards } from '../../hooks/useLearningPathQueries'
import type { LearningActivity } from '../../types/learningPathApi.types'
import type { EditorItem, ItemKind } from '../../types/activityItems.types'
import {
  emptyItem,
  itemError,
  itemFromKnowledgeCard,
  itemsFromActivity,
  MAX_ITEMS,
  MIN_ITEMS,
  signature,
  toFlashcardPayload,
  toPairPayload,
  WORDS,
} from '../../utils/activityItems'
import { LearningPathRichText } from '../shared/LearningPathRichText'
import { ActivityItemFields } from './ActivityItemFields'

interface Props {
  pathId: string
  /** Editing a template of the library instead of a path. */
  templateId?: string
  /** The activity as it is in the latest path detail. Only FLASHCARD and MATCHING are edited here. */
  activity: LearningActivity | null
  /** Lesson of the activity's stage: where the knowledge cards come from. */
  lessonNodeId: string | null
  onClose: () => void
}

/**
 * Cards of a flashcard task / pairs of a matching task, edited like the questions of a quiz: change or remove any
 * item, write a new one, or take approved cards from the teacher's "Kho thẻ kiến thức". Nothing is sent until "Lưu";
 * saving keeps exactly the listed items, so a task that is short by choice stops counting as missing.
 */
export function TeacherActivityItems({ pathId, templateId, activity, lessonNodeId, onClose }: Props) {
  const kind: ItemKind | null = activity?.kind === 'FLASHCARD' || activity?.kind === 'MATCHING' ? activity.kind : null
  return activity && kind ? (
    <ItemsEditor key={activity.activityId} pathId={pathId} templateId={templateId} activity={activity} kind={kind} lessonNodeId={lessonNodeId} onClose={onClose} />
  ) : null
}


function ItemsEditor({
  pathId,
  templateId,
  activity,
  kind,
  lessonNodeId,
  onClose,
}: Props & { activity: LearningActivity; kind: ItemKind }) {
  const { message, modal } = App.useApp()
  const words = WORDS[kind]
  const { saveCards, savePairs } = useActivityItems(pathId, activity.activityId, templateId)
  const cards = useKnowledgeCards(lessonNodeId)
  const [items, setItems] = useState<EditorItem[]>(() => itemsFromActivity(activity))
  const [saved, setSaved] = useState(() => signature(itemsFromActivity(activity)))
  const [tab, setTab] = useState<'current' | 'cards'>('current')
  // The item being edited in place: `backup` is what "Huỷ" goes back to (null = the item is new and is dropped).
  const [editing, setEditing] = useState<{ key: string; backup: EditorItem | null; error: string | null } | null>(null)
  const [picked, setPicked] = useState<string[]>([])

  const requested = activity.requestedItemCount
  const dirty = signature(items) !== saved
  const short = Math.max(0, requested - items.length)
  const busy = saveCards.isPending || savePairs.isPending
  // Saving an unchanged list is how the teacher keeps fewer items than asked for: it resets "missing" to 0.
  const canSave = !editing && (dirty || short > 0) && items.length >= MIN_ITEMS[kind] && items.length <= MAX_ITEMS

  const nodeNames = useMemo(() => {
    const map = new Map<string, string>()
    for (const k of cards.data?.knowledge ?? []) map.set(k.knowledgeNodeId, k.name)
    return map
  }, [cards.data])
  const knowledgeOptions = [...nodeNames.entries()].map(([value, label]) => ({ value, label }))

  const usedCards = new Set(items.map((i) => i.sourceCardId).filter(Boolean))
  const available = (cards.data?.knowledge ?? [])
    .map((k) => ({ ...k, cards: k.cards.filter((c) => c.isApproved && !usedCards.has(c.cardId)) }))
    .filter((k) => k.cards.length > 0)
  const availableCount = available.reduce((sum, k) => sum + k.cards.length, 0)

  function close() {
    if (!dirty && !editing) return onClose()
    modal.confirm({
      title: 'Bỏ các thay đổi chưa lưu?',
      okText: 'Bỏ thay đổi',
      okButtonProps: { danger: true },
      cancelText: 'Tiếp tục sửa',
      onOk: onClose,
    })
  }

  const patch = (key: string, change: Partial<EditorItem>) =>
    setItems((list) => list.map((it) => (it.key === key ? { ...it, ...change } : it)))

  function startAdd() {
    const item = emptyItem(knowledgeOptions[0]?.value ?? null)
    setItems((list) => [...list, item])
    setEditing({ key: item.key, backup: null, error: null })
  }

  function finishEdit() {
    if (!editing) return
    const item = items.find((i) => i.key === editing.key)
    if (!item) return setEditing(null)
    const problem = itemError(kind, item, items.filter((i) => i.key !== item.key))
    if (problem) return setEditing({ ...editing, error: problem })
    setEditing(null)
  }

  function cancelEdit() {
    if (!editing) return
    if (editing.backup) setItems((list) => list.map((it) => (it.key === editing.key ? editing.backup! : it)))
    else setItems((list) => list.filter((it) => it.key !== editing.key))
    setEditing(null)
  }

  function addFromCards() {
    const chosen = available.flatMap((k) => k.cards).filter((c) => picked.includes(c.cardId))
    const next = [...items]
    let skipped = 0
    for (const card of chosen) {
      const item = itemFromKnowledgeCard(kind, card)
      if (next.length >= MAX_ITEMS || itemError(kind, item, next)) skipped += 1
      else next.push(item)
    }
    setItems(next)
    setPicked([])
    setTab('current')
    if (skipped > 0) message.warning(`Bỏ qua ${skipped} ${words.unit} (trùng vế phải hoặc quá giới hạn ${MAX_ITEMS}).`)
  }

  async function save() {
    try {
      if (kind === 'FLASHCARD') await saveCards.mutateAsync(toFlashcardPayload(items))
      else await savePairs.mutateAsync(toPairPayload(items))
      setSaved(signature(items))
      message.success(`Đã lưu ${items.length} ${words.unit}.`)
    } catch (error) {
      message.error(getApiErrorMessage(error, `Không lưu được ${words.unit}.`))
    }
  }

  return (
    <Modal
      open
      rootClassName="lp-modal"
      zIndex={1500}
      title={`${kind === 'FLASHCARD' ? 'Thẻ ghi nhớ' : 'Nối câu'}: ${activity.title}`}
      width={900}
      footer={null}
      destroyOnHidden
      onCancel={close}
    >
      <div className="lp-qm">
        <div className="lp-qm-summary">
          <div className="lp-qm-count">
            <b>
              {items.length}/{requested} {words.unit}
            </b>
            {short > 0 ? <Tag color="warning">Thiếu {short}</Tag> : <Tag color="success">Đủ {words.unit}</Tag>}
            {dirty && <Tag color="processing">Chưa lưu</Tag>}
          </div>
          <div className="lp-live-actions lp-live-actions--start">
            <Tooltip
              title={
                editing
                  ? 'Bấm Xong ở mục đang sửa trước.'
                  : items.length < MIN_ITEMS[kind]
                    ? `Cần ít nhất ${MIN_ITEMS[kind]} ${words.unit} để lưu.`
                    : short > 0
                      ? `Giữ ${items.length} ${words.unit} hiện có: nhiệm vụ không còn bị tính là thiếu.`
                      : undefined
              }
            >
              <Button type="primary" loading={busy} disabled={!canSave} onClick={() => void save()}>
                {short > 0 ? `Lưu và giữ ${items.length} ${words.unit}` : `Lưu ${items.length} ${words.unit}`}
              </Button>
            </Tooltip>
          </div>
        </div>

        <Tabs
          activeKey={tab}
          onChange={(key) => setTab(key as 'current' | 'cards')}
          items={[
            {
              key: 'current',
              label: `Đang dùng (${items.length})`,
              children: (
                <div className="lp-qm-bank">
                  {items.length === 0 ? (
                    <Empty description={`Chưa có ${words.unit} nào. Thêm tay hoặc lấy từ Kho thẻ kiến thức.`} />
                  ) : (
                    <ol className="lp-qm-list">
                      {items.map((item, index) => (
                        <li key={item.key} className="lp-qm-item">
                          {editing?.key === item.key ? (
                            <ActivityItemFields
                              kind={kind}
                              item={item}
                              error={editing.error}
                              knowledgeOptions={knowledgeOptions}
                              onChange={(change) => {
                                patch(item.key, change)
                                if (editing.error) setEditing({ ...editing, error: null })
                              }}
                              onDone={finishEdit}
                              onCancel={cancelEdit}
                            />
                          ) : (
                            <>
                              <div className="lp-qm-item-head">
                                <span className="lp-live-tags">
                                  <b>
                                    {words.unit[0].toUpperCase()}
                                    {words.unit.slice(1)} {index + 1}
                                  </b>
                                  {item.knowledgeNodeId && nodeNames.get(item.knowledgeNodeId) && <Tag>{nodeNames.get(item.knowledgeNodeId)}</Tag>}
                                  {item.sourceCardId && <Tag color="blue">Kho thẻ</Tag>}
                                  {item.keyword && <Tag>Ô trống: {item.keyword}</Tag>}
                                </span>
                                <span className="lp-live-activity-tools">
                                  <Button
                                    size="small"
                                    icon={<EditOutlined />}
                                    disabled={busy || Boolean(editing)}
                                    aria-label={`Sửa ${words.unit} ${index + 1}`}
                                    onClick={() => setEditing({ key: item.key, backup: item, error: null })}
                                  >
                                    Sửa
                                  </Button>
                                  <Button
                                    size="small"
                                    danger
                                    icon={<DeleteOutlined />}
                                    disabled={busy || Boolean(editing)}
                                    aria-label={`Bỏ ${words.unit} ${index + 1}`}
                                    onClick={() => setItems((list) => list.filter((it) => it.key !== item.key))}
                                  >
                                    Bỏ
                                  </Button>
                                </span>
                              </div>
                              <LearningPathRichText text={item.left} className="lp-live-strong" />
                              <LearningPathRichText text={item.right} />
                            </>
                          )}
                        </li>
                      ))}
                    </ol>
                  )}
                  <div>
                    <Button icon={<PlusOutlined />} disabled={busy || Boolean(editing) || items.length >= MAX_ITEMS} onClick={startAdd}>
                      {words.add}
                    </Button>
                  </div>
                </div>
              ),
            },
            {
              key: 'cards',
              label: `Thêm từ Kho thẻ (${availableCount})`,
              children: cards.isLoading ? (
                <Skeleton active />
              ) : !lessonNodeId ? (
                <Empty description="Nhiệm vụ này không thuộc bài học nào, nên không có Kho thẻ." />
              ) : cards.isError ? (
                <Alert type="error" showIcon message={getApiErrorMessage(cards.error, 'Không tải được kho thẻ.')} />
              ) : availableCount === 0 ? (
                <Empty description="Kho thẻ chưa có thẻ đã duyệt nào chưa dùng ở đây. Soạn hoặc duyệt thẻ ở Bổ sung nội dung → Kho thẻ kiến thức." />
              ) : (
                <div className="lp-qm-bank">
                  <div className="lp-qm-scroll">
                  {available.map((k) => (
                    <section key={k.knowledgeNodeId} aria-label={k.name}>
                      <b>{k.name}</b>
                      <ul className="lp-qm-list">
                        {k.cards.map((c) => {
                          const on = picked.includes(c.cardId)
                          return (
                            <li key={c.cardId} className={`lp-qm-item is-pickable${on ? ' is-picked' : ''}`}>
                              <Checkbox
                                checked={on}
                                onChange={(e) =>
                                  setPicked((list) => (e.target.checked ? [...list, c.cardId] : list.filter((id) => id !== c.cardId)))
                                }
                              >
                                <span className="lp-live-tags">
                                  <LearningPathRichText text={c.term} className="lp-live-strong" />
                                  {c.isShared && <Tag color="blue">Kho chung</Tag>}
                                </span>
                              </Checkbox>
                              <LearningPathRichText text={kind === 'MATCHING' ? c.matchText || c.definition : c.definition} />
                            </li>
                          )
                        })}
                      </ul>
                    </section>
                  ))}
                  </div>
                  <div className="lp-qm-footer">
                    <span className="lp-live-muted">Đã chọn {picked.length}</span>
                    <Button type="primary" disabled={picked.length === 0} onClick={addFromCards}>
                      Thêm {picked.length || ''} {words.unit} đã chọn
                    </Button>
                  </div>
                </div>
              ),
            },
          ]}
        />
      </div>
    </Modal>
  )
}
