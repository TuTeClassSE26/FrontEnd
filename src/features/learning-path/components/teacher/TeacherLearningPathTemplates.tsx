import { useState } from 'react'
import { CalendarOutlined, ClockCircleOutlined, DeleteOutlined, EditOutlined, FileTextOutlined, MoreOutlined, SearchOutlined, SendOutlined, StarFilled } from '@ant-design/icons'
import { App, Button, Checkbox, DatePicker, Dropdown, Empty, Input, Modal, Skeleton, Tabs } from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useClassStudentOptions } from '@/features/classes'
import {
  useApplyTemplate,
  useDeleteTemplate,
  useLearningPathTemplateDetail,
  useLearningPathTemplates,
  useRenameTemplate,
  useSaveAsTemplate,
  useTeacherPathAction,
} from '../../hooks/useLearningPathQueries'
import type { LearningActivity, LearningPathTemplate } from '../../types/learningPathApi.types'
import { assignLiveGames } from '../../utils/liveExtraGames'
import { weekdaysText } from '../../utils/learningPathPresentation'
import type { TeacherPathAction, TeacherPathActionResult } from '../../hooks/useLearningPathQueries'
import { ActivityContentPreview } from '../shared/ActivityContentPreview'
import { ActivityGamePreview } from './ActivityGamePreview'
import { TeacherActivityEditors } from './TeacherActivityEditors'
import { cardLessons } from './TeacherLearningPathDetail'
import { TeacherKnowledgeCards } from './TeacherKnowledgeCards'
import { TeacherLearningPathPlan } from './TeacherLearningPathPlan'
import { TeacherLearningPathReview } from './TeacherLearningPathReview'

const title = (text: string) => (
  <span className="lp-detail-title">
    <img src="/assets/learning-path/roadmap-icon.svg" alt="" width={40} height={40} /> {text}
  </span>
)

interface SaveProps {
  open: boolean
  pathId: string
  pathTitle: string
  classId: string
  onClose: () => void
}

/** "Lưu vào kho mẫu": keeps the path's content for other students and classes. */
export function SaveTemplateModal({ open, pathId, pathTitle, classId, onClose }: SaveProps) {
  const { message } = App.useApp()
  const save = useSaveAsTemplate(classId)
  const [name, setName] = useState('')

  async function submit() {
    try {
      await save.mutateAsync({ id: pathId, payload: { name: name.trim() || pathTitle } })
      void message.success('Đã lưu vào kho lộ trình.')
      setName('')
      onClose()
    } catch (error) {
      void message.error(getApiErrorMessage(error, 'Không lưu được vào kho.'))
    }
  }

  return (
    <Modal
      open={open}
      rootClassName="lp-modal lp-hero-modal"
      title={title('Lưu vào kho lộ trình')}
      okText="Lưu vào kho"
      cancelText="Huỷ"
      confirmLoading={save.isPending}
      onOk={() => void submit()}
      onCancel={onClose}
      destroyOnClose
    >
      <div className="lp-live-form-section">
        <p className="lp-live-muted">
          Kho lộ trình giữ nội dung của lộ trình (bài học, buổi, nhiệm vụ, câu hỏi). Học sinh, ngày học và kết quả không được lưu. Sau này bạn có thể giao lộ trình mẫu cho học sinh khác hoặc lớp khác cùng môn.
        </p>
        <label className="lp-live-field" htmlFor="lp-tpl-name">
          <span>Tên lộ trình</span>
          <Input id="lp-tpl-name" value={name} maxLength={200} placeholder={pathTitle} onChange={(e) => setName(e.target.value)} />
        </label>
      </div>
    </Modal>
  )
}

interface LibraryProps {
  open: boolean
  classId: string
  onClose: () => void
}

