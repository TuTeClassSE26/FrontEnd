import type { Key } from 'react'

/** Pure helpers for picking curriculum knowledge in the "Tạo đề bằng AI" form. */

export function requirementText(lessonName: string, item: { name: string; requirement: string | null }) {
  const requirement = item.requirement?.trim()
  if (requirement) return requirement
  const name = item.name.trim()
  if (!name || name === lessonName.trim()) return null
  return name
}

export function joinedRequirement(lines: Array<string | null>) {
  const text = lines.map((line) => line?.trim() ?? '').filter(Boolean)
  return text.length > 0 ? text.join('\n') : null
}

export function selectionSignature(lessons: Array<{ lessonId: string; knowledgeNodeIds: string[] }>) {
  return lessons.map((lesson) => `${lesson.lessonId}:${lesson.knowledgeNodeIds.join(',')}`).join('|')
}

export function checkedKeysOf(keys: Key[] | { checked: Key[]; halfChecked: Key[] }) {
  const list = Array.isArray(keys) ? keys : keys.checked
  return list.map(String)
}

export interface CurriculumTreeNode {
  key: string
  title: string
  children?: CurriculumTreeNode[]
}

export function filterCurriculumTree(nodes: CurriculumTreeNode[], query: string) {
  const normalized = query.trim().toLocaleLowerCase('vi')
  if (!normalized) return { nodes, expandedKeys: [] as string[] }
  const expandedKeys: string[] = []
  const visit = (items: CurriculumTreeNode[]): CurriculumTreeNode[] => {
    const next: CurriculumTreeNode[] = []
    for (const node of items) {
      const children = node.children ? visit(node.children) : []
      const selfMatch = node.title.toLocaleLowerCase('vi').includes(normalized)
      if (!selfMatch && children.length === 0) continue
      if (!selfMatch && children.length > 0) expandedKeys.push(node.key)
      next.push(selfMatch ? node : { ...node, children })
    }
    return next
  }
  return { nodes: visit(nodes), expandedKeys }
}
