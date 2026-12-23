import { useNavigate, useSearchParams } from 'react-router-dom'
import { StudentClassSwitcher, useStudentClassSelection } from '@/features/enrollments'
import { useProfileDetails } from '@/features/profile'
import { studentAssignmentPath } from '@/shared/constants/routes'
import { useStudentFocusMode } from '@/shared/layouts/StudentLayout/StudentFocusModeContext'
import { useOpenJoinClass } from '@/shared/layouts/StudentLayout/StudentJoinClassContext'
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
  const classSelection = useStudentClassSelection()
  const openJoinClass = useOpenJoinClass()
  const classId = searchParams.get('classId') ?? classSelection.selectedClassId ?? undefined
  const pathParam = searchParams.get('pathId')
  const profile = useProfileDetails()
  // Vietnamese names: the given name is the last word ("Nguyễn Minh Anh" → "Anh").
  const firstName = profile.data?.fullName.trim().split(/\s+/).at(-1)
  const flow = useLiveStudentLearningPath(classId, firstName || 'bạn', pathParam)
  const { live } = flow
  // A game or a test is open full screen: hide the workspace header so the student cannot navigate away mid-task.
  useStudentFocusMode(PLAYING_MODES.has(flow.viewMode) || live.exam !== null)
  const showList = live.pathsLoaded && live.paths.length > 0 && !live.paths.some((p) => p.learningPathId === pathParam)

  function openPath(id: string | null) {
    const next = new URLSearchParams(searchParams)
    if (id) next.set('pathId', id)
    else next.delete('pathId')
    setSearchParams(next)
    flow.backToOverview()
  }

  function selectClass(nextClassId: string) {
    classSelection.selectClass(nextClassId)
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      next.set('classId', nextClassId)
      next.delete('pathId')
      return next
    })
    flow.backToOverview()
  }

  const switcherHeader =
    classSelection.selectedClass && classSelection.selectedClassId ? (
      <header className="slpl-switcher-head">
        <StudentClassSwitcher
          heading="Lộ trình"
          subtitle={
            showList
              ? `Em có ${live.paths.length} lộ trình. Chọn một lộ trình để mở bản đồ học tập.`
              : 'Theo dõi lộ trình học tập các lớp học của bạn'
          }
          classes={classSelection.filteredClasses}
          selected={classSelection.selectedClass}
          selectedId={classSelection.selectedClassId}
          filter={classSelection.filter}
          isOpen={classSelection.isClassDrawerOpen}
          onOpen={classSelection.openClassDrawer}
          onClose={classSelection.closeClassDrawer}
          onSelect={selectClass}
          onCycleFilter={classSelection.cycleFilter}
          onJoin={openJoinClass}
        />
      </header>
    ) : undefined

  if (showList)
    return (
      <div className="slp-page">
        <StudentPathList
          paths={live.paths}
          studentName={firstName || 'em'}
          onOpen={openPath}
          header={switcherHeader}
        />
      </div>
    )

  if (!live.ready) {
    return (
      <div className="slp-page">
        <div className="slp-container">
          {switcherHeader}
          <LiveGameEmptyState live={live} classId={classId} />
        </div>
      </div>
    )
  }

  return (
    <>
      <StudentLearningPathScreen
        flow={flow}
        onNavigateAssignments={() => navigate(studentAssignmentPath(classId))}
        onBack={() => openPath(null)}
      />
      <LiveGameOverlays
        live={live}
        onResultClosed={() => {
          if (['quiz', 'matching', 'bingo', 'fill-blank'].includes(flow.viewMode)) flow.backToStageDetail()
        }}
      />
    </>
  )
}
