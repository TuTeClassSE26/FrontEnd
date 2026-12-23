import { useMemo } from 'react'
import { Collapse, Modal, Skeleton, Tag } from 'antd'
import { CheckOutlined, ClockCircleOutlined, StopOutlined } from '@ant-design/icons'
import type { Dayjs } from 'dayjs'
import type { ScheduleSessionDto } from '@/features/schedules'
import { statusPalette } from '@/shared/utils/chartTheme'
import { useDashboardClassSessions, useDashboardSessionAttendance } from '../../hooks/useDashboardClassSessions'
import {
  classSessionList,
  longDateLabel,
  splitAttendance,
  type ClassSessionItem,
  type DashboardRange,
} from '../../utils/teacherDashboard.utils'
import { WidgetEmpty, WidgetError } from './DashboardWidget'

interface DashboardSessionsModalProps {
  target: { classId: string; className: string } | null
  range: DashboardRange
  periodLabel: string
  now: Dayjs
  onClose: () => void
}

const stateTags = {
  done: { label: 'Đã dạy', icon: <CheckOutlined />, className: 'is-done' },
  upcoming: { label: 'Sắp tới', icon: <ClockCircleOutlined />, className: 'is-upcoming' },
  cancelled: { label: 'Đã hủy', icon: <StopOutlined />, className: 'is-cancelled' },
} as const

function place(session: ScheduleSessionDto) {
  if (session.isOnline) return 'Trực tuyến'
  return session.locationDisplay || session.location || 'Chưa có phòng'
}

/** Popup danh sách buổi của một lớp trong kỳ đang lọc; buổi đã dạy mở rộng được để xem điểm danh. */
export function DashboardSessionsModal({ target, range, periodLabel, now, onClose }: DashboardSessionsModalProps) {
  const calendar = useDashboardClassSessions(target?.classId ?? null, range)
  const list = useMemo(
    () => target ? classSessionList(calendar.data?.sessions ?? [], target.classId, range, now) : null,
    [calendar.data?.sessions, now, range, target],
  )

  return (
    <Modal
      open={Boolean(target)}
      onCancel={onClose}
      footer={null}
      width={640}
      destroyOnHidden
      title={target ? `Buổi học · ${target.className} · ${periodLabel}` : null}
      className="tdash-sessions-modal"
    >
      {calendar.isLoading ? <Skeleton active paragraph={{ rows: 5 }} title={false} />
        : calendar.isError ? <WidgetError message="Không tải được danh sách buổi học" onRetry={() => void calendar.refetch()} />
          : !list || list.items.length === 0 ? <WidgetEmpty>Lớp không có buổi học nào trong kỳ này.</WidgetEmpty>
            : (
              <>
                <p className="tdash-sessions-modal__summary">
                  <span><i style={{ background: statusPalette.done }} /><b>{list.counts.done}</b> đã dạy</span>
                  <span><i style={{ background: statusPalette.upcoming }} /><b>{list.counts.upcoming}</b> sắp tới</span>
                  <span><i style={{ background: statusPalette.neutral }} /><b>{list.counts.cancelled}</b> hủy</span>
                  <small>Bấm vào buổi đã dạy để xem học sinh có mặt và vắng</small>
                </p>
                <Collapse
                  className="tdash-sessions-modal__list"
                  items={list.items.map(item => ({
                    key: item.session.sessionId,
                    collapsible: item.state === 'done' ? undefined : 'disabled',
                    showArrow: item.state === 'done',
                    className: `tdash-sessions-modal__item is-${item.state}`,
                    label: <SessionHeader item={item} />,
                    children: item.state === 'done' ? <AttendancePanel sessionId={item.session.sessionId} /> : null,
                  }))}
                />
              </>
            )}
    </Modal>
  )
}

function SessionHeader({ item }: { item: ClassSessionItem<ScheduleSessionDto> }) {
  const tag = stateTags[item.state]
  return (
    <span className="tdash-sessions-modal__head">
      <span className="tdash-sessions-modal__when">
        <strong>{longDateLabel(item.start)}</strong>
        <small>{item.start.format('HH:mm')}–{item.end.format('HH:mm')} · {place(item.session)}</small>
      </span>
      <Tag className={`tdash-state-tag ${tag.className}`} icon={tag.icon}>{tag.label}</Tag>
    </span>
  )
}

function AttendancePanel({ sessionId }: { sessionId: string }) {
  const sheet = useDashboardSessionAttendance(sessionId)
  if (sheet.isLoading) return <Skeleton active paragraph={{ rows: 2 }} title={false} />
  if (sheet.isError || !sheet.data) return <WidgetError message="Không tải được điểm danh" onRetry={() => void sheet.refetch()} />
  const split = splitAttendance(sheet.data)
  if (split.notTaken) return <p className="tdash-attendance__none">Chưa điểm danh</p>
  return (
    <div className="tdash-attendance">
      <AttendanceGroup title="Có mặt" tone="present" names={split.present} />
      <AttendanceGroup title="Vắng" tone="absent" names={split.absent} />
      {split.unmarked.length > 0 ? <AttendanceGroup title="Chưa điểm danh" tone="unmarked" names={split.unmarked} /> : null}
    </div>
  )
}

function AttendanceGroup({ title, tone, names }: { title: string; tone: 'present' | 'absent' | 'unmarked'; names: string[] }) {
  return (
    <section className={`tdash-attendance__group is-${tone}`}>
      <h4>{title} ({names.length})</h4>
      {names.length === 0 ? <p>Không có</p> : <ul>{names.map((name, index) => <li key={`${name}-${index}`}>{name}</li>)}</ul>}
    </section>
  )
}
