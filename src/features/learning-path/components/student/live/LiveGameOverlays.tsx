import { useState } from 'react'
import { Alert, Modal } from 'antd'
import type { LiveGameBridge } from '../../../hooks/useLiveStudentLearningPath'
import type { QuizAnswers } from '../../../utils/learningPathPresentation'
import { findActivity } from '../../../utils/liveStudentGame'
import { ExamPlayer, ExamResult } from '../../shared/ExamPlayer'
import { StudentActivityPlayer, StudentActivityResult } from './StudentActivityPlayers'

/** Above the full-screen game stages (z-index up to 3000), so the exam and the result are never hidden. */
const GAME_OVERLAY_Z = 3100

const QUESTION_KINDS = ['QUIZ', 'CHECKPOINT', 'PRE_TEST', 'FINAL_TEST']

/**
 * Tests (pre-test, checkpoints, final test, quizzes without a game) open in a full-page player and their result in a
 * full-page review; results of the games stay in a modal on top of the game screen.
 */
export function LiveGameOverlays({ live, onResultClosed }: { live: LiveGameBridge; onResultClosed: () => void }) {
  const [answers, setAnswers] = useState<{ activityId: string; answers: QuizAnswers } | null>(null)
  const exam = live.exam
  const examIsQuiz = exam ? QUESTION_KINDS.includes(exam.kind) : false
  const result = live.result
  const resultIsExam = Boolean(result && answers && answers.activityId === result.activity.activityId)
  const stageTitle = exam ? findActivity(live.detail, exam.activityId)?.stage.title : undefined

  function closeResult() {
    live.closeResult()
    setAnswers(null)
    onResultClosed()
  }

  return (
    <>
      {exam && examIsQuiz && (
        <div className="lpx-screen" style={{ zIndex: GAME_OVERLAY_Z }}>
          <ExamPlayer
            key={`${exam.activityId}:${exam.attemptCount}`}
            activity={exam}
            context={stageTitle}
            submitting={live.submitting}
            onExit={live.closeExam}
            onSubmit={(payload, picked) => {
              setAnswers({ activityId: exam.activityId, answers: picked })
              void live.submit(exam.activityId, payload)
            }}
          />
        </div>
      )}

      <Modal
        open={Boolean(exam) && !examIsQuiz}
        title={exam?.title}
        footer={null}
        width={760}
        zIndex={GAME_OVERLAY_Z}
        destroyOnHidden
        onCancel={live.closeExam}
      >
        {exam && !examIsQuiz && (
          <StudentActivityPlayer activity={exam} submitting={live.submitting} onSubmit={(payload) => void live.submit(exam.activityId, payload)} />
        )}
      </Modal>

      {result && resultIsExam && (
        <div className="lpx-screen" style={{ zIndex: GAME_OVERLAY_Z }}>
          <ExamResult
            activity={result.activity}
            result={result.result}
            answers={answers?.answers ?? null}
            onRetry={() => {
              setAnswers(null)
              live.retry()
            }}
            onClose={closeResult}
          />
        </div>
      )}

      <Modal
        open={Boolean(result) && !resultIsExam}
        title={result?.activity.title}
        footer={null}
        width={760}
        zIndex={GAME_OVERLAY_Z}
        destroyOnHidden
        onCancel={closeResult}
      >
        {result && !resultIsExam && (
          <StudentActivityResult activity={result.activity} result={result.result} onRetry={live.retry} onClose={closeResult} />
        )}
      </Modal>
    </>
  )
}

/** Shown instead of the map while there is no real path to play. */
export function LiveGameEmptyState({ live }: { live: LiveGameBridge }) {
  if (live.loading) return <Alert type="info" showIcon message="Đang tải lộ trình của em…" />
  if (live.error)
    return (
      <Alert
        type="error"
        showIcon
        message="Không tải được lộ trình"
        description={live.error instanceof Error ? live.error.message : 'Em thử tải lại trang nhé.'}
      />
    )
  return <Alert type="info" showIcon message="Thầy/cô chưa giao lộ trình nào cho em ở lớp này." />
}
