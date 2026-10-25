import { useEffect, useState } from 'react'
import { message } from 'antd'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { tuitionApi } from '../api/tuition.api'
import type { TuitionDateStudent, TuitionDatesPreview } from '../types/tuition.types'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'

export function useTuitionDates(classId: string, student: TuitionDateStudent | null, onClose: () => void) {
  const cache = useQueryClient()
  const [startDate, setStart] = useState('')
  const [endDate, setEnd] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [preview, setPreview] = useState<TuitionDatesPreview | null>(null)
  const [error, setError] = useState('')
  const studentId = student?.studentId
  const dates = useQuery({
    queryKey: ['tuition-dates', classId, studentId],
    enabled: Boolean(classId && studentId),
    queryFn: () => tuitionApi.dates(classId, studentId!),
  })
  useEffect(() => {
    setPreview(null)
    setReason('')
    setError('')
    setStart(dates.data?.startDate ?? '')
    setEnd(dates.data?.endDate ?? null)
  }, [classId, studentId, dates.data])
  const previewMutation = useMutation({
    mutationFn: (input: { startDate: string; endDate: string | null; reason: string }) => tuitionApi.previewDates(classId, studentId!, input),
  })
  const saveMutation = useMutation({
    mutationFn: (input: { startDate: string; endDate: string | null; reason: string; expectedFingerprint: string }) => tuitionApi.saveDates(classId, studentId!, input),
    onSuccess: async () => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['tuition', classId] }),
        cache.invalidateQueries({ queryKey: ['tuition-dates', classId, studentId] }),
      ])
    },
  })
  const busy = (Boolean(studentId) && dates.isPending) || previewMutation.isPending || saveMutation.isPending
  async function submit(save: boolean) {
    if (!studentId || busy || (save && !preview)) return
    setError('')
    try {
      const input = { startDate, endDate, reason }
      if (save && preview) {
        await saveMutation.mutateAsync({ ...input, expectedFingerprint: preview.fingerprint })
        message.success('Đã cập nhật ngày tính học phí.')
        onClose()
      } else setPreview(await previewMutation.mutateAsync(input))
    } catch (err) {
      setPreview(null)
      setError(getApiErrorMessage(err, 'Không cập nhật được ngày tính học phí.'))
    }
  }
  return { startDate, setStart, endDate, setEnd, reason, setReason, busy, preview, setPreview,
    error: error || (dates.isError ? getApiErrorMessage(dates.error, 'Không tải được ngày tham gia.') : ''), submit }
}
