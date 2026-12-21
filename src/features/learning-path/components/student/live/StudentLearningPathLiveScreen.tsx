import { useEffect, useMemo, useState } from 'react'
import { CheckCircleFilled, ClockCircleOutlined, LockOutlined, PlayCircleFilled, ReadOutlined } from '@ant-design/icons'
import { Alert, App, Button, Empty, Modal, Progress, Segmented, Select, Skeleton, Tag } from 'antd'
import { GamificationIcon } from '@/shared/components/gamification'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import {
  useDueFlashcards,
  useMyLearningPath,
  useMyLearningPaths,
  useReviewFlashcard,
  useSubmitActivity,
} from '../../../hooks/useLearningPathQueries'
import type { LearningActivity, SubmitActivityPayload, SubmitActivityResult } from '../../../types/learningPathApi.types'
import {
  currentActivity,
  formatPercent,
  formatShortDate,
  kindLabel,
  stageProgress,
  stageState,
  strategyLabel,
} from '../../../utils/learningPathPresentation'
import { ActivityContentPreview } from '../../shared/ActivityContentPreview'
import { LearningPathReportPanel } from '../../shared/LearningPathReportPanel'
import { LearningPathRichText } from '../../shared/LearningPathRichText'
import { StudentActivityPlayer, StudentActivityResult } from './StudentActivityPlayers'

interface Props {
  classId?: string
}

