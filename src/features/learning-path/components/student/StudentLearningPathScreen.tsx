import type { StudentLearningPathFlow } from '../../hooks/useStudentLearningPath'
import { StudentLearningPathHeader } from './StudentLearningPathHeader'
import { StudentLearningPathMap } from './StudentLearningPathMap'
import { StudentLearningPathModals } from './StudentLearningPathModals'
import { StudentLearningPathSidebar } from './StudentLearningPathSidebar'

interface StudentLearningPathScreenProps {
  flow: StudentLearningPathFlow
  onNavigateAssignments: () => void
}

export function StudentLearningPathScreen({
  flow,
  onNavigateAssignments,
}: StudentLearningPathScreenProps) {
  const {
    state,
    selectedStage,
    mapFilter,
    setMapFilter,
    activeModal,
    setActiveModal,
    selectStage,
    toggleTaskComplete,
    resetDemo,
  } = flow

  return (
    <div className="slp-page">
      <div className="slp-container">
        <StudentLearningPathHeader state={state} />

        <div className="slp-main-grid">
          <StudentLearningPathMap
            stages={state.stages}
            selectedStageId={selectedStage.id}
            mapFilter={mapFilter}
            onFilterChange={setMapFilter}
            onSelectStage={selectStage}
          />

          <StudentLearningPathSidebar
            state={state}
            onOpenModal={setActiveModal}
          />
        </div>
      </div>

      <StudentLearningPathModals
        activeModal={activeModal}
        state={state}
        selectedStage={selectedStage}
        onClose={() => setActiveModal(null)}
        onToggleTaskComplete={toggleTaskComplete}
        onNavigateAssignments={onNavigateAssignments}
        onResetDemo={resetDemo}
      />
    </div>
  )
}

