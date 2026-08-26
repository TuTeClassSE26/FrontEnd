import type { StudentAssignmentFilter, StudentAssignmentListItem, StudentAssignmentSort } from '../types/assignment.types'

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

export function filterAssignments(items: readonly StudentAssignmentListItem[], filter: StudentAssignmentFilter) {
  if (filter === 'all') return [...items]
  if (filter === 'by_session') return items.filter((item) => item.type === 'session')
  if (filter === 'submitted') return items.filter((item) => item.status === 'submitted' || item.status === 'graded')
  if (filter === 'not_started') return items.filter((item) => item.status === 'not_started')
  return items.filter((item) => item.type === filter)
}

export function searchAssignments(items: readonly StudentAssignmentListItem[], searchText: string) {
  const query = normalize(searchText)
  if (!query) return [...items]
  return items.filter((item) => normalize(`${item.title} ${item.topic}`).includes(query))
}

export function sortAssignments(items: readonly StudentAssignmentListItem[], sort: StudentAssignmentSort) {
  return [...items].sort((a, b) => {
    if (sort === 'title') return a.title.localeCompare(b.title, 'vi')
    if (sort === 'deadline_asc') return Date.parse(a.deadline) - Date.parse(b.deadline)
    if (sort === 'deadline_desc') return Date.parse(b.deadline) - Date.parse(a.deadline)
    return Date.parse(b.createdAt) - Date.parse(a.createdAt)
  })
}

export function paginateAssignments(items: readonly StudentAssignmentListItem[], page: number, pageSize: number) {
  return items.slice((page - 1) * pageSize, page * pageSize)
}
