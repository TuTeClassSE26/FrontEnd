import { Alert, Modal } from 'antd'
import type { LiveGameBridge } from '../../../hooks/useLiveStudentLearningPath'
import { StudentActivityPlayer, StudentActivityResult } from './StudentActivityPlayers'

/** Above the full-screen game stages (z-index up to 3000), so the exam and the result are never hidden. */
const GAME_OVERLAY_Z = 3100

/** Exam player (tests) and the result of every submit, on top of the game screens. */
export function LiveGameOverlays({ live, onResultClosed }: { live: LiveGameBridge; onResultClosed: () => void }) {
  return (
    <>
      <Modal
        open={Boolean(live.exam)}
        title={live.exam?.title}
        footer={null}
        width={760}
        zIndex={GAME_OVERLAY_Z}
        destroyOnHidden
        onCancel={live.closeExam}
      >
        {live.exam && (
          <StudentActivityPlayer
            activity={live.exam}
            submitting={live.submitting}
            onSubmit={(payload) => void live.submit(live.exam!.activityId, payload)}
          />
        )}
      </Modal>

      <Modal
        open={Boolean(live.result)}
        title={live.result?.activity.title}
        footer={null}
        width={760}
        zIndex={GAME_OVERLAY_Z}
        destroyOnHidden
        onCancel={() => {
          live.closeResult()
          onResultClosed()
        }}
      >
        {live.result && (
          <StudentActivityResult
            activity={live.result.activity}
            result={live.result.result}
            onRetry={live.retry}
            onClose={() => {
              live.closeResult()
              onResultClosed()
            }}
          />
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
