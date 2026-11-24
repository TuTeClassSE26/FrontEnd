import { useState } from 'react'
import { ArrowLeftOutlined, BookOutlined, DatabaseOutlined, EditOutlined, LineChartOutlined, RobotOutlined, WarningFilled } from '@ant-design/icons'
import { Alert, App, Button, Empty, InputNumber, Input, Modal, Popconfirm, Progress, Segmented, Skeleton, Tabs, Tag, Tooltip } from 'antd'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import {
  useActivityEdit,
  useDeleteLearningPath,
  useTeacherLearningPath,
  useTeacherPathAction,
  type TeacherPathAction,
} from '../../hooks/useLearningPathQueries'
import type { LearningActivity, LearningPathDetail, PublishResult, UpdateActivityPayload } from '../../types/learningPathApi.types'
import {
  allActivities,
  emptyPractice,
  formatShortDate,
  kindLabel,
  pathStatusColor,
  pathStatusLabel,
  publishGaps,
  tierColor,
  totalMissing,
  weekdaysText,
} from '../../utils/learningPathPresentation'
import { ActivityContentPreview } from '../shared/ActivityContentPreview'
import { LearningPathReportPanel } from '../shared/LearningPathReportPanel'
import { ActivityGamePreview } from './ActivityGamePreview'
import { TeacherActivityQuestions } from './TeacherActivityQuestions'
import { TeacherKnowledgeCards, type CardLessonOption } from './TeacherKnowledgeCards'
import { TeacherLearningPathPlan, type PlanMode } from './TeacherLearningPathPlan'

/** Lesson stages of the path (pre-test / final test stages have no lesson of their own). */
export function cardLessons(detail: LearningPathDetail): CardLessonOption[] {
  const seen = new Set<string>()
  return detail.stages.flatMap((s) => {
    if (!s.curriculumNodeId || s.strategy === 'PRE_TEST' || s.strategy === 'FINAL_TEST' || seen.has(s.curriculumNodeId)) return []
    seen.add(s.curriculumNodeId)
    return [{ lessonNodeId: s.curriculumNodeId, name: s.title }]
  })
}

/** Teacher-facing summary of what publishing filled in. */
export function publishSummary(r: PublishResult): string {
  const parts: string[] = []
  if (r.cardActivitiesRefreshed > 0) parts.push(`dựng lại ${r.cardActivitiesRefreshed} nhiệm vụ từ kho thẻ`)
  if (r.questionsFromBank > 0) parts.push(`bổ sung ${r.questionsFromBank} câu từ kho đề`)
  if (r.questionsFromAi > 0) parts.push(`AI sinh thêm ${r.questionsFromAi} câu`)
  if (parts.length > 0) return `Trước khi giao, hệ thống đã ${parts.join(', ')}.`
  return r.warnings.length > 0 || r.droppedActivities.length > 0
    ? 'Kho đề và kho thẻ chưa có thêm nội dung phù hợp để bổ sung.'
    : 'Lộ trình đã đủ nội dung, không cần bổ sung.'
}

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
  bank: { done: 'Đã bổ sung từ kho đề.', fail: 'Không bổ sung được từ kho đề.' },
  cards: { done: 'Đã cập nhật thẻ từ kho thẻ kiến thức.', fail: 'Không cập nhật được thẻ.' },
  publish: { done: 'Đã công bố. Học sinh đã nhận thông báo.', fail: 'Không công bố được.' },
  publishAsIs: { done: 'Đã công bố với câu hiện có. Học sinh đã nhận thông báo.', fail: 'Không công bố được.' },
  archive: { done: 'Đã lưu trữ lộ trình.', fail: 'Không lưu trữ được.' },
}

