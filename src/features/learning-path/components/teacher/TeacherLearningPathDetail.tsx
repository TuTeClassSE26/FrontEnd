import { useState } from 'react'
import {
  ArrowLeftOutlined,
  BarChartOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  CheckCircleFilled,
  StarFilled,
  DatabaseOutlined,
  EditOutlined,
  ExclamationCircleOutlined,
  LineChartOutlined,
  DeleteOutlined,
  EyeInvisibleOutlined,
  FolderOpenOutlined,
  MoreOutlined,
  SaveOutlined,
  WarningFilled,
} from '@ant-design/icons'
import { Alert, App, Avatar, Button, Dropdown, Empty, InputNumber, Input, Modal, Progress, Segmented, Skeleton, Tabs, Tooltip } from 'antd'
import type { MenuProps } from 'antd'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import {
  useActivityEdit,
  useDeleteLearningPath,
  useTeacherLearningPath,
  useTeacherPathAction,
  type TeacherPathAction,
  type TeacherPathActionResult,
} from '../../hooks/useLearningPathQueries'
import type { LearningActivity, LearningPathDetail, PublishResult, UpdateActivityPayload } from '../../types/learningPathApi.types'
import {
  allActivities,
  emptyPractice,
  formatShortDate,
  groupGapsByStage,
  kindLabel,
  pathStatusLabel,
  publishGaps,
  questionsWithoutHints,
  totalMissing,
  weekdaysText,
} from '../../utils/learningPathPresentation'
import { assignLiveGames } from '../../utils/liveExtraGames'
import { ActivityContentPreview } from '../shared/ActivityContentPreview'
import { LearningPathReportPanel } from '../shared/LearningPathReportPanel'
import { ActivityGamePreview } from './ActivityGamePreview'
import { TeacherActivityItems } from './TeacherActivityItems'
import { TeacherActivityQuestions } from './TeacherActivityQuestions'
import { TeacherKnowledgeCards, type CardLessonOption } from './TeacherKnowledgeCards'
import { SaveTemplateModal, TemplateLibraryModal } from './TeacherLearningPathTemplates'
import { TeacherLearningPathPlan, type PlanMode } from './TeacherLearningPathPlan'
import { TeacherLearningPathReview } from './TeacherLearningPathReview'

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
  /** Shown in the header when the caller knows the student (the list does). */
  student?: { name: string; avatarUrl?: string; completedStages: number; totalStages: number }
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
  archive: { done: 'Đã ẩn lộ trình.', fail: 'Không ẩn được lộ trình.' },
}

