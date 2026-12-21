import { useState } from 'react'
import { CalendarOutlined, ClockCircleOutlined, DeleteOutlined, FileTextOutlined, SendOutlined } from '@ant-design/icons'
import { App, Button, Checkbox, DatePicker, Empty, Input, Modal, Popconfirm, Select, Skeleton, Tag } from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useClassStudentOptions } from '@/features/classes'
import {
  useApplyTemplate,
  useDeleteTemplate,
  useLearningPathTemplates,
  useSaveAsTemplate,
} from '../../hooks/useLearningPathQueries'
import type { LearningPathTemplate } from '../../types/learningPathApi.types'
import { tomorrowIso, weekdayOptions } from '../../utils/learningPathPresentation'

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
      void message.success('Đã lưu vào kho lộ trình mẫu.')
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
      title={title('Lưu vào kho mẫu')}
      okText="Lưu vào kho"
      cancelText="Huỷ"
      confirmLoading={save.isPending}
      onOk={() => void submit()}
      onCancel={onClose}
      destroyOnClose
    >
      <div className="lp-live-form-section">
        <p className="lp-live-muted">
          Kho giữ nội dung của lộ trình (bài học, buổi, nhiệm vụ, câu hỏi). Học sinh, ngày học và kết quả không được lưu. Sau này bạn có thể giao lộ trình mẫu cho học sinh khác hoặc lớp khác cùng môn.
        </p>
        <label className="lp-live-field" htmlFor="lp-tpl-name">
          <span>Tên lộ trình mẫu</span>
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

/** "Kho lộ trình mẫu": the saved templates of the teacher for this class's subject, with "give to students". */
export function TemplateLibraryModal({ open, classId, onClose }: LibraryProps) {
  const { message } = App.useApp()
  const templates = useLearningPathTemplates(classId, open)
  const remove = useDeleteTemplate(classId)
  const [giving, setGiving] = useState<LearningPathTemplate | null>(null)

  async function removeTemplate(template: LearningPathTemplate) {
    try {
      await remove.mutateAsync(template.templateId)
      void message.success('Đã xoá lộ trình mẫu.')
    } catch (error) {
      void message.error(getApiErrorMessage(error, 'Không xoá được lộ trình mẫu.'))
    }
  }

  return (
    <>
      <Modal
        open={open}
        rootClassName="lp-modal lp-hero-modal"
        title={title('Kho lộ trình mẫu')}
        width={760}
        footer={null}
        onCancel={onClose}
        destroyOnClose
      >
        {templates.isLoading ? (
          <Skeleton active paragraph={{ rows: 4 }} />
        ) : templates.isError ? (
          <Empty description={getApiErrorMessage(templates.error, 'Không tải được kho lộ trình mẫu.')} />
        ) : (templates.data ?? []).length === 0 ? (
          <Empty description="Chưa có lộ trình mẫu. Mở một lộ trình, bấm ⋮ rồi chọn “Lưu vào kho mẫu”." />
        ) : (
          <ul className="lp-tpl-list">
            {(templates.data ?? []).map((template) => (
              <li key={template.templateId} className="lp-tpl-item">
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
                  <div className="lp-tpl-stages">
                    {template.stageTitles.slice(0, 4).map((stage) => (
                      <Tag key={stage}>{stage}</Tag>
                    ))}
                    {template.stageTitles.length > 4 && <Tag>+{template.stageTitles.length - 4}</Tag>}
                  </div>
                </div>
                <div className="lp-tpl-actions">
                  <Button type="primary" icon={<SendOutlined />} onClick={() => setGiving(template)}>
                    Giao cho học sinh
                  </Button>
                  <Popconfirm
                    title="Xoá lộ trình mẫu này?"
                    description="Các lộ trình đã giao từ mẫu này không bị ảnh hưởng."
                    okText="Xoá"
                    cancelText="Huỷ"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => void removeTemplate(template)}
                  >
                    <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Xoá mẫu ${template.name}`} />
                  </Popconfirm>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Modal>
      <GiveTemplateModal template={giving} classId={classId} onClose={() => setGiving(null)} />
    </>
  )
}

interface GiveProps {
  template: LearningPathTemplate | null
  classId: string
  onClose: () => void
}

/** Picks the students and the start date, then creates one draft path per student. */
function GiveTemplateModal({ template, classId, onClose }: GiveProps) {
  const { message } = App.useApp()
  const students = useClassStudentOptions(template ? classId : undefined)
  const apply = useApplyTemplate(classId)
  const [studentIds, setStudentIds] = useState<string[]>([])
  const [startDate, setStartDate] = useState<Dayjs>(dayjs(tomorrowIso()))
  const [weekdays, setWeekdays] = useState<number[] | null>(null)
  const days = weekdays ?? template?.weekdays ?? []

  function close() {
    setStudentIds([])
    setWeekdays(null)
    onClose()
  }

  async function submit() {
    if (!template) return
    let done = 0
    const failed: string[] = []
    for (const studentId of studentIds) {
      try {
        await apply.mutateAsync({
          templateId: template.templateId,
          studentId,
          payload: { startDate: startDate.format('YYYY-MM-DD'), weekdays: [...days].sort((a, b) => a - b) },
        })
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
      title={title('Giao lộ trình mẫu')}
      okText={studentIds.length > 1 ? `Tạo ${studentIds.length} lộ trình` : 'Tạo lộ trình'}
      cancelText="Huỷ"
      okButtonProps={{ disabled: studentIds.length === 0 || days.length === 0 }}
      confirmLoading={apply.isPending}
      onOk={() => void submit()}
      onCancel={close}
      destroyOnClose
    >
      {template && (
        <div className="lp-live-form-section">
          <p>
            <b>{template.name}</b> · {template.sessionCount} buổi, {template.activityCount} nhiệm vụ. Lộ trình mới ở trạng thái nháp, bạn xem lại rồi công bố cho học sinh.
          </p>
          <label className="lp-live-field" htmlFor="lp-give-students">
            <span>Học sinh</span>
            <Select
              id="lp-give-students"
              mode="multiple"
              allowClear
              showSearch
              optionFilterProp="label"
              loading={students.isLoading}
              placeholder="Chọn học sinh trong lớp"
              value={studentIds}
              onChange={setStudentIds}
              options={(students.data ?? []).map((s) => ({ value: s.studentId, label: s.fullName }))}
            />
          </label>
          <label className="lp-live-field" htmlFor="lp-give-start">
            <span>Ngày bắt đầu</span>
            <DatePicker id="lp-give-start" value={startDate} format="DD/MM/YYYY" allowClear={false} onChange={(v) => v && setStartDate(v)} />
          </label>
          <div className="lp-live-field">
            <span>Học vào các ngày</span>
            <Checkbox.Group
              options={weekdayOptions.map((o) => ({ label: o.label, value: o.value }))}
              value={days}
              onChange={(values) => setWeekdays(values as number[])}
            />
          </div>
        </div>
      )}
    </Modal>
  )
}
