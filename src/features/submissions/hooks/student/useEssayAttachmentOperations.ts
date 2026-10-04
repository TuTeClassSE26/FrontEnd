import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { deleteEssayAnswerFile, ocrEssayAnswerFile, uploadEssayAnswerFile } from '../../api/studentAttempts.api'
import { studentAttemptKeys } from '../submissionQueryKeys'

export function useEssayAttachmentOperations(attemptId: string) {
  const client=useQueryClient()
  const pending=useRef(new Set<Promise<unknown>>())
  const invalidate=() => { void client.invalidateQueries({ queryKey: studentAttemptKeys.detail(attemptId) }) }
  const upload=useMutation({ mutationFn: ({ questionId, file }: { questionId: string; file: File }) => uploadEssayAnswerFile(attemptId, questionId, file), onSuccess: invalidate })
  const remove=useMutation({ mutationFn: ({ questionId, attachmentId }: { questionId: string; attachmentId: string }) => deleteEssayAnswerFile(attemptId, questionId, attachmentId), onSuccess: invalidate })
  const recognize=useMutation({ mutationFn: ({ questionId, attachmentId }: { questionId: string; attachmentId: string }) => ocrEssayAnswerFile(attemptId, questionId, attachmentId) })
  const track=async <T,>(promise: Promise<T>): Promise<T> => {
    pending.current.add(promise)
    try { return await promise } finally { pending.current.delete(promise) }
  }
  return {
    upload: (questionId: string, file: File) => track(upload.mutateAsync({ questionId, file })),
    remove: (questionId: string, attachmentId: string) => track(remove.mutateAsync({ questionId, attachmentId })),
    recognize: (questionId: string, attachmentId: string) => track(recognize.mutateAsync({ questionId, attachmentId })),
    waitForPending: async () => { while(pending.current.size) await Promise.all(Array.from(pending.current)) },
  }
}
