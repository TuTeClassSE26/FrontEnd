import { useState } from 'react'
import { ArrowLeftOutlined, EditOutlined, EyeOutlined, RobotOutlined, SwapOutlined } from '@ant-design/icons'
import { Alert, App, Button, Collapse, Empty, InputNumber, Input, Modal, Popconfirm, Progress, Skeleton, Tabs, Tag, Tooltip } from 'antd'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import {
  useActivityEdit,
  useDeleteLearningPath,
  useTeacherLearningPath,
  useTeacherPathAction,
  type TeacherPathAction,
} from '../../hooks/useLearningPathQueries'
import type { LearningActivity, UpdateActivityPayload } from '../../types/learningPathApi.types'
import {
  formatPercent,
  formatShortDate,
  isFinished,
  kindLabel,
  levelLabel,
  pathStatusColor,
  pathStatusLabel,
  statusLabel,
  strategyColor,
  strategyLabel,
  tierColor,
  totalMissing,
  weekdaysText,
} from '../../utils/learningPathPresentation'
import { ActivityContentPreview } from '../shared/ActivityContentPreview'
import { LearningPathReportPanel } from '../shared/LearningPathReportPanel'

interface Props {
  pathId: string
  classId: string
  studentId: string
  onBack: () => void
}

const actionText: Record<TeacherPathAction, { done: string; fail: string }> = {
  enrich: { done: 'AI đã viết lại thẻ ghi nhớ và mô tả buổi.', fail: 'AI chưa viết được nội dung.' },
  hints: { done: 'Đã thêm gợi ý cho câu luyện tập.', fail: 'AI chưa tạo được gợi ý.' },
  fill: { done: 'Đã sinh bù câu hỏi.', fail: 'AI chưa sinh được câu hỏi.' },
  publish: { done: 'Đã công bố. Học sinh đã nhận thông báo.', fail: 'Không công bố được.' },
  archive: { done: 'Đã lưu trữ lộ trình.', fail: 'Không lưu trữ được.' },
}