/** "Kho lộ trình mẫu": the saved templates of the teacher for this class's subject and grade. */
export function TemplateLibraryModal({ open, classId, onClose }: LibraryProps) {
  const templates = useLearningPathTemplates(classId, open)
  const [giving, setGiving] = useState<LearningPathTemplate | null>(null)
  const [viewing, setViewing] = useState<LearningPathTemplate | null>(null)

  return (
    <>
      <Modal
        open={open}
        rootClassName="lp-modal lp-hero-modal"
        title={title('Kho lộ trình')}
        width={760}
        footer={null}
        onCancel={onClose}
        destroyOnClose
      >
        {templates.isLoading ? (
          <Skeleton active paragraph={{ rows: 4 }} />
        ) : templates.isError ? (
          <Empty description={getApiErrorMessage(templates.error, 'Không tải được kho lộ trình.')} />
        ) : (templates.data ?? []).length === 0 ? (
          <Empty description="Chưa có lộ trình mẫu" />
        ) : (
          <ul className="lp-tpl-list">
            {(templates.data ?? []).map((template) => (
              <li key={template.templateId}>
                <div
                  className="lp-tpl-item"
                  role="button"
                  tabIndex={0}
                  aria-label={`Xem lộ trình mẫu ${template.name}`}
                  onClick={() => setViewing(template)}
                  onKeyDown={(event) => {
                    if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                      event.preventDefault()
                      setViewing(template)
                    }
                  }}
                >
                  <div className="lp-tpl-main">
                    <b className="lp-tpl-name" title={template.name}>
                      <FileTextOutlined /> {template.name}
                    </b>
                    <div className="lp-tpl-meta">
                      <span><CalendarOutlined /> {template.weeks} tuần · {template.sessionCount} buổi</span>
                      <span><ClockCircleOutlined /> {template.sessionMinutes} phút/buổi</span>
                      <span>{template.stageCount} bài · {template.activityCount} nhiệm vụ</span>
                      <span>Lưu {new Date(template.createdAt).toLocaleDateString('vi-VN')}</span>
                    </div>
                  </div>
                  <div className="lp-tpl-actions">
                    <Button
                      type="primary"
                      icon={<SendOutlined />}
                      onClick={(event) => {
                        event.stopPropagation()
                        setGiving(template)
                      }}
                    >
                      Giao cho học sinh
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Modal>
      <TemplateDetailModal template={viewing} classId={classId} onGive={(template) => setGiving(template)} onClose={() => setViewing(null)} />
      <GiveTemplateModal template={giving} classId={classId} onClose={() => setGiving(null)} />
    </>
  )
}

interface DetailProps {
  template: LearningPathTemplate | null
  classId: string
  onGive: (template: LearningPathTemplate) => void
  onClose: () => void
}

/** "Chi tiết lộ trình" of a template: the same plan view as any path, read only (nothing to edit or track). */
function TemplateDetailModal({ template, classId, onGive, onClose }: DetailProps) {
  const { message } = App.useApp()
  const rename = useRenameTemplate(classId)
  const remove = useDeleteTemplate(classId)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const detail = useLearningPathTemplateDetail(template?.templateId ?? null)
  const [preview, setPreview] = useState<LearningActivity | null>(null)
  const [editing, setEditing] = useState<LearningActivity | null>(null)
  const [managedId, setManagedId] = useState<string | null>(null)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [cardsOpen, setCardsOpen] = useState(false)
  const action = useTeacherPathAction(detail.data?.summary.learningPathId ?? '', classId, '', template?.templateId)
  const [previewTab, setPreviewTab] = useState<'content' | 'game'>('game')
  const summary = detail.data?.summary
  const assignedGames = detail.data ? assignLiveGames(detail.data) : new Map()

  /** Review / card actions of the path, run on the template; the message says what happened. */
  async function run(kind: TeacherPathAction): Promise<TeacherPathActionResult | null> {
    try {
      const result = await action.mutateAsync(kind)
      const text: Partial<Record<TeacherPathAction, string>> = {
        enrich: 'Đã bổ sung thẻ ghi nhớ và nối cặp bằng AI.',
        hints: 'Đã bổ sung gợi ý.',
        fill: 'Đã bổ sung câu hỏi bằng AI.',
        bank: 'Đã bổ sung câu hỏi từ ngân hàng.',
        cards: 'Đã dựng lại nhiệm vụ từ kho thẻ kiến thức.',
      }
      void message.success(text[kind] ?? 'Đã xong.')
      return result
    } catch (error) {
      void message.error(getApiErrorMessage(error, 'Không thực hiện được.'))
      return null
    }
  }

  return (
    <>
      <Modal
        open={Boolean(template)}
        width={1120}
        style={{ top: 24 }}
        styles={{ body: { maxHeight: 'calc(100vh - 150px)', overflowY: 'auto' } }}
        zIndex={1300}
        footer={null}
        destroyOnClose
        rootClassName="lp-detail-modal lp-hero-modal"
        title={title('Chi tiết lộ trình')}
        onCancel={onClose}
      >
        {detail.isLoading ? (
          <Skeleton active paragraph={{ rows: 6 }} />
        ) : detail.isError || !detail.data || !summary || !template ? (
          <Empty description={getApiErrorMessage(detail.error, 'Không tải được lộ trình mẫu.')} />
        ) : (
          <div className="lp-live">
            <div className="lp-live-detail">
              <header className="lp-live-detail-head lp-live-detail-head--single">
                <section className="lp-dh-card">
                  <div className="lp-dh-top">
                    <div className="lp-dh-main">
                      <h3>{summary.title}</h3>
                      <span className="lp-dh-pills">
                        <span className="lp-dh-pill lp-dh-pill--status"><FileTextOutlined /> Lộ trình mẫu</span>
                        {summary.hasPreTest && <span className="lp-dh-pill lp-dh-pill--test"><StarFilled /> Có kiểm tra đầu vào</span>}
                        {summary.advancedTests && <span className="lp-dh-pill lp-dh-pill--adv">Lộ trình nâng cao</span>}
                      </span>
                    </div>
                    <div className="lp-live-toolbar">
                      <Button type="primary" icon={<SendOutlined />} onClick={() => onGive(template)}>
                        Giao cho học sinh
                      </Button>
                      <Dropdown
                        trigger={['click']}
                        menu={{
                          items: [
                            { key: 'review', label: 'Rà soát lại' },
                            ...(cardLessons(detail.data).length > 0 ? [{ key: 'cards', label: 'Kho thẻ kiến thức' }] : []),
                            { type: 'divider' },
                            { key: 'rename', icon: <EditOutlined />, label: 'Đổi tên' },
                            { type: 'divider' },
                            { key: 'delete', icon: <DeleteOutlined />, danger: true, label: 'Xoá khỏi kho' },
                          ],
                          onClick: ({ key }) => {
                            if (key === 'review') setReviewOpen(true)
                            else if (key === 'cards') setCardsOpen(true)
                            else if (key === 'rename') setRenaming(summary.title)
                            else setConfirmDelete(true)
                          },
                        }}
                      >
                        <Button icon={<MoreOutlined />} aria-label="Thao tác khác" />
                      </Dropdown>
                    </div>
                  </div>
                  <span className="lp-dh-meta">
                    <span><ClockCircleOutlined /> {summary.weeks} tuần</span>
                    <span><CalendarOutlined /> {weekdaysText(summary.weekdays)}</span>
                    <span><ClockCircleOutlined /> {summary.sessionMinutes} phút/buổi</span>
                    <span>{template.stageCount} bài · {template.activityCount} nhiệm vụ</span>
                  </span>
                </section>
              </header>
              <TeacherLearningPathPlan
                detail={detail.data}
                mode="edit"
                hideDates
                onPreview={(activity) => {
                  setPreview(activity)
                  setPreviewTab('game')
                }}
                onEdit={setEditing}
                onQuestions={(activity) => setManagedId(activity.activityId)}
              />
            </div>
          </div>
        )}
      </Modal>

      {detail.data && template && (
        <Modal
          open={reviewOpen}
          rootClassName="lp-modal"
          zIndex={1500}
          title="Rà soát lộ trình mẫu"
          width={720}
          footer={null}
          destroyOnClose
          onCancel={() => setReviewOpen(false)}
        >
          <TeacherLearningPathReview
            detail={detail.data}
            busy={action.isPending}
            canUseCards={cardLessons(detail.data).length > 0}
            onRun={run}
            onFinish={() => setReviewOpen(false)}
          />
        </Modal>
      )}

      {detail.data && template && (
        <TeacherKnowledgeCards
          open={cardsOpen}
          lessons={cardLessons(detail.data)}
          applying={action.isPending && action.variables === 'cards'}
          onApply={async () => (await run('cards')) !== null}
          onClose={() => setCardsOpen(false)}
        />
      )}

      {detail.data && template && (
        <TeacherActivityEditors
          detail={detail.data}
          pathId={detail.data.summary.learningPathId}
          templateId={template.templateId}
          editing={editing}
          onCloseEdit={() => setEditing(null)}
          managedId={managedId}
          onCloseManaged={() => setManagedId(null)}
        />
      )}

      <Modal
        open={renaming !== null}
        rootClassName="lp-modal"
        zIndex={1500}
        title="Đổi tên lộ trình"
        okText="Lưu"
        cancelText="Huỷ"
        okButtonProps={{ disabled: !renaming?.trim() }}
        confirmLoading={rename.isPending}
        onCancel={() => setRenaming(null)}
        onOk={async () => {
          if (!template || !renaming?.trim()) return
          try {
            await rename.mutateAsync({ templateId: template.templateId, name: renaming.trim() })
            setRenaming(null)
          } catch (error) {
            void message.error(getApiErrorMessage(error, 'Không đổi được tên.'))
          }
        }}
      >
        <Input value={renaming ?? ''} maxLength={200} aria-label="Tên lộ trình" onChange={(e) => setRenaming(e.target.value)} />
      </Modal>

      <Modal
        open={confirmDelete}
        rootClassName="lp-modal"
        zIndex={1500}
        title="Xoá lộ trình khỏi kho?"
        okText="Xoá"
        okButtonProps={{ danger: true }}
        cancelText="Huỷ"
        confirmLoading={remove.isPending}
        onCancel={() => setConfirmDelete(false)}
        onOk={async () => {
          if (!template) return
          try {
            await remove.mutateAsync(template.templateId)
            void message.success('Đã xoá khỏi kho lộ trình.')
            setConfirmDelete(false)
            onClose()
          } catch (error) {
            void message.error(getApiErrorMessage(error, 'Không xoá được.'))
          }
        }}
      >
        Các lộ trình đã giao từ mẫu này không bị ảnh hưởng.
      </Modal>

      <Modal
        open={Boolean(preview)}
        rootClassName="lp-modal lp-preview-modal lp-hero-modal"
        title={null}
        footer={null}
        styles={{ body: { maxHeight: 'calc(100vh - 56px)', overflowY: 'auto' } }}
        style={{ top: 16 }}
        width={1100}
        zIndex={1400}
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
    </>
  )
}

interface GiveProps {
  template: LearningPathTemplate | null
  classId: string
  onClose: () => void
}

/** Picks the students and the start date, then creates one draft path per student. The weekdays come from the template. */
function GiveTemplateModal({ template, classId, onClose }: GiveProps) {
  const { message } = App.useApp()
  const students = useClassStudentOptions(template ? classId : undefined)
  const apply = useApplyTemplate(classId)
  const [studentIds, setStudentIds] = useState<string[]>([])
  const [startDate, setStartDate] = useState<Dayjs | null>(null)
  const [search, setSearch] = useState('')
  const all = students.data ?? []
  const shown = all.filter((s) => s.fullName.toLowerCase().includes(search.trim().toLowerCase()))
  const allShownPicked = shown.length > 0 && shown.every((s) => studentIds.includes(s.studentId))

  function close() {
    setStudentIds([])
    setStartDate(null)
    setSearch('')
    onClose()
  }

  function toggleShown(checked: boolean) {
    const shownIds = shown.map((s) => s.studentId)
    setStudentIds(checked ? [...new Set([...studentIds, ...shownIds])] : studentIds.filter((id) => !shownIds.includes(id)))
  }

  async function submit() {
    if (!template || !startDate) return
    let done = 0
    const failed: string[] = []
    for (const studentId of studentIds) {
      try {
        await apply.mutateAsync({ templateId: template.templateId, studentId, payload: { startDate: startDate.format('YYYY-MM-DD') } })
        done += 1
      } catch (error) {
        failed.push(getApiErrorMessage(error, 'không tạo được'))
      }
    }
    if (done > 0) void message.success(`Đã tạo ${done} lộ trình nháp từ mẫu. Xem ở danh sách lộ trình.`)
    if (failed.length > 0) void message.error(`${failed.length} học sinh chưa tạo được: ${failed[0]}`)
    if (failed.length === 0) close()
  }

  return (
    <Modal
      open={Boolean(template)}
      rootClassName="lp-modal lp-hero-modal"
      zIndex={1500}
      title={title('Giao lộ trình')}
      okText={studentIds.length > 1 ? `Tạo ${studentIds.length} lộ trình` : 'Tạo lộ trình'}
      cancelText="Huỷ"
      okButtonProps={{ disabled: studentIds.length === 0 || !startDate }}
      confirmLoading={apply.isPending}
      onOk={() => void submit()}
      onCancel={close}
      destroyOnClose
    >
      {template && (
        <div className="lp-live-form-section">
          <p>
            <b>{template.name}</b> · {template.sessionCount} buổi, {template.activityCount} nhiệm vụ, học vào {weekdaysText(template.weekdays)}. Lộ trình mới ở trạng thái nháp, bạn xem lại rồi công bố cho học sinh.
          </p>
          <div className="lp-live-field">
            <span>Học sinh {studentIds.length > 0 && <b>({studentIds.length} đã chọn)</b>}</span>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Tìm học sinh"
              aria-label="Tìm học sinh"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="lp-give-list">
              {students.isLoading ? (
                <Skeleton active paragraph={{ rows: 3 }} title={false} />
              ) : shown.length === 0 ? (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có học sinh" />
              ) : (
                <>
                  <Checkbox className="lp-give-all" checked={allShownPicked} onChange={(e) => toggleShown(e.target.checked)}>
                    Chọn tất cả ({shown.length})
                  </Checkbox>
                  {shown.map((s) => (
                    <Checkbox
                      key={s.studentId}
                      checked={studentIds.includes(s.studentId)}
                      onChange={(e) =>
                        setStudentIds(e.target.checked ? [...studentIds, s.studentId] : studentIds.filter((id) => id !== s.studentId))
                      }
                    >
                      {s.fullName}
                    </Checkbox>
                  ))}
                </>
              )}
            </div>
          </div>
          <label className="lp-live-field" htmlFor="lp-give-start">
            <span>Ngày bắt đầu</span>
            <DatePicker
              id="lp-give-start"
              value={startDate}
              format="DD/MM/YYYY"
              placeholder="Chọn ngày bắt đầu"
              disabledDate={(d) => d.isBefore(dayjs().startOf('day'))}
              onChange={setStartDate}
            />
          </label>
        </div>
      )}
    </Modal>
  )
}