export function TeacherLearningPathDetail({ pathId, classId, studentId, student, onBack }: Props) {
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
  const [saveTemplateOpen, setSaveTemplateOpen] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [published, setPublished] = useState<PublishResult | null>(null)
  const [confirm, setConfirm] = useState<'archive' | 'delete' | null>(null)
  // A draft with gaps opens in the review first; 'closed' = the teacher finished it or chose to do it later.
  const [review, setReview] = useState<'auto' | 'open' | 'closed'>('auto')

  async function run(kind: TeacherPathAction): Promise<TeacherPathActionResult | null> {
    try {
      const result = await action.mutateAsync(kind)
      if ((kind === 'publish' || kind === 'publishAsIs') && result.publish) {
        // The teacher reads what was filled in and what still went out short before moving on.
        setPublished(result.publish)
        return result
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
      return result
    } catch (error) {
      message.error(getApiErrorMessage(error, actionText[kind].fail))
      return null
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

  const { summary } = detail.data
  const editable = summary.status === 'DRAFT' || summary.status === 'PUBLISHED'
  // Draft: only editing makes sense; finished paths: only tracking; a running path switches between both.
  const mode: PlanMode = summary.status === 'DRAFT' ? 'edit' : summary.status === 'PUBLISHED' ? (chosenMode ?? 'track') : 'track'
  const inEdit = mode === 'edit' && editable
  const missing = totalMissing(detail.data)
  const gaps = publishGaps(detail.data)
  const dropped = emptyPractice(detail.data)
  const lessons = cardLessons(detail.data)
  const busy = action.isPending
  const managed = questionsOf ? (allActivities(detail.data).find((a) => a.activityId === questionsOf) ?? null) : null
  // Flashcard and matching tasks have cards / pairs instead of questions: they open their own editor.
  const itemsActivity = managed && (managed.kind === 'FLASHCARD' || managed.kind === 'MATCHING') ? managed : null
  const questionsActivity = itemsActivity ? null : managed
  const itemsLessonId =
    itemsActivity
      ? (detail.data.stages.find((s) => s.sessions.some((se) => se.activities.some((a) => a.activityId === itemsActivity.activityId)))
          ?.curriculumNodeId ?? null)
      : null
  const isDraft = summary.status === 'DRAFT'
  // The review serves a new draft and a running path being edited (the API only touches what the student has not started).
  const canReview = isDraft || (summary.status === 'PUBLISHED' && inEdit)
  const needsReview = gaps.length > 0 || dropped.length > 0 || questionsWithoutHints(detail.data) > 0
  // Decided once, when the draft first loads: open the review only if there is something to fix. Later edits do not reopen it.
  if (review === 'auto') setReview(isDraft && needsReview ? 'open' : 'closed')

  function publish() {
    if (gaps.length > 0 || dropped.length > 0) setChecklistOpen(true)
    else void run('publish')
  }

  // Hide, template and delete all live in the "more" menu so none of them is one click away.
  const canArchive = summary.status === 'PUBLISHED' || summary.status === 'COMPLETED'
  const canDelete = summary.status === 'DRAFT' || summary.status === 'ARCHIVED'
  const moreItems: NonNullable<MenuProps['items']> = [
    ...(canReview ? [{ key: 'review', label: 'Rà soát lại' }] : []),
    ...(lessons.length > 0 ? [{ key: 'cards', label: 'Kho thẻ kiến thức' }] : []),
    ...(canReview || lessons.length > 0 ? [{ type: 'divider' as const }] : []),
    { key: 'saveTemplate', icon: <SaveOutlined />, label: 'Lưu vào kho mẫu' },
    { key: 'library', icon: <FolderOpenOutlined />, label: 'Kho lộ trình mẫu' },
    ...(canArchive || canDelete ? [{ type: 'divider' as const }] : []),
    ...(canArchive ? [{ key: 'archive', icon: <EyeInvisibleOutlined />, label: 'Ẩn lộ trình' }] : []),
    ...(canDelete ? [{ key: 'delete', icon: <DeleteOutlined />, danger: true, label: 'Xoá lộ trình' }] : []),
  ]
  const gapGroups = groupGapsByStage(detail.data, gaps)
  const assignedGames = assignLiveGames(detail.data)
  function onMoreItem(key: string) {
    if (key === 'review') setReview('open')
    else if (key === 'cards') setCardsOpen(true)
    else if (key === 'saveTemplate') setSaveTemplateOpen(true)
    else if (key === 'library') setLibraryOpen(true)
    else if (key === 'archive') setConfirm('archive')
    else if (key === 'delete') setConfirm('delete')
  }

  if (review === 'open' && canReview) {
    return (
      <div className="lp-live-detail lp-review-page">
        <div className="lp-live-row">
          <Button type="link" icon={<ArrowLeftOutlined />} onClick={onBack} className="lp-live-back">
            Danh sách lộ trình
          </Button>
          <Button type="link" disabled={busy} onClick={() => setReview('closed')}>
            Để sau
          </Button>
        </div>
        <div className="lp-mgr-stack">
          <h3>Rà soát lộ trình</h3>
          <span className="lp-live-muted">{summary.title}</span>
        </div>
        <TeacherLearningPathReview detail={detail.data} busy={busy} canUseCards={lessons.length > 0} onRun={run} onFinish={() => setReview('closed')} />
      </div>
    )
  }

  const toolbar = (
    <div className="lp-live-toolbar">
      {isDraft && (
        <Tooltip title="Trước khi giao, hệ thống tự lấy thẻ từ kho thẻ, bổ sung câu từ kho đề rồi nhờ AI sinh phần còn thiếu.">
          <Button type="primary" loading={busy && action.variables === 'publish'} disabled={busy} onClick={publish}>
            Công bố cho học sinh
          </Button>
        </Tooltip>
      )}
      {moreItems.length > 0 && (
        <Dropdown trigger={['click']} disabled={busy || remove.isPending} menu={{ items: moreItems, onClick: ({ key }) => onMoreItem(key) }}>
          <Button icon={<MoreOutlined />} aria-label="Thao tác khác" />
        </Dropdown>
      )}
    </div>
  )

  return (
    <div className="lp-live-detail">
      <Button type="link" icon={<ArrowLeftOutlined />} onClick={onBack} className="lp-live-back">
        Danh sách lộ trình
      </Button>

      <header className="lp-live-detail-head">
        <section className="lp-dh-card">
          <div className="lp-dh-top">
            {student && (
              <Avatar size={64} src={student.avatarUrl} className="lp-dh-avatar">
                {student.name.trim().slice(0, 1).toUpperCase()}
              </Avatar>
            )}
            <div className="lp-dh-main">
              <h3>{summary.title}</h3>
              <span className="lp-dh-pills">
                <span className="lp-dh-pill lp-dh-pill--status"><CheckCircleFilled /> {pathStatusLabel[summary.status]}</span>
                <span className="lp-dh-pill lp-dh-pill--tier"><BarChartOutlined /> Học lực: {summary.learnerTierLabel}</span>
                {summary.hasPreTest && <span className="lp-dh-pill lp-dh-pill--test"><StarFilled /> Có kiểm tra đầu vào</span>}
                {summary.advancedTests && (
                  <Tooltip title="Bài đầu vào và tổng kết dùng ma trận khó hơn (10% Nhận biết, 30% Thông hiểu, 60% Vận dụng) để thấy tiến bộ của học sinh khá giỏi.">
                    <span className="lp-dh-pill lp-dh-pill--adv">Lộ trình nâng cao</span>
                  </Tooltip>
                )}
              </span>
            </div>
          </div>
          <span className="lp-dh-meta">
            <span><CalendarOutlined /> {formatShortDate(summary.startDate)} – {summary.endDate ? formatShortDate(summary.endDate) : '—'}</span>
            <span><ClockCircleOutlined /> {summary.weeks} tuần</span>
            <span><CalendarOutlined /> {weekdaysText(summary.weekdays)}</span>
            <span><ClockCircleOutlined /> {summary.sessionMinutes} phút/buổi</span>
          </span>
        </section>
        <aside className="lp-dh-progress" aria-label="Tiến độ">
          <span className="lp-dh-progress-label">Tiến độ</span>
          {summary.status === 'DRAFT' ? (
            <b className="lp-dh-progress-draft">Chưa công bố</b>
          ) : (
            <>
              <b className="lp-dh-progress-value">{Math.round(summary.progressPercent)}%</b>
              <Progress percent={Math.round(summary.progressPercent)} size="small" showInfo={false} className="lp-live-progress" />
              <span className="lp-dh-progress-note">
                {summary.completedActivities} / {summary.totalActivities} hoạt động
                {student && student.totalStages > 0 ? ` · Chặng ${Math.min(student.completedStages + 1, student.totalStages)}/${student.totalStages}` : ''}
              </span>
            </>
          )}
        </aside>
      </header>

      {canReview && needsReview && (
        <div className="lp-live-notes">
          <Tooltip title={isDraft ? 'Không cần xử lý trước: khi công bố, hệ thống tự bổ sung từ kho đề rồi nhờ AI sinh phần còn thiếu.' : 'Chỉ bổ sung cho nhiệm vụ học sinh chưa làm.'}>
            <button type="button" className="lp-live-note lp-live-note--warn" onClick={() => setReview('open')}>
              <ExclamationCircleOutlined />{' '}
              {gaps.length > 0 ? `${gaps.length} nhiệm vụ còn thiếu câu hỏi` : 'Còn thẻ hoặc gợi ý chưa bổ sung'} · <b>Rà soát</b>
            </button>
          </Tooltip>
        </div>
      )}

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
              ? 'Học sinh đang ở đâu và điểm từng nhiệm vụ.'
              : 'Chỉ sửa được nhiệm vụ chưa làm.'}
          </span>
        </div>
      )}

      <Modal
        open={confirm !== null}
        rootClassName="lp-modal"
        title={confirm === 'archive' ? 'Ẩn lộ trình?' : 'Xoá lộ trình?'}
        okText={confirm === 'archive' ? 'Ẩn lộ trình' : 'Xoá'}
        okButtonProps={{ danger: confirm === 'delete' }}
        cancelText="Huỷ"
        confirmLoading={busy || remove.isPending}
        onCancel={() => setConfirm(null)}
        onOk={async () => {
          if (confirm === 'archive') await run('archive')
          else await removePath()
          setConfirm(null)
        }}
      >
        {confirm === 'archive'
          ? 'Học sinh sẽ không còn thấy lộ trình này. Kết quả đã làm vẫn được giữ. Muốn dùng lại nội dung cho học sinh khác, hãy dùng “Lưu vào kho mẫu”.'
          : 'Lộ trình bị xoá hẳn, không khôi phục được.'}
      </Modal>

      <Tabs
        tabBarExtraContent={{ right: toolbar }}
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
        rootClassName="lp-modal lp-preview-modal lp-hero-modal"
        title={
          preview ? (
            <span className="lp-detail-title">
              <img src="/assets/learning-path/roadmap-icon.svg" alt="" width={40} height={40} />
              <span className="lp-pv-title">{`${kindLabel[preview.kind]}: ${preview.title}`}</span>
            </span>
          ) : (
            ''
          )
        }
        footer={null}
        styles={{ body: { maxHeight: 'calc(100vh - 150px)', overflowY: 'auto' } }}
        style={{ top: 24 }}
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
                children: (
                  <ActivityGamePreview
                    key={preview.activityId}
                    activity={preview}
                    assignedGame={assignedGames.get(preview.activityId)}
                    onClose={() => setPreview(null)}
                  />
                ),
              },
              { key: 'content', label: 'Nội dung & đáp án', children: <ActivityContentPreview activity={preview} /> },
            ]}
          />
        )}
      </Modal>

      <TeacherActivityQuestions pathId={pathId} activity={questionsActivity} onClose={() => setQuestionsOf(null)} />
      <TeacherActivityItems pathId={pathId} activity={itemsActivity} lessonNodeId={itemsLessonId} onClose={() => setQuestionsOf(null)} />

      <Modal
        open={checklistOpen}
        rootClassName="lp-modal"
        title="Kiểm tra trước khi công bố"
        width={760}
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
              <b>Tự bổ sung và công bố</b>: lấy câu từ kho đề rồi nhờ AI sinh phần còn thiếu (có thể mất vài phút); nhiệm vụ vẫn trống sẽ bị
              bỏ. <b>Công bố với câu hiện có</b>: giao ngay, không bổ sung. Hoặc tự sửa từng nhiệm vụ dưới đây.
            </p>
            <div className="lp-gap-groups">
              {gapGroups.map((group) => (
                <section key={group.stageId} className="lp-gap-group" aria-label={group.title}>
                  <h4>
                    <WarningFilled className="lp-plan-warn" aria-hidden="true" /> {group.title}
                    <span className="lp-live-muted">
                      {' '}
                      · {group.gaps.length} nhiệm vụ{group.missing > 0 ? ` · thiếu ${group.missing} câu` : ''}
                    </span>
                  </h4>
                  <ul className="lp-gap-list">
                    {group.gaps.map(({ activity, reason }) => (
                      <li key={activity.activityId}>
                        <span className="lp-live-grow">
                          {/* The group already names the lesson: "Luyện Vận dụng: Bài 1" → "Luyện Vận dụng". */}
                          {activity.title.endsWith(`: ${group.title}`) ? activity.title.slice(0, -group.title.length - 2) : activity.title}
                          <span className="lp-live-muted">
                            {' '}
                            · {kindLabel[activity.kind]} · {reason}
                          </span>
                        </span>
                        <Button
                          size="small"
                          type="link"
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
                </section>
              ))}
            </div>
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
        rootClassName="lp-modal"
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

      <SaveTemplateModal
        open={saveTemplateOpen}
        pathId={pathId}
        pathTitle={summary.title}
        classId={classId}
        onClose={() => setSaveTemplateOpen(false)}
      />
      <TemplateLibraryModal open={libraryOpen} classId={classId} onClose={() => setLibraryOpen(false)} />

      <TeacherKnowledgeCards
        open={cardsOpen}
        lessons={lessons}
        applying={busy && action.variables === 'cards'}
        onApply={editable ? async () => (await run('cards')) !== null : undefined}
        onClose={() => setCardsOpen(false)}
      />

      <Modal
        open={Boolean(editing)}
        rootClassName="lp-modal"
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
