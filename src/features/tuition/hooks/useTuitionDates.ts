import { useEffect, useState } from 'react'
import { message } from 'antd'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { tuitionApi } from '../api/tuition.api'
import type { TuitionDateStudent, TuitionDatesPreview } from '../types/tuition.types'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'

/** Wait this long after the last change before recalculating the preview. */
const PREVIEW_DELAY_MS = 500

export function useTuitionDates(classId: string, student: TuitionDateStudent | null, onClose: () => void) {
  const cache = useQueryClient()
  const [startDate, setStart] = useState('')
  const [endDate, setEnd] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [preview, setPreview] = useState<TuitionDatesPreview | null>(null)
  const [error, setError] = useState('')
  const studentId = student?.studentId
  const requestedInvoiceId = student?.invoiceId ?? null
  const dates = useQuery({
    queryKey: ['tuition-dates', classId, studentId, requestedInvoiceId],
    enabled: Boolean(classId && studentId),
    queryFn: () => tuitionApi.dates(classId, studentId!, requestedInvoiceId),
  })
  const initialStart = dates.data?.cycleStartDate ?? dates.data?.startDate ?? ''
  const initialEnd = dates.data?.endDate ?? dates.data?.cycleEndDate ?? null
  const targetInvoiceId = requestedInvoiceId ?? dates.data?.invoiceId ?? null
  useEffect(() => {
    setPreview(null)
    setReason('')
    setError('')
    setStart(initialStart)
    setEnd(initialEnd)
  }, [classId, studentId, requestedInvoiceId, initialStart, initialEnd])
  const previewMutation = useMutation({
    mutationFn: (input: { startDate: string; endDate: string | null; reason: string; invoiceId?: string | null }) => tuitionApi.previewDates(classId, studentId!, input),
  })
  const saveMutation = useMutation({
    mutationFn: (input: { startDate: string; endDate: string | null; reason: string; expectedFingerprint: string; invoiceId?: string | null }) => tuitionApi.saveDates(classId, studentId!, input),
    onSuccess: async () => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['tuition', classId] }),
        cache.invalidateQueries({ queryKey: ['tuition-dates', classId, studentId] }),
      ])
    },
  })
  const { mutateAsync: requestPreview } = previewMutation
  const editable = dates.data?.editable ?? false
  /** The teacher changed either the start date or the last study date compared with what is stored. */
  const changed = startDate !== initialStart || endDate !== initialEnd
  const canPreview = Boolean(studentId && startDate && reason.trim() && editable && changed)

  // The result is recalculated as the teacher picks the date and types the reason, so no separate "preview" step.
  useEffect(() => {
    if (!canPreview) return undefined
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const result = await requestPreview({ startDate, endDate, reason, invoiceId: targetInvoiceId })
        if (cancelled) return
        setPreview(result)
        setError('')
      } catch (err) {
        if (cancelled) return
        setPreview(null)
        setError(getApiErrorMessage(err, 'Không cập nhật được ngày tính học phí.'))
      }
    }, PREVIEW_DELAY_MS)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [canPreview, startDate, endDate, reason, targetInvoiceId, requestPreview])

  const isLoading = Boolean(studentId) && dates.isPending
  const busy = isLoading || previewMutation.isPending || saveMutation.isPending
  async function submit(save: boolean) {
    if (!studentId || busy || (save && !preview)) return
    setError('')
    try {
      const input = { startDate, endDate, reason, invoiceId: targetInvoiceId }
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
    isLoading, isPreviewing: previewMutation.isPending, isSaving: saveMutation.isPending,
    cycleStartDate: dates.data?.cycleStartDate ?? null, cycleEndDate: dates.data?.cycleEndDate ?? null,
    minStartDate: dates.data?.minStartDate ?? null, minEndDate: dates.data?.minEndDate ?? null,
    cycleNumber: dates.data?.cycleNumber ?? null, editable, lockedReason: dates.data?.lockedReason ?? null,
    changed, canSave: Boolean(preview && reason.trim() && editable && changed),
    error: error || (dates.isError ? getApiErrorMessage(dates.error, 'Không tải được ngày tham gia.') : ''), submit }
}
