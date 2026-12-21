/** Kinds of learning activity whose items (cards / pairs) are edited as a list. */
export type ItemKind = 'FLASHCARD' | 'MATCHING'

/** One flashcard (front/back) or one matching pair (left/right) while the teacher is editing the list. */
export interface EditorItem {
  key: string
  knowledgeNodeId: string | null
  left: string
  right: string
  example: string
  commonMistake: string
  hint: string
  keyword: string
  sourceCardId: string | null
}
