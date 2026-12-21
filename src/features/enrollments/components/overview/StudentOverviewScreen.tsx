import { UpcomingScheduleList } from '@/features/schedules'
import { useMyLearningPaths } from '@/features/learning-path/hooks/useLearningPathQueries'
import { StudentTuitionCard } from '@/features/tuition'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { ClassCancelledBanner } from '@/shared/components/ClassCancelledBanner'
import { GamificationIcon, syncStudentLoginStreak } from '@/shared/components/gamification'
import { studentAssignmentPath, studentLearningPathPath, studentSchedulePath } from '@/shared/constants/routes'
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
import { Link, useNavigate } from 'react-router-dom'
import type { StudentMetric } from '../../types/studentOverview.types'
import type { useStudentOverview } from '../../hooks/useStudentOverview'
import { useOpenJoinClass } from '@/shared/layouts/StudentLayout/StudentJoinClassContext'
import { ClassMembersModal } from '../membership/ClassMembersModal'
import { StudentClassSwitcher } from '../membership/StudentClassSwitcher'
import '../membership/membership.css'
import { StudyPlanPanel } from './StudyPlanPanel'
import './student-overview.css'

type Flow = ReturnType<typeof useStudentOverview>

export function StudentOverviewScreen({ flow }: { flow: Flow }) {
  const navigate = useNavigate()
  const openJoinClass = useOpenJoinClass()
  const [isMembersOpen, setMembersOpen] = useState(false)
  const streakDays = syncStudentLoginStreak()
  const myPaths = useMyLearningPaths()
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
              onClick={openJoinClass}
            >
              Tham gia lớp
            </Button>
          </div>
        </section>
      </main>
    )
  }

  const assignmentsPath = studentAssignmentPath(selectedClassId)
  const schedulePath = studentSchedulePath(selectedClassId)
  const pick = (server: StudentMetric | undefined, local: StudentMetric) =>
    server?.available ? server : local
  const metrics = [
    ['Điểm học tập', pick(overview.kpis?.grades, flow.derived.grades), 'green', assignmentsPath],
    ['Điểm danh', overview.kpis?.attendance, 'rose', schedulePath],
  ] as const
  const upcomingAssignments = overview.upcomingAssignments?.length
    ? overview.upcomingAssignments
    : flow.derived.upcomingAssignments

  const classPaths = (myPaths.data ?? []).filter((p) => p.classId === selectedClassId)
  const activePath =
    classPaths
      .filter((p) => p.status === 'PUBLISHED')
      .sort((a, b) => (a.endDate ?? '9999').localeCompare(b.endDate ?? '9999'))[0] ??
    classPaths[0] ??
    null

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
        {selectedClass.classStatus?.toLowerCase() === 'cancelled' && (
          <ClassCancelledBanner audience="student" reason={selectedClass.cancelReason} />
        )}
        <header className="student-overview__head tc-page-header">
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
              onJoin={openJoinClass}
            />
          </div>
          <div className="student-overview__head-actions tc-page-header__actions">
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
          <StudentTuitionCard key={selectedClassId} classId={selectedClassId} />
          {metrics.map(([label, metric, tone, path]) => (
            <article
              className={`tone-${tone}`}
              key={label}
              role="link"
              tabIndex={0}
              style={{ cursor: 'pointer' }}
              onClick={() => navigate(path)}
              onKeyDown={(event) => { if (event.key === 'Enter') navigate(path) }}
            >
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
        {activePath && (
          <section
            style={{
              background: 'linear-gradient(135deg, #fff7ed 0%, #fff7ed 100%)',
              border: '1px solid #fed7aa',
              borderRadius: 16,
              padding: '14px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 16,
              marginBottom: 18,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <GamificationIcon type="chest" size="md" glow />
              <div>
                <strong style={{ display: 'block', fontSize: 15, color: '#162b4d' }}>
                  Hành trình học tập của bạn · Lộ trình {activePath.weeks} tuần
                </strong>
                <span style={{ fontSize: 13, color: '#64748b' }}>
                  Đã hoàn thành {Math.round(activePath.progressPercent)}% ({activePath.completedActivities}/{activePath.totalActivities} nhiệm vụ) · {activePath.title}
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#c2410c', fontSize: 13 }}>
                <GamificationIcon type="streak" size="sm" glow /> {streakDays} ngày liên tiếp
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#b45309', fontSize: 13 }}>
                <GamificationIcon type="medal" size="sm" glow /> {activePath.earnedXp} XP
              </span>
              <Button
                type="primary"
                style={{ background: '#ea580c', borderColor: '#ea580c', fontWeight: 600 }}
                onClick={() => navigate(studentLearningPathPath(selectedClassId))}
              >
                Vào bản đồ lộ trình →
              </Button>
            </div>
          </section>
        )}
        <section className="student-overview-panels">
          <article className="student-overview-panel">
            <header>
              <h2>
                <CalendarOutlined /> Lịch sắp tới
              </h2>
              <Link to={schedulePath}>Xem lịch</Link>
            </header>
            {flow.isScheduleLoading ? (
              <p className="student-panel-state">Đang tải lịch học sắp tới...</p>
            ) : flow.isScheduleError ? (
              <p className="student-panel-state">
                Không thể tải lịch học.{' '}
                <Button size="small" type="link" onClick={flow.retrySchedule}>Thử lại</Button>
              </p>
            ) : flow.upcomingSchedule.length ? (
              <div className="student-overview-schedule">
                <UpcomingScheduleList
                  sessions={flow.upcomingSchedule}
                  fallbackTitle={overview.subjectName || 'Buổi học'}
                />
              </div>
            ) : (
              <p className="student-panel-state">Chưa có lịch học sắp tới.</p>
            )}
          </article>
          <article className="student-overview-panel">
            <header>
              <h2>
                <CheckCircleOutlined /> Bài tập sắp nộp
              </h2>
              <Link to={assignmentsPath}>{upcomingAssignments.length} việc</Link>
            </header>
            {upcomingAssignments.length ? (
              <ul>
                {upcomingAssignments.map((item) => (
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
      <ClassMembersModal
        classId={selectedClassId}
        open={isMembersOpen}
        onClose={() => setMembersOpen(false)}
      />
    </main>
  )
}
