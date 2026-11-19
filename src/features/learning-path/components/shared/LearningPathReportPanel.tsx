import { Alert, Empty, Skeleton, Table, Tag } from 'antd'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useLearningPathReport } from '../../hooks/useLearningPathQueries'
import type { StageImprovement } from '../../types/learningPathApi.types'
import { formatDelta, formatPercent, strategyColor, strategyLabel } from '../../utils/learningPathPresentation'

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
          <b>{hollowScores ? '—' : formatDelta(data.deltaFromPreTest)}</b>
        </div>
      </div>
      {!hollowScores && <Alert type={data.comparableDifficulty ? 'success' : 'info'} showIcon message={data.note} />}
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
          { title: 'Trước lộ trình', render: (_, r) => `${formatPercent(r.baselinePercent)} · ${r.baselineQuestionCount} câu` },
          { title: 'Đầu vào', render: (_, r) => `${formatPercent(r.preTestPercent)} · ${r.preTestQuestionCount} câu` },
          { title: 'Checkpoint tốt nhất', render: (_, r) => formatPercent(r.checkpointBestPercent) },
          { title: 'Tổng kết', render: (_, r) => `${formatPercent(r.finalTestPercent)} · ${r.finalTestQuestionCount} câu` },
          { title: 'So với đầu vào', render: (_, r) => formatDelta(r.deltaFromPreTest) },
        ]}
      />
    </div>
  )
}
