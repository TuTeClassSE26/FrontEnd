import { Button } from 'antd'
import { CheckCircleOutlined, DollarOutlined, EditOutlined, ExclamationOutlined, FileSearchOutlined, UserAddOutlined } from '@ant-design/icons'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import type { TeacherDashboardData } from '../../hooks/useTeacherDashboard'
import { compactMoney, type DashboardTask, type DashboardTaskClass, type DashboardTaskKind } from '../../utils/teacherDashboard.utils'
import { taskLabels, taskPath } from './dashboardTasks'
import { DashboardWidget, WidgetEmpty } from './DashboardWidget'

const icons: Record<DashboardTaskKind, ReactNode> = {
  overdue: <ExclamationOutlined />,
  payment: <DollarOutlined />,
  review: <FileSearchOutlined />,
  grading: <EditOutlined />,
  approval: <UserAddOutlined />,
}

interface TaskRow {
  key: string
  task: DashboardTask
  item: DashboardTaskClass
}

/** Mỗi việc được tách thành từng dòng theo lớp để nút bấm mở thẳng đúng lớp đó. */
function splitByClass(tasks: readonly DashboardTask[]): TaskRow[] {
  return tasks.flatMap(task => task.classes.map(item => ({ key: `${task.kind}:${item.classId}`, task, item })))
}

export function DashboardTaskList({ dashboard, classId }: { dashboard: TeacherDashboardData; classId: string | null }) {
  const navigate = useNavigate()
  const { tasks, tuition, assignments, classes } = dashboard
  const missing = [
    tuition.isError ? 'học phí' : null,
    assignments.isError ? 'bài chờ chấm' : null,
  ].filter(Boolean)
  const loading = classes.isLoading || (tuition.isLoading && tasks.length === 0)
  const rows = splitByClass(tasks)

  return (
    <DashboardWidget
      className="tdash-tasks"
      title={<span id="tdash-tasks">Việc cần xử lý</span>}
      subtitle="Sắp theo mức khẩn cấp"
      loading={loading}
      error={classes.isError && tuition.isError ? 'Không tải được việc cần xử lý' : null}
      onRetry={() => { void classes.refetch(); void tuition.refetch() }}
    >
      {tasks.length === 0 && missing.length === 0 ? (
        <WidgetEmpty><CheckCircleOutlined /> Không có việc tồn đọng. Mọi thứ đang ổn.</WidgetEmpty>
      ) : (
        <ul className="tdash-task-list">
          {rows.map(({ key, task, item }) => (
            <li key={key} className={`tdash-task is-${task.severity}`}>
              <span className="tdash-task__icon" aria-hidden>{icons[task.kind]}</span>
              <div className="tdash-task__body">
                <strong>
                  {item.count} {taskLabels[task.kind].title}
                  {item.amount != null && item.amount > 0 ? ` · ${compactMoney(item.amount)}` : ''}
                </strong>
                <small>{item.className}</small>
              </div>
              <Button
                size="small"
                type="primary"
                onClick={() => navigate(taskPath({ kind: task.kind, classes: [item] }, classId))}
                aria-label={`${taskLabels[task.kind].action} – ${item.className}`}
              >
                {taskLabels[task.kind].action}
              </Button>
            </li>
          ))}
          {missing.length > 0 ? (
            <li className="tdash-task is-missing">
              <span className="tdash-task__icon" aria-hidden><ExclamationOutlined /></span>
              <div className="tdash-task__body">
                <strong>Chưa tải được {missing.join(' và ')}</strong>
                <small>Danh sách có thể thiếu việc</small>
              </div>
              <Button size="small" onClick={() => { if (tuition.isError) void tuition.refetch(); if (assignments.isError) assignments.refetch() }}>Thử lại</Button>
            </li>
          ) : null}
        </ul>
      )}
    </DashboardWidget>
  )
}
