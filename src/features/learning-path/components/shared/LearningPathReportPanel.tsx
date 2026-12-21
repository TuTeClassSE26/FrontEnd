import { Alert, Empty, Skeleton, Table, Tag, Tooltip } from 'antd'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useLearningPathReport } from '../../hooks/useLearningPathQueries'
import type { StageImprovement } from '../../types/learningPathApi.types'
import { formatPercent, scoreLevel, strategyColor, strategyLabel } from '../../utils/learningPathPresentation'

const oneDecimal = (n: number) => String(Math.round(n * 10) / 10)

/** A test result as a score out of 10 in the level colour; hover: how many questions were right. "Chưa làm" without answers. */
function ScoreCell({ percent, questions }: { percent: number | null; questions: number }) {
  if (percent === null || questions === 0) return <span className="lp-live-muted">Chưa làm</span>
  const score = percent / 10
  const right = Math.round((percent / 100) * questions)
  return (
    <Tooltip title={`Đúng ${right} trên ${questions} câu`}>
      <span className={`lp-picker-level lp-picker-level--${scoreLevel(score).modifier}`}>{oneDecimal(score)}</span>
    </Tooltip>
  )
}

/** Final minus pre-test, in points out of 10 (nothing until both exist); hover: the change in points and in percent. */
function DeltaCell({ delta }: { delta: number | null }) {
  if (delta === null || delta === undefined) return null
  const points = delta / 10
  const modifier = delta > 0 ? 'good' : delta < 0 ? 'weak' : 'average'
  const text = delta === 0 ? 'Không đổi' : `${delta > 0 ? 'Tăng' : 'Giảm'} ${oneDecimal(Math.abs(points))} điểm (${oneDecimal(Math.abs(delta))}%)`
  return (
    <Tooltip title={text}>
      <span className={`lp-picker-level lp-picker-level--${modifier}`}>{`${delta > 0 ? '+' : ''}${oneDecimal(points)}`}</span>
    </Tooltip>
  )
}

/** Baseline → pre-test → checkpoint → final test, per lesson. Used by teacher and student. */
export function LearningPathReportPanel({ pathId }: { pathId: string }) {
  const report = useLearningPathReport(pathId)

  if (report.isLoading) return <Skeleton active />
  if (report.isError) return <Alert type="error" showIcon message={getApiErrorMessage(report.error, 'Không tải được báo cáo.')} />
  if (!report.data) return <Empty />

  const data = report.data
  // Tests answered without any question (old paths published before the publish check) score 100% on nothing.
  const noTestData = data.stages.every(
    (s) => s.preTestQuestionCount === 0 && s.finalTestQuestionCount === 0 && s.checkpointBestPercent === null,
  )
  const hollowScores = noTestData && (data.preTestPercent !== null || data.finalTestPercent !== null)

  if (noTestData && !hollowScores)
    return (
      <div className="lp-live-report">
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            <span className="lp-live-report-empty">
              <b>Chưa có kết quả để so sánh</b>
              <span>
                Kết quả theo từng bài xuất hiện khi học sinh làm bài kiểm tra đầu vào, các bài kiểm tra chặng và bài tổng kết. Tiến độ hiện tại:{' '}
                {formatPercent(data.progressPercent)}.
              </span>
            </span>
          }
        />
      </div>
    )

  return (
    <div className="lp-live-report">
      {hollowScores && (
        <Alert
          type="warning"
          showIcon
          message="Bài kiểm tra của lộ trình này không có câu hỏi"
          description="Học sinh được tính đạt mà không trả lời câu nào, nên điểm bên dưới không phản ánh năng lực. Lộ trình mới sẽ không công bố được khi bài kiểm tra còn thiếu câu."
        />
      )}
      <div className="lp-live-stats">
        <div className="lp-live-stat">
          <span>Tiến độ</span>
          <b>{formatPercent(data.progressPercent)}</b>
        </div>
        <div className="lp-live-stat">
          <span>Kiểm tra đầu vào</span>
          <b>{formatPercent(data.preTestPercent)}</b>
        </div>
        <div className="lp-live-stat">
          <span>Kiểm tra tổng kết</span>
          <b>{formatPercent(data.finalTestPercent)}</b>
        </div>
        <div className={`lp-live-stat ${data.deltaFromPreTest && data.deltaFromPreTest > 0 ? 'is-good' : ''}`}>
          <span>Thay đổi</span>
          <b>{hollowScores ? '—' : (data.deltaFromPreTest === null ? '—' : `${data.deltaFromPreTest > 0 ? '+' : ''}${oneDecimal(data.deltaFromPreTest / 10)} điểm`)}</b>
        </div>
      </div>
      <Table<StageImprovement>
        rowKey="stageId"
        size="small"
        pagination={false}
        scroll={{ x: 720 }}
        dataSource={data.stages}
        columns={[
          {
            title: 'Bài học',
            dataIndex: 'title',
            render: (_, row) => (
              <div className="lp-live-cell-title">
                <span>{row.title}</span>
                <span className="lp-live-tags">
                  <Tag color={strategyColor[row.strategy]}>{strategyLabel[row.strategy]}</Tag>
                  {row.adjustedByPreTest && <Tag color="purple">Đã điều chỉnh</Tag>}
                  {row.remedialCount > 0 && <Tag color="orange">Có buổi bổ sung</Tag>}
                </span>
              </div>
            ),
          },
          { title: 'Trước lộ trình', render: (_, r) => <ScoreCell percent={r.baselinePercent} questions={r.baselineQuestionCount} /> },
          { title: 'Đầu vào', render: (_, r) => <ScoreCell percent={r.preTestPercent} questions={r.preTestQuestionCount} /> },
          { title: 'Tổng kết', render: (_, r) => <ScoreCell percent={r.finalTestPercent} questions={r.finalTestQuestionCount} /> },
          { title: 'So với đầu vào', render: (_, r) => <DeltaCell delta={r.deltaFromPreTest} /> },
        ]}
      />
    </div>
  )
}
