import { Segmented } from 'antd'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useProfileDetails } from '@/features/profile'
import { studentAssignmentPath } from '@/shared/constants/routes'
import { StudentLearningPathScreen } from '../components/student/StudentLearningPathScreen'
import { LiveGameEmptyState, LiveGameOverlays } from '../components/student/live/LiveGameOverlays'
import { useLiveStudentLearningPath } from '../hooks/useLiveStudentLearningPath'
import './learning-path-map.css'
import './learning-path-stage.css'
import './student-learning-path.css'
import './student-learning-path-quiz.css'
import './student-learning-path-quiz-banner.css'
import './student-learning-path-quiz-nav.css'
import './student-learning-path-map.css'
import './student-learning-path-switcher.css'

/**
 * /student/learning-path?classId= — the game screens (map, flashcard, matching, quiz) fed by the real API
 * (GET /api/student/learning-paths). Tests (checkpoint, pre-test, final test) open in the exam player.
 */
export default function StudentLearningPathPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const classId = searchParams.get('classId') ?? undefined
  const profile = useProfileDetails()
  // Vietnamese names: the given name is the last word ("Nguyễn Minh Anh" → "Anh").
  const firstName = profile.data?.fullName.trim().split(/\s+/).at(-1)
  const flow = useLiveStudentLearningPath(classId, firstName || 'bạn')
  const { live } = flow

  if (!live.ready) {
    return (
      <div className="slp-page">
        <div className="slp-container">
          <LiveGameEmptyState live={live} />
        </div>
      </div>
    )
  }

  return (
    <>
      {live.paths.length > 1 && (
        <Segmented
          block
          value={live.activePathId ?? undefined}
          options={live.paths.map((p) => ({ value: p.learningPathId, label: p.title }))}
          onChange={(value) => live.selectPath(String(value))}
        />
      )}
      <StudentLearningPathScreen flow={flow} onNavigateAssignments={() => navigate(studentAssignmentPath(classId))} />
      <LiveGameOverlays
        live={live}
        onResultClosed={() => {
          if (['quiz', 'matching', 'bingo', 'fill-blank'].includes(flow.viewMode)) flow.backToStageDetail()
        }}
      />
    </>
  )
}
