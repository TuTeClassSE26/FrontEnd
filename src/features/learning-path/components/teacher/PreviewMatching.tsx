import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { StudentLearningPathFlow } from '../../hooks/useStudentLearningPath'
import type { LearningActivity } from '../../types/learningPathApi.types'
import { toMatchingExercise } from '../../utils/liveStudentGame'
import { matchingFromActivity } from '../../utils/matchingGame'
import { StudentFormulaMatchingView } from '../student/StudentFormulaMatchingView'
import '../../pages/student-learning-path.css'
import '../../pages/student-learning-path-switcher.css'

/**
 * The student's own matching screen with the teacher's pairs, laid out for this window and shrunk to fit the popup.
 * Nothing is recorded: "Kiểm tra kết quả" compares with the key the teacher already has.
 */
export function PreviewMatching({ activity, onClose }: { activity: LearningActivity; onClose: () => void }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [view, setView] = useState({ width: window.innerWidth, height: window.innerHeight, scale: 0.6 })
  const exercise = useMemo(() => toMatchingExercise(activity, ''), [activity])

  useLayoutEffect(() => {
    const fit = () => {
      const { innerWidth: width, innerHeight: height } = window
      const room = hostRef.current?.clientWidth || width
      // 220px: the popup's own margin, tabs and padding.
      setView({ width, height, scale: Math.min(1, room / width, Math.max(0.3, (height - 220) / height)) })
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  // Only what the matching screen reads from the student flow.
  const flow = {
    state: { matchingExercise: exercise, streakDays: 0, xp: 0, completedStagesCount: 0, totalStagesCount: 0 },
    selectedStage: { weekLabel: 'Xem trước' },
    currentTask: { id: activity.activityId, title: activity.title },
    backToStageDetail: onClose,
    awardCorrectAnswers: () => {},
    live: {
      gamesFor: () => ['matching'],
      checkMatches: async () => matchingFromActivity(activity)?.key ?? {},
      submitMatches: async () => null,
    },
  } as unknown as StudentLearningPathFlow

  return (
    <div ref={hostRef} className="lp-pv-screen" style={{ height: view.height * view.scale }}>
      <div
        className="lp-pv-screen-inner"
        style={{ width: view.width, height: view.height, transform: `translateX(-50%) scale(${view.scale})` }}
      >
        <StudentFormulaMatchingView flow={flow} preview />
      </div>
    </div>
  )
}