export function TeacherLearningPathDetail({ pathId, classId, studentId, onBack }: Props) {
  const { message } = App.useApp()
  const detail = useTeacherLearningPath(pathId)
  const action = useTeacherPathAction(pathId, classId, studentId)
  const remove = useDeleteLearningPath(classId, studentId)
  const { update, replace } = useActivityEdit(pathId)
  const [preview, setPreview] = useState<LearningActivity | null>(null)
  const [editing, setEditing] = useState<LearningActivity | null>(null)
  const [draft, setDraft] = useState<UpdateActivityPayload>({})

  async function run(kind: TeacherPathAction) {
    try {
      const result = await action.mutateAsync(kind)
      const extra =
        result.added !== null ? ` Thêm ${result.added}, loại ${result.rejected ?? 0} do không đạt kiểm tra.` : ''
      message.success(actionText[kind].done + extra)
    } catch (error) {
      message.error(getApiErrorMessage(error, actionText[kind].fail))
    }
  }

  async function removePath() {
    try {
      await remove.mutateAsync(pathId)
      message.success('Đã xoá lộ trình.')
      onBack()
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Không xoá được lộ trình.'))
    }
  }

  async function saveEdit() {
    if (!editing) return
    try {
      await update.mutateAsync({ activityId: editing.activityId, payload: draft })
      message.success('Đã lưu hoạt động.')
      setEditing(null)
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Không lưu được hoạt động.'))
    }
  }

  async function replaceQuestions(activity: LearningActivity) {
    try {
      await replace.mutateAsync({ activityId: activity.activityId })
      message.success('Đã đổi sang bộ câu khác trong kho.')
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Không đổi được câu hỏi.'))
    }
  }

  if (detail.isLoading) return <Skeleton active />
  if (detail.isError || !detail.data)
    return <Alert type="error" showIcon message={getApiErrorMessage(detail.error, 'Không tải được lộ trình.')} />

  const { summary, stages, rationale } = detail.data
  const editable = summary.status === 'DRAFT' || summary.status === 'PUBLISHED'
  const missing = totalMissing(detail.data)
  const busy = action.isPending

  return (
    <div className="lp-live-detail">
      <Button type="link" icon={<ArrowLeftOutlined />} onClick={onBack} className="lp-live-back">
        Danh sách lộ trình
      </Button>

      <header className="lp-live-detail-head">
        <div className="lp-live-detail-title">
          <h3>{summary.title}</h3>
          <span className="lp-live-tags">
            <Tag color={pathStatusColor[summary.status]}>{pathStatusLabel[summary.status]}</Tag>
            <Tag color={tierColor[summary.learnerTier]}>Học lực: {summary.learnerTierLabel}</Tag>
            {summary.hasPreTest && <Tag color="purple">Có kiểm tra đầu vào</Tag>}
            {summary.aiEnriched && <Tag icon={<RobotOutlined />}>Đã dùng AI</Tag>}
          </span>
          <span className="lp-live-muted">
            {formatShortDate(summary.startDate)} → {summary.endDate ? formatShortDate(summary.endDate) : '—'} · {summary.weeks} tuần ·{' '}
            {weekdaysText(summary.weekdays)} · {summary.sessionMinutes} phút/buổi
          </span>
        </div>
        <Progress percent={Math.round(summary.progressPercent)} size="small" className="lp-live-progress" />
      </header>

      {rationale && <Alert type="info" showIcon message="Vì sao lộ trình như vậy" description={rationale} />}

      <div className="lp-live-actions lp-live-actions--start">
        {editable && (
          <>
            <Tooltip title="Viết thẻ ghi nhớ theo yêu cầu cần đạt, đặt tên và mục tiêu cho từng buổi. Chỉ đổi phần học sinh chưa làm.">
              <Button icon={<RobotOutlined />} loading={busy && action.variables === 'enrich'} disabled={busy} onClick={() => void run('enrich')}>
                AI viết thẻ & mô tả
              </Button>
            </Tooltip>
            <Button icon={<RobotOutlined />} loading={busy && action.variables === 'hints'} disabled={busy} onClick={() => void run('hints')}>
              AI tạo gợi ý
            </Button>
            {missing > 0 && (
              <Tooltip title="Dùng pipeline tạo đề có kiểm chứng đáp án; có thể mất vài phút.">
                <Button icon={<RobotOutlined />} loading={busy && action.variables === 'fill'} disabled={busy} onClick={() => void run('fill')}>
                  AI sinh bù {missing} câu thiếu
                </Button>
              </Tooltip>
            )}
          </>
        )}
        {summary.status === 'DRAFT' && (
          <Button type="primary" loading={busy && action.variables === 'publish'} disabled={busy} onClick={() => void run('publish')}>
            Công bố cho học sinh
          </Button>
        )}
        {(summary.status === 'PUBLISHED' || summary.status === 'COMPLETED') && (
          <Popconfirm title="Lưu trữ lộ trình?" description="Học sinh sẽ không còn thấy lộ trình này." okText="Lưu trữ" cancelText="Huỷ" onConfirm={() => void run('archive')}>
            <Button disabled={busy}>Lưu trữ</Button>
          </Popconfirm>
        )}
        {(summary.status === 'DRAFT' || summary.status === 'ARCHIVED') && (
          <Popconfirm title="Xoá lộ trình?" okText="Xoá" okButtonProps={{ danger: true }} cancelText="Huỷ" onConfirm={() => void removePath()}>
            <Button danger loading={remove.isPending}>Xoá</Button>
          </Popconfirm>
        )}
      </div>

      {missing > 0 && editable && (
        <Alert
          type="warning"
          showIcon
          message={`Kho đề còn thiếu ${missing} câu đã gắn kiến thức cho lộ trình này.`}
          description="Gắn tag kiến thức cho câu trong đề cũ, hoặc bấm AI sinh bù câu thiếu."
        />
      )}

      <Tabs
        items={[
          {
            key: 'plan',
            label: 'Kế hoạch',
            children: (
              <Collapse
                defaultActiveKey={stages.map((s) => s.stageId)}
                items={stages.map((stage) => ({
                  key: stage.stageId,
                  label: (
                    <span className="lp-live-stage-label">
                      <b>{stage.title}</b>
                      <Tag color={strategyColor[stage.strategy]}>{strategyLabel[stage.strategy]}</Tag>
                      {stage.adjustedByPreTest && <Tag color="purple">Điều chỉnh sau đầu vào</Tag>}
                      {stage.remedialCount > 0 && <Tag color="orange">Có buổi bổ sung</Tag>}
                    </span>
                  ),
                  children: (
                    <div className="lp-live-stage-body">
                      {stage.strategyReason && <p className="lp-live-muted">{stage.strategyReason}</p>}
                      {stage.sessions.map((session) => (
                        <div key={session.sessionId} className="lp-live-session">
                          <div className="lp-live-session-head">
                            <b>{session.title}</b>
                            <span className="lp-live-muted">
                              {formatShortDate(session.scheduledDate)} · tuần {session.weekIndex} · {session.minutes} phút
                            </span>
                          </div>
                          {session.goal && <p className="lp-live-muted">{session.goal}</p>}
                          <ul className="lp-live-activity-list">
                            {session.activities.map((activity) => {
                              const untouched = activity.attemptCount === 0 && !isFinished(activity)
                              const hasQuestions = ['QUIZ', 'CHECKPOINT', 'PRE_TEST', 'FINAL_TEST'].includes(activity.kind)
                              return (
                                <li key={activity.activityId} className={`lp-live-activity is-${activity.status.toLowerCase()}`}>
                                  <div className="lp-live-activity-main">
                                    <Tag>{kindLabel[activity.kind]}</Tag>
                                    <span className="lp-live-activity-title">{activity.title}</span>
                                  </div>
                                  <div className="lp-live-activity-meta">
                                    <span>{activity.estimatedMinutes} phút</span>
                                    <span>
                                      {activity.requestedItemCount - activity.missingItemCount}/{activity.requestedItemCount}{' '}
                                      {activity.kind === 'FLASHCARD' ? 'thẻ' : activity.kind === 'MATCHING' ? 'cặp' : 'câu'}
                                    </span>
                                    {activity.targetLevel && <span>{levelLabel[activity.targetLevel]}</span>}
                                    {activity.passThresholdPercent > 0 && <span>Qua ≥ {activity.passThresholdPercent}%</span>}
                                    {activity.missingItemCount > 0 && <Tag color="warning">Thiếu {activity.missingItemCount}</Tag>}
                                    {summary.status !== 'DRAFT' && (
                                      <Tag color={activity.status === 'COMPLETED' ? (activity.passed === false ? 'error' : 'success') : 'default'}>
                                        {statusLabel[activity.status]}
                                        {activity.bestScorePercent !== null ? ` · ${formatPercent(activity.bestScorePercent)}` : ''}
                                      </Tag>
                                    )}
                                  </div>
                                  <div className="lp-live-activity-tools">
                                    <Button size="small" type="text" icon={<EyeOutlined />} aria-label="Xem nội dung" onClick={() => setPreview(activity)} />
                                    {editable && untouched && (
                                      <Button
                                        size="small"
                                        type="text"
                                        icon={<EditOutlined />}
                                        aria-label="Sửa hoạt động"
                                        onClick={() => {
                                          setEditing(activity)
                                          setDraft({})
                                        }}
                                      />
                                    )}
                                    {editable && untouched && hasQuestions && (
                                      <Popconfirm title="Đổi toàn bộ câu sang câu khác trong kho?" okText="Đổi" cancelText="Huỷ" onConfirm={() => void replaceQuestions(activity)}>
                                        <Button size="small" type="text" icon={<SwapOutlined />} aria-label="Đổi câu hỏi" loading={replace.isPending} />
                                      </Popconfirm>
                                    )}
                                  </div>
                                </li>
                              )
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ),
                }))}
              />
            ),
          },
          { key: 'report', label: 'Kết quả', children: summary.status === 'DRAFT' ? <Empty description="Công bố để học sinh bắt đầu." /> : <LearningPathReportPanel pathId={pathId} /> },
        ]}
      />

      <Modal open={Boolean(preview)} title={preview?.title} footer={null} width={760} onCancel={() => setPreview(null)}>
        {preview && <ActivityContentPreview activity={preview} />}
      </Modal>

      <Modal
        open={Boolean(editing)}
        title={editing ? `Sửa: ${editing.title}` : ''}
        okText="Lưu"
        cancelText="Huỷ"
        confirmLoading={update.isPending}
        onOk={() => void saveEdit()}
        onCancel={() => setEditing(null)}
      >
        {editing && (
          <div className="lp-live-form-section">
            <label className="lp-live-field" htmlFor="lp-edit-title">
              <span>Tên hoạt động</span>
              <Input id="lp-edit-title" defaultValue={editing.title} maxLength={300} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} />
            </label>
            <label className="lp-live-field" htmlFor="lp-edit-instructions">
              <span>Hướng dẫn</span>
              <Input.TextArea id="lp-edit-instructions" defaultValue={editing.instructions ?? ''} rows={3} onChange={(e) => setDraft((d) => ({ ...d, instructions: e.target.value }))} />
            </label>
            <div className="lp-live-grid">
              {editing.kind === 'CHECKPOINT' && (
                <label className="lp-live-field" htmlFor="lp-edit-threshold">
                  <span>Ngưỡng qua (%)</span>
                  <InputNumber id="lp-edit-threshold" min={1} max={100} defaultValue={editing.passThresholdPercent} onChange={(v) => setDraft((d) => ({ ...d, passThresholdPercent: v }))} />
                </label>
              )}
              {editing.kind !== 'PRE_TEST' && editing.kind !== 'FINAL_TEST' && (
                <label className="lp-live-field" htmlFor="lp-edit-attempts">
                  <span>Số lần làm</span>
                  <InputNumber id="lp-edit-attempts" min={1} max={10} defaultValue={editing.maxAttempts} onChange={(v) => setDraft((d) => ({ ...d, maxAttempts: v }))} />
                </label>
              )}
              {editing.kind === 'QUIZ' && (
                <label className="lp-live-field" htmlFor="lp-edit-hints">
                  <span>Số gợi ý</span>
                  <InputNumber id="lp-edit-hints" min={0} max={5} defaultValue={editing.hintsAllowed} onChange={(v) => setDraft((d) => ({ ...d, hintsAllowed: v }))} />
                </label>
              )}
              <label className="lp-live-field" htmlFor="lp-edit-minutes">
                <span>Thời lượng (phút)</span>
                <InputNumber id="lp-edit-minutes" min={1} max={180} defaultValue={editing.estimatedMinutes} onChange={(v) => setDraft((d) => ({ ...d, estimatedMinutes: v }))} />
              </label>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
