import { LearningPathModal } from './LearningPathModal'

interface Props {
  title: string
  message: string
  cancelLabel: string
  confirmLabel: string
  onCancel: () => void
  onConfirm: () => void
}

/** Small centered confirmation, used before any destructive action of the build step. */
export function LearningPathConfirm({ title, message, cancelLabel, confirmLabel, onCancel, onConfirm }: Props) {
  return (
    <LearningPathModal centered title={title} width={420} onClose={onCancel}>
      <div role="alertdialog" aria-label={title} className="lp-m-alert">
        <p>{message}</p>
        <div className="lp-m-alert-actions">
          <button type="button" className="lp-m-btn" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="button" className="lp-m-btn is-danger-solid" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </LearningPathModal>
  )
}
