import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { useEffect, useState } from 'react'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { teacherGradingApi } from '../api/teacherGrading.api'
import { teacherGradingQueryKeys } from './teacherGradingQueryKeys'

export function attachmentFileErrorMessage(error: unknown) {
  if (axios.isAxiosError(error) && error.response?.status === 404) {
    return 'Không tìm thấy tệp trên storage.'
  }
  return getApiErrorMessage(error, 'Không tải được tệp bài làm.')
}

export function useTeacherAttachmentFile(options: {
  enabled: boolean
  assignmentId?: string
  attemptId?: string
  questionId?: string
  attachmentId?: string
}) {
  const assignmentId = options.assignmentId ?? ''
  const attemptId = options.attemptId ?? ''
  const questionId = options.questionId ?? ''
  const attachmentId = options.attachmentId ?? ''
  const query = useQuery({
    queryKey: teacherGradingQueryKeys.attachmentFile(assignmentId, attemptId, questionId, attachmentId),
    queryFn: () => teacherGradingApi.getAttachmentFile(assignmentId, attemptId, questionId, attachmentId),
    enabled: options.enabled && Boolean(assignmentId && attemptId && questionId && attachmentId),
    staleTime: Infinity,
    retry: 1,
  })
  const [bytes, setBytes] = useState<Uint8Array | null>(null)
  const [objectUrl, setObjectUrl] = useState('')

  useEffect(() => {
    if (!query.data) {
      setBytes(null)
      setObjectUrl('')
      return
    }

    let cancelled = false
    let url = ''
    void (async () => {
      try {
        const buffer = typeof query.data.arrayBuffer === 'function'
          ? await query.data.arrayBuffer()
          : new ArrayBuffer(0)
        if (cancelled) return
        setBytes(new Uint8Array(buffer))
        if (query.data instanceof Blob && typeof URL.createObjectURL === 'function') {
          url = URL.createObjectURL(query.data)
          setObjectUrl(url)
        }
      } catch {
        if (!cancelled) setBytes(new Uint8Array())
      }
    })()
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [query.data])

  return {
    bytes,
    objectUrl,
    isLoading: query.isLoading || (query.isSuccess && !bytes && !objectUrl),
    isError: query.isError,
    errorMessage: query.error ? attachmentFileErrorMessage(query.error) : undefined,
    refetch: query.refetch,
  }
}
