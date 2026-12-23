import { Alert, Button, Spin } from 'antd'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { studentAssignmentPath } from '@/shared/constants/routes'
import { useSubmissionResult } from '../../../hooks/student/useSubmissionResult'
import type { StudentAttemptResultResponse } from '../../../types/studentAttemptApi.types'
import { StudentAttemptResultScreen } from './StudentAttemptResultScreen'
import '../../../submissions.css'

const essayPreviewResult: StudentAttemptResultResponse = {
  attemptId: 'preview',
  examId: 'preview-exam',
  examTitle: 'Kiểm tra chương Phương trình',
  subjectName: 'Toán',
  categoryName: 'Đại số',
  status: 'Graded',
  score: 7.5,
  totalScore: 10,
  correctCount: 1,
  wrongCount: 0,
  unansweredCount: 0,
  totalQuestions: 2,
  startedAt: '2026-11-14T03:00:00Z',
  submittedAt: '2026-11-14T03:35:00Z',
  durationSeconds: 2100,
  allStudentsCompleted: true,
  canViewScore: true,
  violationCount: 0,
  questions: [
    {
      questionId: 'preview-mcq',
      orderIndex: 1,
      questionType: 'SINGLE_CHOICE',
      content: 'Nghiệm của phương trình $2x + 4 = 0$ là',
      score: 2,
      earnedScore: 2,
      isCorrect: true,
      selectedOptionId: 'preview-b',
      correctOptionIds: ['preview-b'],
      choices: [
        { optionId: 'preview-a', content: '$x = 2$', orderIndex: 1 },
        { optionId: 'preview-b', content: '$x = -2$', orderIndex: 2 },
        { optionId: 'preview-c', content: '$x = 4$', orderIndex: 3 },
        { optionId: 'preview-d', content: '$x = -4$', orderIndex: 4 },
      ],
    },
    {
      questionId: 'preview-essay',
      orderIndex: 2,
      questionType: 'ESSAY',
      content: 'Giải phương trình $x^2 - 5x + 6 = 0$. Trình bày các bước.',
      choices: [],
      score: 8,
      earnedScore: 5.5,
      answerText: 'Phân tích: $(x - 2)(x - 3) = 0$. Vậy $x = 2$ hoặc $x = 3$.',
      feedback: 'Đặt đúng nhân tử, nhưng thiếu kiểm tra lại bằng cách thế nghiệm vào phương trình.',
      steps: [
        {
          stepNumber: 1,
          stepName: 'Đưa về dạng tích',
          description: 'Phân tích vế trái thành tích hai nhị thức.',
          status: 'passed',
          awardedScore: 3,
          maxScore: 3,
          feedback: 'Phân tích $(x - 2)(x - 3)$ đúng.',
        },
        {
          stepNumber: 2,
          stepName: 'Tìm nghiệm',
          description: 'Giải từng nhân tử bằng 0.',
          status: 'partial',
          awardedScore: 2.5,
          maxScore: 3,
          feedback: 'Có đủ hai nghiệm, nhưng chưa ghi tập nghiệm.',
        },
        {
          stepNumber: 3,
          stepName: 'Kiểm tra lại',
          description: 'Thế từng nghiệm vào phương trình ban đầu.',
          status: 'failed',
          awardedScore: 0,
          maxScore: 2,
          feedback: 'Bỏ qua bước thử lại.',
          evidence: 'Bài làm dừng ngay sau khi nêu $x = 2$ và $x = 3$.',
          consequentialError: true,
        },
      ],
    },
  ],
  teacherFeedback: 'Phần trắc nghiệm đúng. Câu tự luận cần viết đủ bước kiểm tra nghiệm trước khi kết luận.',
}

interface Props {
  attemptId: string
  classId?: string
}

export function StudentAttemptResultContainer({ attemptId, classId = '' }: Props) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const previewEssay = searchParams.get('preview') === 'essay'
  const query = useSubmissionResult(previewEssay ? '' : attemptId)

  if (previewEssay) {
    return (
      <StudentAttemptResultScreen
        result={essayPreviewResult}
        onBack={() => navigate(studentAssignmentPath(classId))}
      />
    )
  }

  if (query.isLoading) {
    return (
      <main className="student-attempt-error">
        <Spin size="large" />
      </main>
    )
  }

  if (query.isError || !query.data) {
    return (
      <main className="student-attempt-error">
        <Alert
          type="error"
          showIcon
          title="Không thể tải kết quả"
          description={getApiErrorMessage(query.error)}
          action={<Button onClick={() => void query.refetch()}>Thử lại</Button>}
        />
      </main>
    )
  }

  return (
    <StudentAttemptResultScreen
      result={query.data}
      onBack={() => navigate(studentAssignmentPath(classId))}
    />
  )
}
