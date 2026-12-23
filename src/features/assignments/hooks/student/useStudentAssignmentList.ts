import { studentAssignmentKeys } from '../studentAssignmentQueryKeys'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getStudentExams } from '../../api/studentAssignments.api'
import { mapStudentExamList } from '../../services/studentAssignmentMapper'
import { filterAssignments, paginateAssignments, searchAssignments, sortAssignments } from '../../utils/assignmentFilters'
import type { AssignmentViewTab, StudentAssignmentFilter, StudentAssignmentSort } from '../../types/assignment.types'

const PAGE_SIZE = 5

export function useStudentAssignmentList(selectedClassId: string | null, focusAssignmentId?: string | null) {
  const [activeTab, setActiveTab] = useState<AssignmentViewTab>('assigned')
  const [activeFilter, setActiveFilter] = useState<StudentAssignmentFilter>('all')
  const [searchText, setSearchText] = useState('')
  const [sortOrder, setSortOrder] = useState<StudentAssignmentSort>('newest')
  const [currentPage, setCurrentPage] = useState(1)

  const query = useQuery({
    queryKey: studentAssignmentKeys.list(selectedClassId),
    meta: { refreshOnAttemptSubmit: true },
    queryFn: () => getStudentExams(selectedClassId ?? undefined),
    enabled: Boolean(selectedClassId),
  })
  const allAssignments = useMemo(() => mapStudentExamList(query.data ?? []), [query.data])

  const filteredAssignments = useMemo(() => {
    const tabItems = activeTab === 'grades' ? allAssignments.filter((item) => item.status === 'graded') : allAssignments
    return sortAssignments(searchAssignments(filterAssignments(tabItems, activeFilter), searchText), sortOrder)
  }, [activeFilter, activeTab, allAssignments, searchText, sortOrder])

  const totalPages = Math.max(1, Math.ceil(filteredAssignments.length / PAGE_SIZE))
  const visibleAssignments = paginateAssignments(filteredAssignments, Math.min(currentPage, totalPages), PAGE_SIZE)

  useEffect(() => setCurrentPage(1), [selectedClassId, activeTab, activeFilter, searchText, sortOrder])

  const focusedRef = useRef<string | null>(null)
  useEffect(() => {
    if (!focusAssignmentId || focusedRef.current === focusAssignmentId) return
    const index = filteredAssignments.findIndex((item) => item.assignmentId === focusAssignmentId)
    if (index < 0) return
    focusedRef.current = focusAssignmentId
    setCurrentPage(Math.floor(index / PAGE_SIZE) + 1)
  }, [filteredAssignments, focusAssignmentId])

  return {
    query,
    allAssignments,
    visibleAssignments,
    totalAssignments: allAssignments.length,
    filteredCount: filteredAssignments.length,
    totalPages,
    currentPage: Math.min(currentPage, totalPages),
    pageSize: PAGE_SIZE,
    activeTab,
    activeFilter,
    searchText,
    sortOrder,
    setActiveTab,
    setActiveFilter,
    setSearchText,
    setSortOrder,
    setCurrentPage,
  }
}
