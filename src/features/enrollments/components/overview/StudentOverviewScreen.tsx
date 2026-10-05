import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import {
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  LogoutOutlined,
  PlusOutlined,
  StarOutlined,
  TeamOutlined,
} from '@ant-design/icons'
import { Alert, Button, Modal, Spin, message } from 'antd'
import { useState } from 'react'
import type { useStudentOverview } from '../../hooks/useStudentOverview'
import { ClassMembersModal } from '../membership/ClassMembersModal'
import { JoinClassModal } from '../membership/JoinClassModal'
import { StudentClassSwitcher } from '../membership/StudentClassSwitcher'
import '../membership/membership.css'
import { StudyPlanPanel } from './StudyPlanPanel'
import './student-overview.css'

type Flow = ReturnType<typeof useStudentOverview>

export function StudentOverviewScreen({ flow }: { flow: Flow }) {
  const [isJoinOpen, setJoinOpen] = useState(false)
  const [isMembersOpen, setMembersOpen] = useState(false)
  const { isLeaving, query, selectedClass, selectedClassId, overview } = flow
  if (query.isLoading && !query.data)
    return (
      <main className="student-overview-state">
        <Spin size="large" />
        <span>Đang tải tổng quan lớp học...</span>
      </main>
    )
  if (query.isError && !query.data)
    return (
      <main className="student-overview-state">
        <Alert
          type="error"
          showIcon
          message="Không thể tải tổng quan lớp học"
          action={<Button onClick={() => void query.refetch()}>Thử lại</Button>}
        />
      </main>
    )
  if (overview && selectedClassId && overview.classId !== selectedClassId)
    return (
      <main className="student-overview-state">
        <Spin size="large" />
        <span>Đang chuyển lớp...</span>
      </main>
    )

  if (!selectedClass || !selectedClassId || !overview) {
    return (
      <main className="student-overview">
        <section className="student-overview-empty">
          <div>
            <h1>Bạn chưa tham gia lớp học nào</h1>
            <p>
              Tham gia lớp để xem lịch học, bài tập và xây dựng kế hoạch cá
              nhân.
            </p>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setJoinOpen(true)}
            >
              Tham gia lớp
            </Button>
          </div>
        </section>
        <JoinClassModal
          open={isJoinOpen}
          onClose={() => setJoinOpen(false)}
          onJoined={flow.selectClass}
        />
      </main>
    )
  }

  const metrics = [
    ['Điểm học tập', overview.kpis?.grades, 'green'],
    ['Học phí', overview.kpis?.tuition, 'amber'],
    ['Hạn nộp bài', overview.kpis?.nextDueAssignment, 'violet'],
    ['Lịch học', overview.kpis?.nextSession, 'blue'],
    ['Điểm danh', overview.kpis?.attendance, 'rose'],
  ] as const

  const confirmLeave = () => {
    Modal.confirm({
      title: 'Rời lớp này?',
      content: `Bạn sẽ không còn gửi tin nhắn trong lớp ${overview.className}. Lịch sử chat còn hiệu lực vẫn xem được.`,
      okText: 'Rời lớp',
      okButtonProps: { danger: true },
      cancelText: 'Ở lại',
      onOk: async () => {
        try {
          await flow.leaveClass(selectedClassId)
          message.success('Bạn đã rời lớp.')
        } catch (error) {
          message.error(
            getApiErrorMessage(error, 'Không rời lớp được.', {
              'ClassStudent.LeaveNotAllowed':
                'Lớp này không cho phép học sinh tự rời.',
              'ClassStudent.AlreadyLeft': 'Bạn đã rời lớp này.',
              'ClassStudent.NotActive':
                'Chỉ học sinh đang học mới rời lớp được.',
            }),
          )
          throw error
        }
      },
    })
  }

  return (
    <main className="student-overview">
      <div className="student-overview__content">
        <header className="student-overview__head">
          <div>
            <StudentClassSwitcher
              subtitle={`Nhịp học hôm nay với ${overview.teacherDisplayName || 'giáo viên của bạn'}.`}
              classes={flow.filteredClasses}
              selected={selectedClass}
              selectedId={selectedClassId}
              filter={flow.filter}
              isOpen={flow.isClassDrawerOpen}
              onOpen={flow.openClassDrawer}
              onClose={flow.closeClassDrawer}
              onSelect={flow.selectClass}
              onCycleFilter={flow.cycleFilter}
              onJoin={() => setJoinOpen(true)}
            />
          </div>
          <div className="student-overview__head-actions">
            <Button
              icon={<TeamOutlined />}
              onClick={() => setMembersOpen(true)}
            >
              Thành viên
            </Button>
            <span>
              <CalendarOutlined /> {new Date().toLocaleDateString('vi-VN')}
            </span>
            <Button
              danger
              icon={<LogoutOutlined />}
              loading={isLeaving}
              onClick={confirmLeave}
            >
              Rời lớp
            </Button>
            <Button
              className="student-overview__join"
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setJoinOpen(true)}
            >
              Tham gia lớp
            </Button>
          </div>
        </header>
        {query.isError && (
          <Alert
            type="warning"
            showIcon
            message="Dữ liệu mới nhất chưa tải được."
            action={
              <Button size="small" onClick={() => void query.refetch()}>
                Thử lại
              </Button>
            }
          />
        )}
        <section className="student-overview-kpis">
          {metrics.map(([label, metric, tone]) => (
            <article className={`tone-${tone}`} key={label}>
              <span>
                <StarOutlined />
              </span>
              <em>{metric?.meta || 'Cập nhật'}</em>
              <small>{label}</small>
              <strong>{metric?.available ? metric.value || '—' : '—'}</strong>
              <p>{metric?.detail || 'Chưa có dữ liệu'}</p>
            </article>
          ))}
        </section>
        <section className="student-overview-panels">
          <article className="student-overview-panel">
            <header>
              <h2>
                <CalendarOutlined /> Lịch sắp tới
              </h2>
              <em>Tuần này</em>
            </header>
            {overview.upcomingSchedule?.length ? (
              <ul>
                {overview.upcomingSchedule.map((item) => (
                  <li key={item.id}>
                    <b>{item.date}</b>
                    <div>
                      <strong>{item.subject}</strong>
                      <small>
                        {item.time} ·{' '}
                        {item.teacher || overview.teacherDisplayName}
                      </small>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="student-panel-state">Chưa có lịch học sắp tới.</p>
            )}
          </article>
          <article className="student-overview-panel">
            <header>
              <h2>
                <CheckCircleOutlined /> Bài tập sắp nộp
              </h2>
              <em>{overview.upcomingAssignments?.length ?? 0} việc</em>
            </header>
            {overview.upcomingAssignments?.length ? (
              <ul>
                {overview.upcomingAssignments.map((item) => (
                  <li key={item.id}>
                    <ClockCircleOutlined />
                    <div>
                      <strong>{item.label || item.title}</strong>
                      <small>{item.deadline || item.meta}</small>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="student-panel-state">Chưa có bài tập sắp nộp.</p>
            )}
          </article>
          <StudyPlanPanel controller={flow.todos} />
        </section>
      </div>
      <JoinClassModal
        open={isJoinOpen}
        onClose={() => setJoinOpen(false)}
        onJoined={(id) => {
          setJoinOpen(false)
          flow.selectClass(id)
        }}
      />
      <ClassMembersModal
        classId={selectedClassId}
        open={isMembersOpen}
        onClose={() => setMembersOpen(false)}
      />
    </main>
  )
}
