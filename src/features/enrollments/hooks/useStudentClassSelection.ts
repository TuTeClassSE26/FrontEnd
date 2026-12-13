import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { getStudentOverview } from '../api/studentOverview.api'
import type { StudentClassFilter } from '../types/studentClass.types'
import { getStudentClassStatus } from '../utils/studentClassStatus'

export function useStudentClassSelection() {
  const [params, setParams] = useSearchParams()
  const requestedClassId = params.get('classId')?.trim() || null
  const [filter, setFilter] = useState<StudentClassFilter>('Active')
  const [isClassDrawerOpen, setClassDrawerOpen] = useState(false)
  const query = useQuery({
    queryKey: ['student', 'overview', requestedClassId],
    queryFn: () => getStudentOverview(requestedClassId ?? undefined),
    staleTime: 30_000,
    placeholderData: (previous) => previous,
  })
  const classes = useMemo(() => query.data?.classes ?? [], [query.data?.classes])
  const firstId = classes.find((item) => item.classId === query.data?.selectedClassId)?.classId ?? classes[0]?.classId
  const selectedClassId = classes.some((item) => item.classId === requestedClassId) ? requestedClassId : firstId ?? null
  const selectedClass = classes.find((item) => item.classId === selectedClassId) ?? null
  const filteredClasses = filter === 'All' ? classes : classes.filter((item) => getStudentClassStatus(item) === filter)

  useEffect(() => {
    if (!firstId || requestedClassId === selectedClassId) return
    setParams((current) => {
      const next = new URLSearchParams(current)
      next.set('classId', selectedClassId ?? firstId)
      return next
    }, { replace: true })
  }, [firstId, requestedClassId, selectedClassId, setParams])

  const selectClass = (classId: string) => {
    setParams((current) => {
      const next = new URLSearchParams(current)
      next.set('classId', classId)
      return next
    })
    setClassDrawerOpen(false)
  }

  return {
    query,
    classes,
    filteredClasses,
    selectedClass,
    selectedClassId,
    filter,
    isClassDrawerOpen,
    selectClass,
    openClassDrawer: () => setClassDrawerOpen(true),
    closeClassDrawer: () => setClassDrawerOpen(false),
    cycleFilter: () => setFilter((current) => current === 'All' ? 'Active' : current === 'Active' ? 'Completed' : 'All'),
  }
}
