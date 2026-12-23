import { useState } from 'react'
import { PlusOutlined } from '@ant-design/icons'
import { Alert, Button, Empty, Progress, Skeleton, Tag } from 'antd'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useLearningPathSuggestion, useStudentLearningPaths } from '../../hooks/useLearningPathQueries'
import { formatShortDate, learnerLevelLabel, pathStatusColor, pathStatusLabel, tierColor } from '../../utils/learningPathPresentation'
import { TeacherLearningPathCreateForm } from './TeacherLearningPathCreateForm'
import { TeacherLearningPathDetail } from './TeacherLearningPathDetail'
import '../../pages/learning-path-live.css'

type View = { mode: 'list' } | { mode: 'create' } | { mode: 'detail'; id: string }

interface Props {
  classId: string
  studentId: string
  studentName: string
}

/** "Lộ trình" tab of the teacher's student popup: list → create → detail. */
export function TeacherLearningPathTab({ classId, studentId, studentName }: Props) {
  const [view, setView] = useState<View>({ mode: 'list' })
  const paths = useStudentLearningPaths(classId, studentId)
  const suggestion = useLearningPathSuggestion(classId, studentId)

  if (view.mode === 'create') {
    return (
      <div className="lp-live">
        <TeacherLearningPathCreateForm
          classId={classId}
          studentId={studentId}
          studentName={studentName}
          onCreated={(id) => setView({ mode: 'detail', id })}
          onCancel={() => setView({ mode: 'list' })}
        />
      </div>
    )
  }

  if (view.mode === 'detail') {
    return (
      <div className="lp-live">
        <TeacherLearningPathDetail pathId={view.id} classId={classId} studentId={studentId} onBack={() => setView({ mode: 'list' })} />
      </div>
    )
  }

  return (
    <div className="lp-live">
      <div className="lp-live-list-head">
        <div>
          <h3>Lộ trình học riêng</h3>
          <p className="lp-live-muted">Hệ thống dựa vào điểm đã chấm để chia bài thành lấp lỗ hổng, củng cố hoặc nâng cao.</p>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setView({ mode: 'create' })}>
          Tạo lộ trình
        </Button>
      </div>

      {paths.isLoading ? (
        <Skeleton active />
      ) : paths.isError ? (
        <Alert type="error" showIcon message={getApiErrorMessage(paths.error, 'Không tải được lộ trình.')} />
      ) : !paths.data?.length ? (
        <Empty description={`${studentName} chưa có lộ trình nào.`} />
      ) : (
        <ul className="lp-live-path-list">
          {paths.data.map((path) => (
            <li key={path.learningPathId}>
              <button type="button" className="lp-live-path-card" onClick={() => setView({ mode: 'detail', id: path.learningPathId })}>
                <span className="lp-live-path-card-top">
                  <b>{path.title}</b>
                  <span className="lp-live-tags">
                    <Tag color={pathStatusColor[path.status]}>{pathStatusLabel[path.status]}</Tag>
                    <Tag color={tierColor[path.learnerTier]}>{learnerLevelLabel(suggestion.data?.averageScoreOn10, path.learnerTierLabel)}</Tag>
                  </span>
                </span>
                <span className="lp-live-muted">
                  {formatShortDate(path.startDate)} → {path.endDate ? formatShortDate(path.endDate) : '—'} · {path.completedActivities}/
                  {path.totalActivities} hoạt động
                </span>
                <Progress percent={Math.round(path.progressPercent)} size="small" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
