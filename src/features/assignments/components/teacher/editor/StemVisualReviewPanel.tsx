import { DeleteOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { Alert, Button, Modal, Spin, Tooltip } from 'antd'
import { isAxiosError } from 'axios'
import { useEffect, useState, type ReactNode } from 'react'
import type { VisualCandidate, VisualReview } from '../../../types/stemVisual.types'
import './stem-visual.css'

type VisualAction = 'confirm-only' | 'confirm-question' | 'regenerate' | 'approve' | 'cancel' | 'remove' | 'reject'
const failedStatuses = new Set(['FAILED', 'UNSUPPORTED', 'BLOCKED_BY_QUESTION'])

/** The question written without its figure: the AI's prepared text, else figure data + stem. */
export function figureTextFallback(review?: VisualReview): string | null {
  const raw = review?.rawQuestion
  const prepared = raw?.textFallbackStem?.trim()
  if (prepared) return prepared
  const source = (raw?.figureSource ?? review?.snapshot?.figureSource)?.trim()
  if (!source) return null
  const stem = raw?.stem?.trim() ?? ''
  return [/[.!?]$/.test(source) ? source : `${source}.`, stem].filter(Boolean).join(' ')
}

// A composite geometry problem states all its data in words: its figure only illustrates it.
const SCAFFOLD_FAILURE = 'Chưa dựng được hình minh họa cho bài hình này. Đề đã nêu đủ dữ kiện bằng lời nên vẫn xuất bản được; có thể bấm tạo lại hình.'

function isScaffold(review?: VisualReview): boolean {
  return review?.snapshot?.visualRole === 'scaffold'
}

function visualFailureMessage(candidate?: VisualCandidate, review?: VisualReview): string | null {
  if (!candidate || !failedStatuses.has(candidate.status)) return null
  if (isScaffold(review)) return SCAFFOLD_FAILURE
  const figureIsRequired = review?.snapshot?.visualRole === 'data' || candidate.necessity === 'required'
  if (!figureIsRequired) return null
  const outcome = candidate.terminalOutcome
  if (outcome && typeof outcome === 'object') {
    const record = outcome as Record<string, unknown>
    const reason = record.reason ?? record.decisionReason ?? record.errorMessage
    if (typeof reason === 'string' && reason.trim()) return reason
    const errorCode = typeof record.errorCode === 'string' ? record.errorCode : null
    const detailCode = typeof record.detailCode === 'string' ? record.detailCode : null
    const failedStage = typeof record.failedStage === 'string' ? record.failedStage : null
    const codes = [errorCode, detailCode].filter(Boolean).join(' / ')
    if (codes) return `Tạo hình thất bại${failedStage ? ` ở bước ${failedStage}` : ''}: ${codes}.`
  }
  return candidate.status === 'UNSUPPORTED'
    ? 'Đề chưa khớp mẫu hình được hỗ trợ.'
    : candidate.status === 'BLOCKED_BY_QUESTION'
      ? 'Câu hỏi chưa đủ điều kiện tạo hình.'
      : 'Tạo hình thất bại. Hãy thử tạo lại hoặc kiểm tra nội dung đề.'
}

interface Props {
  review?: VisualReview
  loading: boolean
  loadError: boolean
  refreshing: boolean
  dirty: boolean
  mode: 'edit' | 'preview'
  hasExistingImage?: boolean
  action: (input: { action: VisualAction; candidate?: VisualCandidate }) => void
  actionPending: boolean
  pendingAction?: VisualAction
  actionError: Error | null
  refresh: () => void
  revision?: number
  /** Generate a figure as soon as the saved question is loaded (the AI edit asked for one). */
  autoGenerate?: boolean
  onAutoGenerateHandled?: () => void
  /** Replace the stem with the figure-free text and drop the figure (figure-data question without a usable image). */
  onConvertToText?: (text: string) => void
  /** Prefill the "Sửa bằng AI" prompt (the figure data must change with the question). */
  onAskAi?: (prompt: string) => void
  /**
   * The figure an applied AI proposal already drew (same data, same templates). Shown at once while the saved
   * question registers it as its own figure, instead of a "generating" spinner.
   */
  pendingFigureUrl?: string | null
  children?: (parts: { toolbar: ReactNode; content: ReactNode }) => ReactNode
}

const busyStatuses = ['PENDING', 'QUEUED', 'PROCESSING']

function previewVisual(review: VisualReview, dirty: boolean, archived?: VisualCandidate): ReactNode {
  const current = review.candidates.filter(item =>
    item.questionVersion === review.questionVersion && item.snapshotHash === review.snapshotHash)
  const candidate = [...current].reverse().find(item =>
    ['REVIEW_REQUIRED', 'APPROVED'].includes(item.status) && Boolean(item.outputUrl))
  if (dirty && !candidate?.outputUrl && !archived?.outputUrl) return <span className="stem-visual-inline__note">Lưu câu hỏi để xem hình hiện tại.</span>
  if (candidate?.outputUrl) return <figure className="stem-visual-inline stem-visual-inline--preview"><img src={candidate.outputUrl} alt="Hình minh họa câu hỏi" /></figure>
  if (archived?.outputUrl) return <figure className="stem-visual-inline stem-visual-inline--preview">
    <img src={archived.outputUrl} alt="Hình minh họa câu hỏi" />
  </figure>
  if (current.some(item => ['PENDING', 'QUEUED', 'PROCESSING'].includes(item.status))) {
    return (
      <div className="stem-visual-inline stem-visual-inline--preview">
        <Spin spinning tip="Đang tạo hình minh họa bằng AI..." description="Đang tạo hình minh họa bằng AI..." size="large">
          <div className="stem-visual-inline__placeholder" />
        </Spin>
      </div>
    )
  }
  const failure = visualFailureMessage(current.at(-1), review)
  if (failure) return <Alert type={isScaffold(review) ? 'info' : 'warning'} showIcon message={failure} />
  return review.visual.activeOperationId === null
    ? <span className="stem-visual-inline__note"></span>
    : null
}

export function StemVisualReviewPanel({ review, loading, loadError, refreshing, dirty,
  mode, hasExistingImage, action, actionPending, pendingAction, actionError, refresh, revision,
  autoGenerate = false, onAutoGenerateHandled, onConvertToText, onAskAi, pendingFigureUrl, children }: Props) {
  const [confirmation, setConfirmation] = useState<{ action: 'confirm-question' | 'regenerate'; replacing: boolean } | null>(null)
  // An applied AI edit that needs a figure: once the edited question is saved and its review is loaded,
  // draw the figure of the new question right away. Applying the proposal is the teacher's go-ahead, so
  // an existing image is replaced without asking again.
  useEffect(() => {
    if (!autoGenerate || mode !== 'edit' || !review || dirty || loading || refreshing || actionPending) return
    if (revision !== undefined && review.questionVersion !== revision) return
    const latest = review.candidates.filter(item =>
      item.questionVersion === review.questionVersion && item.snapshotHash === review.snapshotHash)
    if (latest.some(item => busyStatuses.includes(item.status))) return
    onAutoGenerateHandled?.()
    if (!review.visual.canRegenerate && !review.visual.canConfirmQuestion) return
    action({ action: review.visual.canConfirmQuestion ? 'confirm-question' : 'regenerate' })
  }, [autoGenerate, mode, review, dirty, loading, refreshing, actionPending, revision, onAutoGenerateHandled, action])
  // An approved visual stays approved after the question text is edited, so it may belong to an older
  // question version: it is shown as the current image, never as "old".
  const olderVersion = (item: VisualCandidate) =>
    !(item.questionVersion === review?.questionVersion && item.snapshotHash === review?.snapshotHash)
  // The approved image of an older question version (the approval survives edits) is what students will get.
  const approvedOlder = review?.visual.approvedCandidate && olderVersion(review.visual.approvedCandidate)
    && review.visual.approvedCandidate.outputUrl ? review.visual.approvedCandidate : undefined
  const archived = approvedOlder
    ?? (mode === 'preview' ? undefined
      : [...(review?.candidates ?? [])].reverse().find(item => item.status === 'STALE' && Boolean(item.outputUrl)))

  if (mode === 'preview') {
    if (!review) return null
    const preview = previewVisual(review, dirty, archived)
    return <>{preview}</>
  }

  const current = review?.candidates.filter(item =>
    item.questionVersion === review.questionVersion && item.snapshotHash === review.snapshotHash) ?? []
  const candidate = [...current].reverse().find(item =>
    ['REVIEW_REQUIRED', 'APPROVED'].includes(item.status) && Boolean(item.outputUrl))
  const pending = current.some(item => ['PENDING', 'QUEUED', 'PROCESSING'].includes(item.status))
  const isGenerating = pending || Boolean(actionPending && (pendingAction === 'regenerate' || pendingAction === 'confirm-question'))
  // The figure the applied AI proposal drew: shown while the saved question gets it, never over a newer one.
  const showPending = Boolean(pendingFigureUrl && !candidate && (dirty || isGenerating || pending || autoGenerate))
  const failure = !candidate && !pending && !isGenerating
    ? visualFailureMessage(current.at(-1), review)
    : null
  const locked = dirty || loading || refreshing || actionPending || pending
  const canConfirm = Boolean(review?.visual.canConfirmQuestion && !locked && !pending)
  const canGenerate = Boolean((review?.visual.canRegenerate || canConfirm) && !locked && !pending)
  const canRemove = Boolean((candidate || archived) && !locked && !isGenerating)
  const currentDeleteAction: VisualAction = review?.visual.canRemove ? 'remove' : 'reject'
  const errorData = isAxiosError(actionError) ? actionError.response?.data as { title?: string; message?: string } | undefined : undefined
  const errorText = errorData?.title ?? errorData?.message ?? actionError?.message
  const generateLabel = dirty ? 'Lưu câu hỏi trước khi tạo hình'
    : isGenerating ? 'Hình đang được tạo'
      : actionPending || loading || refreshing ? 'Đang cập nhật hình'
        : review?.visual.canConfirmQuestion ? 'Tạo hình minh họa'
          : !review ? 'Không tải được trạng thái hình; hãy thử lại'
            : review.visual.cannotRegenerateReason ?? (!review.visual.canRegenerate ? 'Không thể tạo hình ở trạng thái hiện tại của đề' : 'Tạo hình minh họa')

  // A figure-data question whose figure is missing (failed, unsupported, rejected) cannot be published as is:
  // offer to publish it as text with the figure data written into the stem.
  const textFallback = onConvertToText && review?.snapshot?.visualRole === 'data' && !candidate && !archived
    && !pending && !isGenerating && !dirty && !hasExistingImage ? figureTextFallback(review) : null

  // The image shown was drawn for an earlier version of the question (manual edit). The server tells whether the
  // edits since then touch the figure (points, measurements, construction steps) or only its wording.
  const showsOlderFigure = Boolean(!candidate && archived?.outputUrl && !dirty && !isGenerating && !pending)
  const figureEdit = review?.figureEdit
  const isDataFigure = review?.snapshot?.visualRole === 'data'
  // Without the analysis (older server), a figure-data question keeps its hidden data across text edits.
  const staleImage = showsOlderFigure && (figureEdit ? figureEdit.level === 'figure' : !isDataFigure)
  const wordingOnly = showsOlderFigure && figureEdit?.level === 'wording'
  const staleReasons = figureEdit?.level === 'figure' ? figureEdit.reasons : []

  const handleGenerateClick = () => {
    setConfirmation({ action: review?.visual.canConfirmQuestion ? 'confirm-question' : 'regenerate', replacing: Boolean(candidate || archived) })
  }

  const toolbar = (!candidate && !archived && !hasExistingImage) ? <Tooltip title={generateLabel}>
    <span><button type="button" className="assignment-prose-shell__image stem-visual-tool"
      aria-label="Tạo hình minh họa" disabled={!canGenerate}
      onMouseDown={event => event.preventDefault()}
      onClick={handleGenerateClick}><PlusOutlined /></button></span>
  </Tooltip> : null

  const content = <div className="stem-visual-inline">
    <Spin spinning={isGenerating && !showPending} tip="Đang tạo hình minh họa bằng AI..." description="Đang tạo hình minh họa bằng AI..." size="large">
      <div className="stem-visual-inline__body" inert={isGenerating || undefined} aria-busy={isGenerating}>
        {showPending ? (
          <div className="stem-visual-inline__row">
            <figure className="stem-visual-inline stem-visual-inline--preview">
              <img src={pendingFigureUrl!} alt="Hình minh họa câu hỏi" />
            </figure>
          </div>
        ) : candidate?.outputUrl ? (
          <div className="stem-visual-inline__row">
            <img src={candidate.outputUrl} alt="Hình minh họa câu hỏi" />
            <div className="stem-visual-inline__actions">
              <Tooltip title={isGenerating ? 'Đang tạo hình...' : 'Tạo lại hình'}>
                <Button
                  type="text"
                  icon={<ReloadOutlined />}
                  aria-label="Tạo lại hình"
                  loading={isGenerating}
                  disabled={!canGenerate || isGenerating}
                  onClick={handleGenerateClick}
                />
              </Tooltip>
              {candidate && (
                <Tooltip title={isGenerating ? 'Đang tạo hình...' : 'Xóa hình'}>
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    aria-label="Xóa hình"
                    disabled={isGenerating || !canRemove}
                    onClick={() => action({ action: currentDeleteAction, candidate })}
                  />
                </Tooltip>
              )}
            </div>
          </div>
        ) : archived?.outputUrl && !isGenerating ? (
          <div className="stem-visual-inline__row">
            <figure className="stem-visual-inline stem-visual-inline--preview">
              <img src={archived.outputUrl} alt="Hình minh họa câu hỏi" />
            </figure>
            <div className="stem-visual-inline__actions">
              <Tooltip title="Tạo lại hình"><Button type="text" icon={<ReloadOutlined />}
                aria-label="Tạo lại hình" disabled={!canGenerate} onClick={handleGenerateClick} /></Tooltip>
              <Tooltip title="Xóa hình"><Button type="text" danger icon={<DeleteOutlined />}
                aria-label="Xóa hình" disabled={!canRemove}
                onClick={() => action({ action: 'reject', candidate: archived })} /></Tooltip>
            </div>
          </div>
        ) : isGenerating ? (
          <div className="stem-visual-inline__placeholder" />
        ) : null}
        {showPending && <span className="stem-visual-inline__note">
          {dirty ? 'Hình theo đề AI vừa áp dụng; đang lưu câu hỏi…' : 'Hình theo đề AI vừa áp dụng; đang gắn hình vào câu hỏi…'}</span>}

        {staleImage && isDataFigure && figureEdit &&
          // A figure-data question is drawn from its hidden data, not from the stem: redrawing would give the same
          // picture, so the data itself must be edited with the question.
          <Alert type="warning" showIcon
            message="Đề đã sửa không còn khớp với hình."
            description={<>
              {staleReasons.map(reason => <div key={reason}>{reason}</div>)}
              <div>Hình được dựng từ dữ kiện ẩn của câu: hãy nhờ AI sửa cả đề và dữ kiện hình, hệ thống sẽ dựng lại hình.</div>
            </>}
            action={onAskAi ? <Button size="small"
              onClick={() => onAskAi(`Sửa dữ kiện hình cho khớp với đề hiện tại (${staleReasons.join(' ')}) và dựng lại hình.`)}>
              Nhờ AI sửa hình</Button> : undefined} />}
        {staleImage && !(isDataFigure && figureEdit) &&
          <Alert type="warning" showIcon
            message={figureEdit ? 'Đề đã sửa làm thay đổi hình: hình hiện tại không còn khớp với đề.'
              : 'Đề đã được sửa sau khi tạo hình nên hình có thể không còn khớp với đề.'}
            description={staleReasons.length > 0
              ? <>{staleReasons.map(reason => <div key={reason}>{reason}</div>)}<div>Bấm vẽ lại để dựng hình theo đề mới.</div></>
              : 'Bấm vẽ lại để dựng hình theo đề mới. Nếu chỉ sửa lời văn, có thể giữ hình hiện tại.'}
            action={<Button size="small" type={figureEdit ? 'primary' : 'default'} disabled={!canGenerate}
              // The warning already says what happens: the button is the go-ahead, no second dialog.
              onClick={() => action({ action: review?.visual.canConfirmQuestion ? 'confirm-question' : 'regenerate' })}>
              Vẽ lại theo đề mới</Button>} />}
        {wordingOnly &&
          <span className="stem-visual-inline__note">Chỉ sửa lời văn hoặc câu hỏi: hình hiện tại vẫn khớp với đề.</span>}
        {review?.visual.canConfirmQuestion && !dirty && !isGenerating &&
          <Alert type="info" showIcon
            message="Câu hỏi cần giáo viên xác nhận trước khi xuất bản."
            action={<Button size="small" type="primary"
              loading={actionPending && pendingAction === 'confirm-only'}
              disabled={!canConfirm}
              onClick={() => action({ action: 'confirm-only' })}>Xác nhận câu hỏi</Button>} />}
        {review?.visual.cannotRegenerateReason && current.at(-1)?.status !== 'DISABLED'
          && !candidate && !archived && !dirty && !review?.visual.canConfirmQuestion && !isGenerating &&
          <Alert type="warning" showIcon message={review.visual.cannotRegenerateReason} />}
        {failure && !dirty && !isGenerating && !archived && <Alert type={isScaffold(review) ? 'info' : 'warning'} showIcon message={failure} />}
        {textFallback &&
          <Alert type="info" showIcon
            message="Câu này cần hình để có đủ dữ kiện nhưng hiện chưa có hình dùng được."
            description="Bạn có thể tạo lại hình, hoặc chuyển thành câu chữ: dữ kiện của hình được viết vào đề, rồi lưu câu hỏi để xuất bản không kèm hình."
            action={<Button size="small" onClick={() => onConvertToText?.(textFallback)}>Chuyển thành câu chữ</Button>} />}
        {!candidate && !archived && !pending && !failure && !dirty && review?.visual.activeOperationId === null && !isGenerating &&
          <span className="stem-visual-inline__note">Chưa có yêu cầu tạo hình cho phiên bản câu hỏi này.</span>}
        {loading && !isGenerating && <span className="stem-visual-inline__note">Đang tải hình...</span>}
        {dirty && (candidate || archived) && !isGenerating && !showPending && <span className="stem-visual-inline__note">
          Hình của bản đã lưu. Nếu bạn đổi điểm, số đo hay bước dựng, lưu câu hỏi rồi vẽ lại hình.</span>}
        {loadError && !isGenerating && <Alert type="error" showIcon message="Không tải được hình" action={<Button size="small" onClick={refresh}>Thử lại</Button>} />}
        {actionError && !isGenerating &&
          <Alert type="error" showIcon message={errorText || 'Không thể thao tác với hình.'} />}
      </div>
    </Spin>
    <Modal
      centered
      title={confirmation?.replacing
          ? 'Tạo lại hình minh họa'
          : 'Tạo hình minh họa'}
      open={Boolean(confirmation) && !dirty}
      onOk={() => {
        if (confirmation && !actionPending) {
          const nextAction = confirmation.action
          setConfirmation(null)
          action({ action: nextAction })
        }
      }}
      onCancel={() => setConfirmation(null)}
      okText={confirmation?.replacing
          ? 'Tạo lại'
          : 'Tạo hình'}
      cancelText="Hủy"
      confirmLoading={actionPending && (pendingAction === 'confirm-question' || pendingAction === 'regenerate')}
      destroyOnHidden
    >
      <p style={{ marginBottom: 0 }}>
        {confirmation?.replacing
            ? 'Tạo lại hình minh họa STEM bằng AI cho câu hỏi này?'
            : 'Tạo hình minh họa STEM bằng AI cho câu hỏi này?'}
      </p>
      {confirmation?.action === 'confirm-question' && (
        <p style={{ marginTop: 8, marginBottom: 0 }}>
          Phiên bản câu hỏi hiện tại sẽ được xác nhận khi tạo hình.
        </p>
      )}
    </Modal>
  </div>

  return children ? <>{children({ toolbar, content })}</> : content
}
