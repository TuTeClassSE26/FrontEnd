import { useRef } from 'react'
import { Alert, Button } from 'antd'
import type { StudentLearningPathFlow } from '../../../hooks/useStudentLearningPath'
import { findActivity } from '../../../utils/liveStudentGame'
import { matchingFromActivity, matchingPayload } from '../../../utils/matchingGame'
import { MatchingBoard } from '../../shared/MatchingBoard'

/** Live "Nối câu" for the open task (MATCHING, or a practice QUIZ played as matching). */
export function LiveMatchingGame({ flow }: { flow: StudentLearningPathFlow }) {
  const live = flow.live!
  const found = findActivity(live.detail, flow.currentTask.id)
  const data = found ? matchingFromActivity(found.activity) : null
  const sent = useRef(false)

  if (!found || !data)
    return (
      <div className="lpx-screen">
        <div className="lpx lpx--empty">
          <Alert type="info" showIcon message="Nhiệm vụ này không chơi được bằng Nối câu." />
          <Button onClick={flow.backToStageDetail}>Quay lại</Button>
        </div>
      </div>
    )

  const { activity, stage } = found
  return (
    <div className="lpx-screen">
      <MatchingBoard
        title={activity.title}
        context={stage.title}
        instructions={activity.kind === 'MATCHING' ? activity.instructions : 'Nối mỗi câu hỏi với đáp án đúng.'}
        left={data.left}
        right={data.right}
        submitting={live.submitting}
        check={(leftId, rightId) => live.checkPair(activity.activityId, leftId, rightId)}
        onFinish={(firstTry) => {
          if (sent.current || activity.status !== 'AVAILABLE') return
          sent.current = true
          void live.submit(activity.activityId, matchingPayload(activity, firstTry))
        }}
        onExit={flow.backToStageDetail}
      />
    </div>
  )
}