export function TeacherLearningPathDetail({ pathId, classId, studentId, onBack }: Props) {
  const { message } = App.useApp()
  const detail = useTeacherLearningPath(pathId)
  const action = useTeacherPathAction(pathId, classId, studentId)
  const remove = useDeleteLearningPath(classId, studentId)
  const { update } = useActivityEdit(pathId)
  const [preview, setPreview] = useState<LearningActivity | null>(null)
  const [previewTab, setPreviewTab] = useState<'content' | 'game'>('game')
  const [editing, setEditing] = useState<LearningActivity | null>(null)
  const [questionsOf, setQuestionsOf] = useState<string | null>(null)
  const [draft, setDraft] = useState<UpdateActivityPayload>({})
  const [chosenMode, setChosenMode] = useState<PlanMode | null>(null)
  const [checklistOpen, setChecklistOpen] = useState(false)
  const [cardsOpen, setCardsOpen] = useState(false)
  const [published, setPublished] = useState<PublishResult | null>(null)

  async function run(kind: TeacherPathAction) {
    try {
      const result = await action.mutateAsync(kind)
      if ((kind === 'publish' || kind === 'publishAsIs') && result.publish) {
        // The teacher reads what was filled in and what still went out short before moving on.
        setPublished(result.publish)
        return true
      }
      const extra =
        kind === 'bank'
          ? ` Thêm ${result.added ?? 0} câu${result.stillMissing ? `, còn thiếu ${result.stillMissing} câu vì kho không đủ câu phù hợp` : ''}.`
          : kind === 'cards'
            ? ` ${result.added ?? 0} nhiệm vụ được dựng lại.`
            : result.added !== null
              ? ` Thêm ${result.added}, loại ${result.rejected ?? 0} do không đạt kiểm tra.`
              : ''
      message.success(actionText[kind].done + extra)
      return true
    } catch (error) {
      message.error(getApiErrorMessage(error, actionText[kind].fail))
      return false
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

  if (detail.isLoading) return <Skeleton active />
  if (detail.isError || !detail.data)
    return <Alert type="error" showIcon message={getApiErrorMessage(detail.error, 'Không tải được lộ trình.')} />

  const { summary, rationale } = detail.data
  const editable = summary.status === 'DRAFT' || summary.status === 'PUBLISHED'
  // Draft: only editing makes sense; finished paths: only tracking; a running path switches between both.
  const mode: PlanMode = summary.status === 'DRAFT' ? 'edit' : summary.status === 'PUBLISHED' ? (chosenMode ?? 'track') : 'track'
  const inEdit = mode === 'edit' && editable
  const missing = totalMissing(detail.data)
  const gaps = publishGaps(detail.data)
  const dropped = emptyPractice(detail.data)
  const lessons = cardLessons(detail.data)
  const busy = action.isPending
  const questionsActivity = questionsOf ? (allActivities(detail.data).find((a) => a.activityId === questionsOf) ?? null) : null

  function publish() {
    if (gaps.length > 0 || dropped.length > 0) setChecklistOpen(true)
    else void run('publish')
  }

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
        {summary.status !== 'DRAFT' && <Progress percent={Math.round(summary.progressPercent)} size="small" className="lp-live-progress" />}
      </header>

      {rationale && <Alert type="info" showIcon message="Vì sao lộ trình như vậy" description={rationale} />}

      {summary.status === 'PUBLISHED' && (
        <div className="lp-live-mode">
          <Segmented<PlanMode>
            value={mode}
            onChange={setChosenMode}
            options={[
              { value: 'track', label: 'Theo dõi tiến độ', icon: <LineChartOutlined /> },
              { value: 'edit', label: 'Chỉnh sửa', icon: <EditOutlined /> },
            ]}
          />
          <span className="lp-live-muted">
            {mode === 'track'
              ? 'Học sinh đang ở đâu và điểm từng nhiệm vụ. Chuyển sang Chỉnh sửa để đổi nội dung.'
              : 'Chỉ sửa được nhiệm vụ học sinh chưa làm; nhiệm vụ đã làm bị khoá để giữ kết quả.'}
          </span>
        </div>
      )}

      <div className="lp-live-actions lp-live-actions--start">
        {inEdit && missing > 0 && (
          <Tooltip title="Điền vào mọi chỗ còn thiếu: đúng bài, đúng mức độ theo ma trận, không trùng câu đã có trong lộ trình, ưu tiên câu học sinh chưa làm.">
            <Button icon={<DatabaseOutlined />} loading={busy && action.variables === 'bank'} disabled={busy} onClick={() => void run('bank')}>
              Bổ sung {missing} câu thiếu từ kho
            </Button>
          </Tooltip>
        )}
        {inEdit && (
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
        {lessons.length > 0 && (
          <Tooltip title="Thẻ của bạn cho từng kiến thức: dùng cho thẻ ghi nhớ, nối câu và điền ô trống ở mọi lộ trình.">
            <Button icon={<BookOutlined />} disabled={busy} onClick={() => setCardsOpen(true)}>
              Kho thẻ kiến thức
            </Button>
          </Tooltip>
        )}
        {summary.status === 'DRAFT' && (
          <Tooltip title="Trước khi giao, hệ thống tự lấy thẻ từ kho thẻ, bổ sung câu từ kho đề rồi nhờ AI sinh phần còn thiếu.">
            <Button
              type="primary"
              icon={gaps.length > 0 ? <WarningFilled /> : undefined}
              loading={busy && action.variables === 'publish'}
              disabled={busy}
              onClick={publish}
            >
              Công bố cho học sinh
            </Button>
          </Tooltip>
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

      {summary.status === 'DRAFT' && gaps.length > 0 && (
        <Alert
          type="warning"
          showIcon
          message={`${gaps.length} nhiệm vụ còn thiếu câu hỏi`}
          description="Khi công bố, hệ thống tự bổ sung từ kho đề rồi nhờ AI sinh phần còn thiếu. Bạn cũng có thể tự xử lý trước ở nút Quản lý câu hỏi của từng nhiệm vụ."
          action={
            <Button size="small" onClick={() => setChecklistOpen(true)}>
              Xem danh sách
            </Button>
          }
        />
      )}
      {summary.status === 'PUBLISHED' && inEdit && missing > 0 && (
        <Alert type="warning" showIcon message={`Các nhiệm vụ chưa làm còn thiếu ${missing} câu.`} />
      )}

      <Tabs
        items={[
          {
            key: 'plan',
            label: 'Kế hoạch',
            children: (
              <TeacherLearningPathPlan
                detail={detail.data}
                mode={mode}
                onPreview={(activity) => {
                  setPreview(activity)
                  setPreviewTab('game')
                }}
                onEdit={(activity) => {
                  setEditing(activity)
                  setDraft({})
                }}
                onQuestions={(activity) => setQuestionsOf(activity.activityId)}
              />
            ),
          },
          {
            key: 'report',
            label: 'Kết quả',
            children: summary.status === 'DRAFT' ? <Empty description="Công bố để học sinh bắt đầu." /> : <LearningPathReportPanel pathId={pathId} />,
          },
        ]}
      />

      <Modal
        open={Boolean(preview)}
        title={preview ? `${kindLabel[preview.kind]}: ${preview.title}` : ''}
        footer={null}
        width={1100}
        destroyOnHidden
        onCancel={() => setPreview(null)}
      >
        {preview && (
          <Tabs
            activeKey={previewTab}
            onChange={(key) => setPreviewTab(key as 'content' | 'game')}
            items={[
              {
                key: 'game',
                label: 'Học sinh sẽ thấy',
                children: <ActivityGamePreview key={preview.activityId} activity={preview} onClose={() => setPreview(null)} />,
              },
              { key: 'content', label: 'Nội dung & đáp án', children: <ActivityContentPreview activity={preview} /> },
            ]}
          />
        )}
      </Modal>

      <TeacherActivityQuestions pathId={pathId} activity={questionsActivity} onClose={() => setQuestionsOf(null)} />

      <Modal
        open={checklistOpen}
        title="Kiểm tra trước khi công bố"
        width={680}
        onCancel={() => setChecklistOpen(false)}
        footer={
          <div className="lp-live-actions">
            <Button onClick={() => setChecklistOpen(false)}>Đóng</Button>
            {gaps.length > 0 && (
              <Button
                disabled={busy}
                loading={busy && action.variables === 'publishAsIs'}
                onClick={async () => {
                  if (await run('publishAsIs')) setChecklistOpen(false)
                }}
              >
                Công bố với câu hiện có
              </Button>
            )}
            {missing > 0 && (
              <Button icon={<DatabaseOutlined />} loading={busy && action.variables === 'bank'} disabled={busy} onClick={() => void run('bank')}>
                Bổ sung từ kho
              </Button>
            )}
            <Button
              type="primary"
              disabled={busy}
              loading={busy && action.variables === 'publish'}
              onClick={async () => {
                if (await run('publish')) setChecklistOpen(false)
              }}
            >
              {gaps.length > 0 ? 'Tự bổ sung và công bố' : 'Công bố'}
            </Button>
          </div>
        }
      >
        {gaps.length > 0 ? (
          <>
            <p className="lp-live-muted">
              Khi công bố, hệ thống tự bổ sung câu từ kho đề rồi nhờ AI sinh phần còn thiếu (có thể mất vài phút). Nhiệm vụ vẫn chưa có câu
              nào sẽ bị bỏ; nhiệm vụ còn thiếu sẽ được giao với số câu hiện có và bạn nhận cảnh báo. Chọn <b>Công bố với câu hiện có</b> để
              giao ngay, không bổ sung từ kho hay AI. Bạn cũng có thể tự xử lý trước:
            </p>
            <ul className="lp-live-checklist">
              {gaps.map(({ activity, reason }) => (
                <li key={activity.activityId}>
                  <WarningFilled className="lp-plan-warn" aria-hidden="true" />
                  <span className="lp-live-grow">
                    <b>{activity.title}</b>
                    <span className="lp-live-muted">
                      {' '}
                      · {kindLabel[activity.kind]} · {reason}
                    </span>
                  </span>
                  <Button
                    size="small"
                    onClick={() => {
                      setChecklistOpen(false)
                      setQuestionsOf(activity.activityId)
                    }}
                  >
                    Sửa câu hỏi
                  </Button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>Mọi nhiệm vụ đã đủ câu.</p>
        )}
        {dropped.length > 0 && (
          <Alert
            type="info"
            showIcon
            message={`${dropped.length} nhiệm vụ thẻ ghi nhớ / nối câu chưa có nội dung sẽ được bỏ khi công bố`}
            description={dropped.map((a) => a.title).join(' · ')}
          />
        )}
      </Modal>

      <Modal
        open={Boolean(published)}
        title="Đã công bố lộ trình"
        width={640}
        onCancel={() => setPublished(null)}
        footer={
          <Button type="primary" onClick={() => setPublished(null)}>
            Đã hiểu
          </Button>
        }
      >
        {published && (
          <div className="lp-live-form-section lp-publish-result">
            <Alert type="success" showIcon message="Học sinh đã nhận thông báo." description={publishSummary(published)} />
            {published.aiNote && <Alert type="info" showIcon message={published.aiNote} />}
            {published.warnings.length > 0 && (
              <Alert
                type="warning"
                showIcon
                message={`${published.warnings.length} nhiệm vụ được giao với ít câu hơn dự kiến`}
                description={
                  <ul>
                    {published.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                }
              />
            )}
            {published.droppedActivities.length > 0 && (
              <Alert
                type="warning"
                showIcon
                message={`Đã bỏ ${published.droppedActivities.length} nhiệm vụ không có nội dung`}
                description={published.droppedActivities.join(' · ')}
              />
            )}
          </div>
        )}
      </Modal>

      <TeacherKnowledgeCards
        open={cardsOpen}
        lessons={lessons}
        applying={busy && action.variables === 'cards'}
        onApply={editable ? () => run('cards') : undefined}
        onClose={() => setCardsOpen(false)}
      />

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
