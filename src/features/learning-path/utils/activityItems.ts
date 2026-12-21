import type {
  FlashcardPayload,
  KnowledgeCard,
  LearningActivity,
  MatchingPairPayload,
} from '../types/learningPathApi.types'
import type { EditorItem, ItemKind } from '../types/activityItems.types'

export const MIN_ITEMS: Record<ItemKind, number> = { FLASHCARD: 1, MATCHING: 2 }
export const MAX_ITEMS = 30
export const LIMITS = { left: 300, right: 600, note: 600, hint: 300, keyword: 100 }

export const WORDS: Record<ItemKind, { unit: string; left: string; right: string; add: string }> = {
  FLASHCARD: { unit: 'thẻ', left: 'Mặt trước', right: 'Mặt sau', add: 'Thêm thẻ' },
  MATCHING: { unit: 'cặp', left: 'Vế trái (thuật ngữ)', right: 'Vế phải (đáp án ngắn)', add: 'Thêm cặp' },
}

let counter = 0
const nextKey = () => `item-${(counter += 1)}`

export const emptyItem = (knowledgeNodeId: string | null = null): EditorItem => ({
  key: nextKey(),
  knowledgeNodeId,
  left: '',
  right: '',
  example: '',
  commonMistake: '',
  hint: '',
  keyword: '',
  sourceCardId: null,
})

/** Pure, exported for tests: the items the activity has now, in the shape the editor works with. */
export function itemsFromActivity(activity: LearningActivity): EditorItem[] {
  if (activity.kind === 'MATCHING')
    return (activity.content.pairs ?? []).map((p) => ({
      ...emptyItem(p.knowledgeNodeId ?? null),
      left: p.left,
      right: p.right,
      sourceCardId: p.sourceCardId ?? null,
    }))
  return (activity.content.cards ?? []).map((c) => ({
    ...emptyItem(c.knowledgeNodeId),
    left: c.front,
    right: c.back,
    example: c.example ?? '',
    commonMistake: c.commonMistake ?? '',
    hint: c.hint ?? '',
    keyword: c.keyword ?? '',
    sourceCardId: c.sourceCardId ?? null,
  }))
}

/** Pure, exported for tests: an approved knowledge card as a flashcard (term/definition) or a pair (term/short text). */
export function itemFromKnowledgeCard(kind: ItemKind, card: KnowledgeCard): EditorItem {
  const base = { ...emptyItem(card.knowledgeNodeId), left: card.term.trim(), sourceCardId: card.cardId }
  if (kind === 'MATCHING') return { ...base, right: (card.matchText?.trim() || card.definition).trim() }
  return {
    ...base,
    right: card.definition.trim(),
    example: card.example ?? '',
    commonMistake: card.commonMistake ?? '',
    hint: card.hint ?? '',
    keyword: card.blankKeyword ?? '',
  }
}

const orNull = (text: string) => (text.trim() ? text.trim() : null)

export const toFlashcardPayload = (items: EditorItem[]): FlashcardPayload[] =>
  items.map((i) => ({
    knowledgeNodeId: i.knowledgeNodeId,
    front: i.left.trim(),
    back: i.right.trim(),
    example: orNull(i.example),
    commonMistake: orNull(i.commonMistake),
    hint: orNull(i.hint),
    keyword: orNull(i.keyword),
    sourceCardId: i.sourceCardId,
  }))

export const toPairPayload = (items: EditorItem[]): MatchingPairPayload[] =>
  items.map((i) => ({
    knowledgeNodeId: i.knowledgeNodeId,
    left: i.left.trim(),
    right: i.right.trim(),
    sourceCardId: i.sourceCardId,
  }))

/**
 * Pure, exported for tests: client-side checks that mirror the API (SetFlashcardsAsync / SetMatchingAsync).
 * `others` are the rest of the list. Returns the first problem, or null.
 */
export function itemError(kind: ItemKind, item: EditorItem, others: EditorItem[]): string | null {
  const left = item.left.trim()
  const right = item.right.trim()
  if (!left) return kind === 'MATCHING' ? 'Nhập vế trái.' : 'Nhập mặt trước.'
  if (!right) return kind === 'MATCHING' ? 'Nhập vế phải.' : 'Nhập mặt sau.'
  if (kind === 'MATCHING') {
    const same = others.some((o) => o.right.trim().toLowerCase() === right.toLowerCase())
    return same ? 'Vế phải trùng với cặp khác, học sinh sẽ không phân biệt được.' : null
  }
  const keyword = item.keyword.trim()
  if (keyword && (!right.toLowerCase().includes(keyword.toLowerCase()) || keyword.length >= right.length))
    return 'Từ khoá để điền phải nằm trong mặt sau và ngắn hơn mặt sau.'
  return null
}

export const signature = (items: EditorItem[]) => JSON.stringify(items.map(({ key: _key, ...rest }) => rest))
