import { useQueries } from '@tanstack/react-query'
import { useCallback } from 'react'
import { teacherReferenceApi } from '../api/teacherReference.api'
import { getRubricReferencePreview } from '../services/rubricTeacherReference'
import { teacherGradingQueryKeys } from './teacherGradingQueryKeys'

/** Only server-managed markers are resolved. Local previews stay in the browser. */
export function useTeacherReferencePreviews(content: string) {
  const sources = [
    ...new Set(
      content.match(/teacher-reference-[0-9a-f-]{36}\.[a-z0-9]+/gi) ?? [],
    ),
  ].sort()
  const queries = useQueries({
    queries: sources.map((source) => {
      const id = /^teacher-reference-([0-9a-f-]{36})\./i
        .exec(source)![1]
        .toLowerCase()
      return {
        queryKey: teacherGradingQueryKeys.referencePreview(id),
        queryFn: () => teacherReferenceApi.preview(id),
        enabled: !getRubricReferencePreview(source),
        staleTime: 14 * 60_000,
        refetchInterval: 14 * 60_000,
        retry: false,
      }
    }),
  })
  const previews = new Map(
    sources.map((source, index) => [source, queries[index].data]),
  )
  return useCallback(
    (source: string) => {
      const local = getRubricReferencePreview(source)
      if (local) return local
      const preview = previews.get(source)
      return preview && Date.parse(preview.expiresAt) > Date.now()
        ? preview.url
        : undefined
    },
    [previews],
  )
}
