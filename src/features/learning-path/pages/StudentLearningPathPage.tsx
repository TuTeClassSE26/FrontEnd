import { ArrowLeftOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useProfileDetails } from '@/features/profile'
import { studentAssignmentPath } from '@/shared/constants/routes'
import { useStudentFocusMode } from '@/shared/layouts/StudentLayout/StudentFocusModeContext'
import { StudentLearningPathScreen } from '../components/student/StudentLearningPathScreen'
import { LiveGameEmptyState, LiveGameOverlays } from '../components/student/live/LiveGameOverlays'
import { StudentPathList } from '../components/student/live/StudentPathList'
import { useLiveStudentLearningPath } from '../hooks/useLiveStudentLearningPath'
import type { StudentLearningPathViewMode } from '../hooks/useStudentLearningPath'
import './learning-path-map.css'
import './learning-path-stage.css'
import './student-learning-path.css'
import './student-learning-path-quiz.css'
import './student-learning-path-quiz-banner.css'
import './student-learning-path-quiz-nav.css'
import './student-learning-path-map.css'
import './student-learning-path-switcher.css'

/** Screens where the student is doing a task (the map and stage detail keep the header). */
const PLAYING_MODES = new Set<StudentLearningPathViewMode>(['flashcard', 'matching', 'fill-blank', 'quiz', 'bingo'])

/**
 * /student/learning-path?classId=&pathId= — with several paths the page first lists them as cards; `pathId` opens
 * the game screens (map, flashcard, matching, quiz) of one path, fed by the real API. Tests open in the exam player.
 */
export default function StudentLearningPathPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const classId = searchParams.get('classId') ?? undefined
  const pathParam = searchParams.get('pathId')
  const profile = useProfileDetails()
  // Vietnamese names: the given name is the last word ("Nguyễn Minh Anh" → "Anh").
  const firstName = profile.data?.fullName.trim().split(/\s+/).at(-1)
  const flow = useLiveStudentLearningPath(classId, firstName || 'bạn', pathParam ?? undefined)
  const { live } = flow
  // A game or a test is open full screen: hide the workspace header so the student cannot navigate away mid-task.
  useStudentFocusMode(PLAYING_MODES.has(flow.viewMode) || live.exam !== null)
  const several = live.paths.length > 1
  const showList = live.pathsLoaded && several && !live.paths.some((p) => p.learningPathId === pathParam)

  function openPath(id: string | null) {
    const next = new URLSearchParams(searchParams)
    if (id) next.set('pathId', id)
    else next.delete('pathId')
    setSearchParams(next)
    flow.backToOverview()
  }

  if (showList)
    return (
      <div className="slp-page">
        <StudentPathList paths={live.paths} studentName={firstName || 'em'} onOpen={openPath} />
      </div>
    )

  if (!live.ready) {
    return (
      <div className="slp-page">
        <div className="slp-container">
          <LiveGameEmptyState live={live} classId={classId} />
        </div>
      </div>
    )
  }

  return (
    <>
      {several && flow.viewMode === 'overview' && (
        <div className="slpl-back">
          <Button icon={<ArrowLeftOutlined />} onClick={() => openPath(null)}>
            Tất cả lộ trình ({live.paths.length})
          </Button>
        </div>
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
