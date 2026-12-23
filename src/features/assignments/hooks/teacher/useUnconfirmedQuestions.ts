import { useQueries } from '@tanstack/react-query'
import { stemVisualApi } from '../../api/stemVisual.api'

interface QuestionRef { questionId: string }

const UUID = /^[0-9a-f-]{36}$/i

/**
 * Câu đã sửa (needs_review) mà giáo viên chưa xác nhận lại sẽ bị backend chặn khi xuất bản
 * (QUESTION_REVERIFICATION_REQUIRED). Trả về số thứ tự các câu đó để cảnh báo trước.
 */
export function useUnconfirmedQuestions(jobId: string, questions: QuestionRef[], enabled: boolean) {
  const results = useQueries({
    queries: questions.map((question) => ({
      queryKey: ['assignments', 'exam-imports', jobId, 'questions', question.questionId, 'visuals', 'publish-check'] as const,
      queryFn: () => stemVisualApi.review(jobId, question.questionId),
      enabled: enabled && UUID.test(jobId) && UUID.test(question.questionId),
      retry: false,
      staleTime: 0,
      refetchOnMount: 'always' as const,
    })),
  })
  const numbers = questions
    .map((_, index) => index)
    .filter((index) => results[index]?.data?.visual.canConfirmQuestion)
    .map((index) => index + 1)
  return { unconfirmedQuestionNumbers: numbers, isChecking: results.some((result) => result.isFetching) }
}
