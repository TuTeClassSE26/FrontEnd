import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { StudentLearningPathFlow } from '../../hooks/useStudentLearningPath'
import type { LearningActivity } from '../../types/learningPathApi.types'
import { toMatchingExercise } from '../../utils/liveStudentGame'
import { matchingFromActivity } from '../../utils/matchingGame'
import { StudentFormulaMatchingView } from '../student/StudentFormulaMatchingView'
import '../../pages/student-learning-path.css'
import '../../pages/student-learning-path-switcher.css'

/** The size the screen is laid out at, whatever the teacher's monitor: a wide one would push the board aside and shrink it all. */
const DESIGN = { width: 1280, height: 800 }

/**
 * The student's own matching screen with the teacher's pairs, laid out at a laptop size and scaled to fit the popup.
 * Nothing is recorded: "Kiểm tra kết quả" compares with the key the teacher already has.
 */
export function PreviewMatching({ activity, onClose }: { activity: LearningActivity; onClose: () => void }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.6)
  const exercise = useMemo(() => toMatchingExercise(activity, ''), [activity])

  useLayoutEffect(() => {
    const fit = () => {
      const room = hostRef.current?.clientWidth || DESIGN.width
      // 220px: the popup's own margin, tabs and padding.
      setScale(Math.min(room / DESIGN.width, Math.max(0.3, (window.innerHeight - 220) / DESIGN.height)))
    }
    fit()
    window.addEventListener('resize', fit)
    // The popup has no width yet while it opens: fit again once it does.
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit)
    if (hostRef.current) observer?.observe(hostRef.current)
    return () => {
      window.removeEventListener('resize', fit)
      observer?.disconnect()
    }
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
    <div ref={hostRef} className="lp-pv-screen" style={{ height: DESIGN.height * scale }}>
      <div
        className="lp-pv-screen-inner"
        style={{ ...DESIGN, transform: `translateX(-50%) scale(${scale})` }}
      >
        <StudentFormulaMatchingView flow={flow} preview />
      </div>
    </div>
  )
}
