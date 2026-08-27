import { useEffect, useMemo, useState } from 'react'
import { getMockAssignments } from '@/mocks/assignments/assignments.mock-data'
import { getMockStudentAssignmentStates } from '@/mocks/assignments/studentAssignmentState.mock-data'
import { mapStudentAssignments } from '../../services/studentAssignmentMapper'
import { filterAssignments, paginateAssignments, searchAssignments, sortAssignments } from '../../utils/assignmentFilters'
import type { AssignmentViewTab, StudentAssignmentFilter, StudentAssignmentSort } from '../../types/assignment.types'

const PAGE_SIZE = 5

export function useStudentAssignmentList(selectedClassId: string | null, classIndex: number) {
  const [activeTab, setActiveTab] = useState<AssignmentViewTab>('assigned')
  const [activeFilter, setActiveFilter] = useState<StudentAssignmentFilter>('all')
  const [searchText, setSearchText] = useState('')
  const [sortOrder, setSortOrder] = useState<StudentAssignmentSort>('newest')
  const [currentPage, setCurrentPage] = useState(1)

  const allAssignments = useMemo(() => {
    if (!selectedClassId) return []
    return mapStudentAssignments(getMockAssignments(classIndex, selectedClassId), getMockStudentAssignmentStates(classIndex))
  }, [classIndex, selectedClassId])

  const filteredAssignments = useMemo(() => {
    const tabItems = activeTab === 'grades' ? allAssignments.filter((item) => item.status === 'graded') : allAssignments
    return sortAssignments(searchAssignments(filterAssignments(tabItems, activeFilter), searchText), sortOrder)
  }, [activeFilter, activeTab, allAssignments, searchText, sortOrder])

  const totalPages = Math.max(1, Math.ceil(filteredAssignments.length / PAGE_SIZE))
  const visibleAssignments = paginateAssignments(filteredAssignments, Math.min(currentPage, totalPages), PAGE_SIZE)

  useEffect(() => setCurrentPage(1), [selectedClassId, activeTab, activeFilter, searchText, sortOrder])

  return {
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