/** Student page backed by /api/student/learning-paths. */
export function StudentLearningPathLiveScreen({ classId }: Props) {
  const { message } = App.useApp()
  const paths = useMyLearningPaths()
  const visible = useMemo(
    () => (paths.data ?? []).filter((p) => !classId || p.classId === classId),
    [paths.data, classId],
  )
  const [pathId, setPathId] = useState<string | null>(null)
  useEffect(() => {
    if (!pathId && visible.length > 0) setPathId(visible.find((p) => p.status === 'PUBLISHED')?.learningPathId ?? visible[0].learningPathId)
  }, [pathId, visible])

  const detail = useMyLearningPath(pathId)
  const due = useDueFlashcards(pathId)
  const submit = useSubmitActivity(pathId ?? 'none')
  const [tab, setTab] = useState<'journey' | 'report'>('journey')
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [result, setResult] = useState<SubmitActivityResult | null>(null)
  const [playKey, setPlayKey] = useState(0)
  const [reviewOpen, setReviewOpen] = useState(false)

  const activities = useMemo(
    () => (detail.data ? detail.data.stages.flatMap((s) => s.sessions).flatMap((s) => s.activities) : []),
    [detail.data],
  )
  const playing = activities.find((a) => a.activityId === playingId) ?? null
  const next = detail.data ? currentActivity(detail.data) : undefined

  async function handleSubmit(activity: LearningActivity, payload: SubmitActivityPayload) {
    try {
      setResult(await submit.mutateAsync({ activityId: activity.activityId, payload }))
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Không nộp được bài.'))
    }
  }

  function closePlayer() {
    setPlayingId(null)
    setResult(null)
  }

  if (paths.isLoading) return <div className="lp-live lp-live-page"><Skeleton active /></div>
  if (paths.isError)
    return (
      <div className="lp-live lp-live-page">
        <Alert type="error" showIcon message={getApiErrorMessage(paths.error, 'Không tải được lộ trình.')} />
      </div>
    )
  if (visible.length === 0)
    return (
      <div className="lp-live lp-live-page">
        <Empty description="Thầy/cô chưa giao lộ trình nào cho em ở lớp này." />
      </div>
    )

  const summary = detail.data?.summary
  return (
    <div className="lp-live lp-live-page">
      <header className="lp-live-hero">
        <div className="lp-live-hero-main">
          <span className="lp-live-eyebrow">Lộ trình của em</span>
          {visible.length > 1 ? (
            <Select
              aria-label="Chọn lộ trình"
              value={pathId ?? undefined}
              onChange={(value) => {
                setPathId(value)
                setTab('journey')
              }}
              options={visible.map((p) => ({ value: p.learningPathId, label: p.title }))}
              className="lp-live-hero-select"
            />
          ) : (
            <h2>{visible[0].title}</h2>
          )}
          {summary && (
            <span className="lp-live-muted">
              {formatShortDate(summary.startDate)} → {summary.endDate ? formatShortDate(summary.endDate) : '—'} · {summary.sessionMinutes} phút/buổi
            </span>
          )}
        </div>
        {summary && (
          <div className="lp-live-hero-stats">
            <div className="lp-live-stat">
              <span>Tiến độ</span>
              <Progress type="circle" size={64} percent={Math.round(summary.progressPercent)} />
            </div>
            <div className="lp-live-stat">
              <span>Điểm kinh nghiệm</span>
              <b className="lp-live-xp">
                <GamificationIcon type="medal" size="xs" /> {summary.earnedXp} XP
              </b>
            </div>
            <div className="lp-live-stat">
              <span>Thẻ cần ôn hôm nay</span>
              <Button icon={<ReadOutlined />} disabled={!due.data?.dueCount} onClick={() => setReviewOpen(true)}>
                {due.data?.dueCount ?? 0} thẻ
              </Button>
            </div>
          </div>
        )}
      </header>

      {detail.isLoading || !detail.data ? (
        <Skeleton active />
      ) : (
        <>
          <div className="lp-live-row">
            <Segmented<'journey' | 'report'>
              value={tab}
              onChange={setTab}
              options={[
                { label: 'Hành trình', value: 'journey' },
                { label: 'Kết quả', value: 'report' },
              ]}
            />
            {next && tab === 'journey' && (
              <Button type="primary" icon={<PlayCircleFilled />} onClick={() => { setPlayingId(next.activityId); setPlayKey((k) => k + 1) }}>
                Tiếp tục: {next.title}
              </Button>
            )}
          </div>

          {tab === 'report' ? (
            <LearningPathReportPanel pathId={detail.data.summary.learningPathId} />
          ) : (
            <ol className="lp-live-journey">
              {detail.data.stages.map((stage, index) => {
                const state = stageState(stage)
                const progress = stageProgress(stage)
                return (
                  <li key={stage.stageId} className={`lp-live-journey-stage is-${state}`}>
                    <span className="lp-live-journey-node" aria-hidden="true">
                      {state === 'done' ? <CheckCircleFilled /> : state === 'locked' ? <LockOutlined /> : index + 1}
                    </span>
                    <div className="lp-live-journey-body">
                      <div className="lp-live-journey-head">
                        <b>Chặng {index + 1}: {stage.title}</b>
                        <span className="lp-live-tags">
                          <Tag>{strategyLabel[stage.strategy]}</Tag>
                          <span className="lp-live-muted">{progress.done}/{progress.total}</span>
                        </span>
                      </div>
                      {stage.sessions.map((session) => (
                        <div key={session.sessionId} className="lp-live-session">
                          <div className="lp-live-session-head">
                            <span>{session.title}</span>
                            <span className="lp-live-muted">
                              <ClockCircleOutlined /> {formatShortDate(session.scheduledDate)}
                            </span>
                          </div>
                          {session.goal && <p className="lp-live-muted">{session.goal}</p>}
                          <ul className="lp-live-activity-list">
                            {session.activities.map((activity) => (
                              <li key={activity.activityId} className={`lp-live-activity is-${activity.status.toLowerCase()}`}>
                                <div className="lp-live-activity-main">
                                  <Tag>{kindLabel[activity.kind]}</Tag>
                                  <span className="lp-live-activity-title">{activity.title}</span>
                                </div>
                                <div className="lp-live-activity-meta">
                                  <span>{activity.estimatedMinutes} phút</span>
                                  <span>+{activity.xpReward} XP</span>
                                  {activity.status === 'COMPLETED' && (
                                    <Tag color={activity.passed === false ? 'warning' : 'success'}>
                                      {activity.bestScorePercent !== null ? formatPercent(activity.bestScorePercent) : 'Xong'}
                                    </Tag>
                                  )}
                                  {activity.status === 'SKIPPED' && <Tag>Bỏ qua</Tag>}
                                </div>
                                <div className="lp-live-activity-tools">
                                  {activity.status === 'AVAILABLE' && (
                                    <Button size="small" type="primary" onClick={() => { setPlayingId(activity.activityId); setPlayKey((k) => k + 1) }}>
                                      {activity.attemptCount > 0 ? 'Làm lại' : 'Bắt đầu'}
                                    </Button>
                                  )}
                                  {activity.status === 'COMPLETED' && activity.kind !== 'FLASHCARD' && (
                                    <Button size="small" type="link" onClick={() => setPlayingId(activity.activityId)}>
                                      Xem lại
                                    </Button>
                                  )}
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </>
      )}

      <Modal
        className={playing && result ? 'lp-result-modal' : undefined}
        open={Boolean(playing)}
        title={playing && result ? null : playing ? playing.title : ''}
        footer={null}
        centered={Boolean(playing && result)}
        width={playing && result ? 640 : 820}
        destroyOnHidden
        onCancel={closePlayer}
      >
        {playing && playing.instructions && !result && <p className="lp-live-muted">{playing.instructions}</p>}
        {playing && result ? (
          <StudentActivityResult
            activity={playing}
            result={result}
            onClose={closePlayer}
            onRetry={() => {
              setResult(null)
              setPlayKey((k) => k + 1)
            }}
          />
        ) : playing && playing.status === 'AVAILABLE' ? (
          <StudentActivityPlayer
            key={`${playing.activityId}:${playKey}`}
            activity={playing}
            submitting={submit.isPending}
            onSubmit={(payload) => void handleSubmit(playing, payload)}
          />
        ) : playing ? (
          <ReviewFinished activity={playing} />
        ) : null}
      </Modal>

      {pathId && <FlashcardReviewModal pathId={pathId} open={reviewOpen} onClose={() => setReviewOpen(false)} />}
    </div>
  )
}

function ReviewFinished({ activity }: { activity: LearningActivity }) {
  return (
    <div className="lp-live-player">
      <p>
        Kết quả tốt nhất: <b>{formatPercent(activity.bestScorePercent)}</b> sau {activity.attemptCount} lần làm.
      </p>
      {activity.kind !== 'FLASHCARD' && <ActivityContentPreview activity={activity} />}
    </div>
  )
}

/** Leitner review of cards that are due today. */
function FlashcardReviewModal({ pathId, open, onClose }: { pathId: string; open: boolean; onClose: () => void }) {
  const { message } = App.useApp()
  const due = useDueFlashcards(pathId)
  const review = useReviewFlashcard(pathId)
  const [flipped, setFlipped] = useState(false)
  const card = due.data?.due[0]

  async function answer(remembered: boolean) {
    if (!card) return
    try {
      await review.mutateAsync({ cardId: card.cardId, remembered })
      setFlipped(false)
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Không lưu được kết quả ôn.'))
    }
  }

  return (
    <Modal open={open} title="Ôn thẻ hôm nay" footer={null} width={640} onCancel={onClose} destroyOnHidden>
      {!card ? (
        <Empty description="Em đã ôn hết thẻ đến hạn hôm nay." />
      ) : (
        <div className="lp-live-player">
          <span className="lp-live-muted">Còn {due.data?.dueCount ?? 0} thẻ · hộp {card.box}/5</span>
          <button type="button" className={`lp-live-flashcard ${flipped ? 'is-flipped' : ''}`} onClick={() => setFlipped((f) => !f)}>
            <span className="lp-live-flashcard-side">{flipped ? 'Mặt sau' : 'Mặt trước'}</span>
            <LearningPathRichText text={flipped ? card.back : card.front} className="lp-live-flashcard-text" />
            {flipped && card.commonMistake && <span className="lp-live-flashcard-extra is-warn">Lỗi hay gặp: {card.commonMistake}</span>}
            {!flipped && <span className="lp-live-muted">Bấm để lật thẻ</span>}
          </button>
          <div className="lp-live-actions">
            <Button disabled={!flipped} loading={review.isPending} onClick={() => void answer(false)}>
              Chưa nhớ (ôn lại ngày mai)
            </Button>
            <Button disabled={!flipped} type="primary" loading={review.isPending} onClick={() => void answer(true)}>
              Đã nhớ
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
