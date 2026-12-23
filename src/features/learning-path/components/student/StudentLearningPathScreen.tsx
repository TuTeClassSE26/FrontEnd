import type { StudentLearningPathFlow } from '../../hooks/useStudentLearningPath'
import { StudentBingoView } from './StudentBingoView'
import { StudentFillBlankView } from './StudentFillBlankView'
import { StudentFlashcardLessonView } from './StudentFlashcardLessonView'
import { StudentFormulaMatchingView } from './StudentFormulaMatchingView'
import { StudentQuizView } from './StudentQuizView'
import { StudentLearningPathHeader } from './StudentLearningPathHeader'
import { StudentLearningPathMap } from './StudentLearningPathMap'
import { StudentLearningPathModals } from './StudentLearningPathModals'
import { StudentLearningPathSidebar } from './StudentLearningPathSidebar'
import { StudentStageDetailView } from './StudentStageDetailView'

interface StudentLearningPathScreenProps {
  flow: StudentLearningPathFlow
  onNavigateAssignments: () => void
  onBack?: () => void
}

export function StudentLearningPathScreen({
  flow,
  onNavigateAssignments,
  onBack,
}: StudentLearningPathScreenProps) {
  const {
    state,
    selectedStage,
    viewMode,
    activeModal,
    setActiveModal,
    selectStage,
    toggleTaskComplete,
    resetDemo,
  } = flow

  return (
    <div className="slp-page">
      <div className="slp-container">
        {viewMode === 'overview' ? (
          <>
            <StudentLearningPathHeader state={state} onBack={onBack} />

            <div className="slp-main-grid">
              <StudentLearningPathMap
                stages={state.stages}
                selectedStageId={selectedStage.id}
                onSelectStage={selectStage}
                chestUnlocked={state.chestUnlocked}
                onOpenChest={() => setActiveModal('rewards')}
              />

              <StudentLearningPathSidebar
                state={state}
                onOpenModal={setActiveModal}
              />
            </div>
          </>
        ) : viewMode === 'stage-detail' ? (
          <StudentStageDetailView
            flow={flow}
            onNavigateAssignments={onNavigateAssignments}
          />
        ) : viewMode === 'matching' ? (
          <StudentFormulaMatchingView flow={flow} />
        ) : viewMode === 'fill-blank' ? (
          <StudentFillBlankView flow={flow} />
        ) : viewMode === 'quiz' ? (
          <StudentQuizView flow={flow} />
        ) : viewMode === 'bingo' ? (
          <StudentBingoView flow={flow} />
        ) : (
          <StudentFlashcardLessonView flow={flow} />
        )}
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


