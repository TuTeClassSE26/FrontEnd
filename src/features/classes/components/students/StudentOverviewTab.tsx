import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  BarChartOutlined,
  CheckSquareFilled,
  CalendarOutlined,
  FileTextOutlined,
  MinusOutlined,
  QuestionOutlined,
  ReloadOutlined,
  TrophyOutlined,
  WarningFilled,
} from "@ant-design/icons";
import { Alert, Button, Spin, Tooltip } from "antd";
import {
  useAssignmentAnalysis,
  useGenerateAssessmentComment,
  useStudentOverview,
} from "@/features/classes/hooks/useStudentAssessment";
import type { AttendanceCounts } from "@/features/classes/types/classStudent.types";
import type {
  AcademicLevel,
  OverviewPoint,
  OverviewSavedComment,
  ScoreTrend,
  TopicRate,
} from "@/features/classes/types/studentAssessment.types";
import { summarizeAttendance } from "@/features/classes/utils/studentProgress.utils";
import {
  formatAssessmentDate,
  formatAssessmentScore,
  formatCorrectRate,
  formatScoreDelta,
  labelAcademicLevel,
  labelScoreTrend,
  labelThinkingLevel,
  academicLevelCssModifier,
} from "@/features/classes/utils/studentAssessmentPresentation";

/** Mock tạm để xem ba thẻ KPI. Xóa hằng này khi giao diện được xác nhận. */
const KPI_PREVIEW_MOCK: {
  averageScore: number;
  academicLevel: AcademicLevel;
  trend: ScoreTrend;
  scoreDelta: number;
  absentSessions: number;
} | null = {
  averageScore: 7.9,
  academicLevel: "Fair",
  trend: "Stable",
  scoreDelta: 0.1,
  absentSessions: 1,
};

const CHART_TICKS = [10, 8, 6, 4, 2, 0];
const RANK_LEVELS =
  "Xuất sắc, Giỏi, Khá, Trung bình, Kém, dựa trên điểm trung bình các bài đã chấm trong khoảng thời gian đang xem.";

export interface OverviewInsightItem {
  topicName: string;
  correctRate: number | null;
}

export type OverviewInsights =
  | { status: "unavailable" }
  | {
      status: "ready";
      strengths: OverviewInsightItem[];
      weaknesses: OverviewInsightItem[];
      isStale: boolean;
    };

function formatInsightRate(value: number) {
  return `${Math.round(value * 100)}%`;
}

function Unavailable({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <Tooltip title="Chưa có dữ liệu">
      <div className={`teacher-student-overview__unavailable ${className}`.trim()}>{children}</div>
    </Tooltip>
  );
}

function attendanceText(absentSessions: number) {
  if (absentSessions <= 0) return "Đi học đầy đủ";
  return `${absentSessions} buổi vắng`;
}

function OverviewKpis({
  averageScore = null,
  academicLevel = null,
  trend = null,
  scoreDelta = null,
  absentSessions = null,
  unavailable = false,
}: {
  averageScore?: number | null;
  academicLevel?: AcademicLevel | null;
  trend?: ScoreTrend | null;
  scoreDelta?: number | null;
  absentSessions?: number | null;
  unavailable?: boolean;
}) {
  const preview = KPI_PREVIEW_MOCK;
  const score = preview?.averageScore ?? averageScore;
  const level = preview?.academicLevel ?? academicLevel;
  const trendValue = preview?.trend ?? trend;
  const deltaValue = preview?.scoreDelta ?? scoreDelta;
  const absent = preview ? preview.absentSessions : absentSessions;
  const dimmed = !preview && unavailable;
  const trendDelta = formatScoreDelta(deltaValue);
  const levelModifier = academicLevelCssModifier(level);

  const scoreRow = (
    <div className="teacher-student-overview__score-row">
      <div className="teacher-student-overview__score">
        <strong>{formatAssessmentScore(score)}</strong>
        <span>/ 10</span>
      </div>
      {trendValue ? (
        <div className="teacher-student-overview__trend">
          <TrendVisual trend={trendValue} />
          <div>
            <strong>{labelScoreTrend(trendValue)}</strong>
            {trendValue === "Insufficient" ? (
              <small>Cần thêm bài đã chấm để xác định xu hướng</small>
            ) : trendDelta ? (
              <small>Biến động: {trendDelta} điểm</small>
            ) : (
              <small>So với giai đoạn trước trong khoảng thời gian</small>
            )}
          </div>
        </div>
      ) : (
        <div className="teacher-student-overview__trend">
          <span className="teacher-student-overview__trend-icon">—</span>
          <div>
            <strong>Chưa đủ dữ liệu</strong>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <section className="teacher-student-overview__kpis" aria-label="Chỉ số tổng quan">
      <article className="teacher-student-overview__card">
        <h3>
          <TrophyOutlined /> Điểm trung bình
        </h3>
        {dimmed ? <Unavailable>{scoreRow}</Unavailable> : scoreRow}
      </article>
      <article className="teacher-student-overview__card">
        <h3>
          <BarChartOutlined /> Xếp loại
          <Tooltip title={RANK_LEVELS}>
            <Button
              size="small"
              shape="circle"
              className="teacher-student-overview__help"
              aria-label="Giải thích xếp loại"
              icon={<QuestionOutlined />}
            />
          </Tooltip>
        </h3>
        {dimmed ? (
          <Unavailable className="teacher-student-overview__rank">—</Unavailable>
        ) : (
          <div className={`teacher-student-overview__rank teacher-student-overview__rank--${levelModifier}`.trim()}>
            {labelAcademicLevel(level)}
          </div>
        )}
      </article>
      <article className="teacher-student-overview__card">
        <h3>
          <CalendarOutlined /> Chuyên cần
        </h3>
        {dimmed || absent == null ? (
          <Unavailable className="teacher-student-overview__attendance">—</Unavailable>
        ) : (
          <p className="teacher-student-overview__attendance">{attendanceText(absent)}</p>
        )}
      </article>
    </section>
  );
}

function InsightTopics({ items }: { items: OverviewInsightItem[] }) {
  if (items.length === 0) return <Unavailable>Chưa có dữ liệu</Unavailable>;
  return (
    <ul>
      {items.map((item, index) => (
        <li key={`${item.topicName}-${index}`}>
          <span>{item.topicName}</span>
          {item.correctRate === null ? null : <b>{formatInsightRate(item.correctRate)}</b>}
        </li>
      ))}
    </ul>
  );
}

function TrendVisual({ trend }: { trend: ScoreTrend }) {
  if (trend === "Up") {
    return (
      <span className="teacher-student-overview__trend-icon teacher-student-overview__trend-icon--up">
        <ArrowUpOutlined />
      </span>
    );
  }
  if (trend === "Down") {
    return (
      <span className="teacher-student-overview__trend-icon teacher-student-overview__trend-icon--down">
        <ArrowDownOutlined />
      </span>
    );
  }
  if (trend === "Stable") {
    return (
      <span className="teacher-student-overview__trend-icon teacher-student-overview__trend-icon--stable">
        <MinusOutlined />
      </span>
    );
  }
  return <span className="teacher-student-overview__trend-icon">—</span>;
}

function TopicList({ items }: { items: { topicName: string; correctRate: number | null }[] }) {
  if (items.length === 0) {
    return <p className="teacher-student-overview__empty-insight">Chưa có dữ liệu</p>;
  }
  return (
    <ul className="teacher-student-overview__topic-list">
      {items.map((item) => (
        <li key={item.topicName}>
          <span>{item.topicName}</span>
          <strong>{formatCorrectRate(item.correctRate)}</strong>
        </li>
      ))}
    </ul>
  );
}

function ScoreChart({
  points,
  selectedAssignmentId,
  onSelect,
}: {
  points: OverviewPoint[];
  selectedAssignmentId: string | null;
  onSelect: (assignmentId: string) => void;
}) {
  const plot = useMemo(() => {
    // Labels sit in a HTML column; SVG only covers the plot — keep Y pads in sync with labelTopPct.
    const width = 560;
    const height = 190;
    const padLeft = 28;
    const padRight = 8;
    const padTop = 10;
    const padBottom = 10;
    const plotLeft = padLeft;
    const plotRight = width - padRight;
    const plotTop = padTop;
    const plotBottom = height - padBottom;
    const plotW = plotRight - plotLeft;
    const plotH = plotBottom - plotTop;
    const yForScore = (score: number) =>
      plotTop + (1 - Math.min(10, Math.max(0, score)) / 10) * plotH;
    const ticks = CHART_TICKS.map((tick) => ({ tick, y: yForScore(tick) }));

    if (points.length === 0) {
      return {
        width,
        height,
        padTop,
        padBottom,
        ticks,
        coords: [] as Array<OverviewPoint & { x: number; y: number }>,
        polyline: "",
      };
    }

    const coords = points.map((point, index) => {
      const x =
        plotLeft + (points.length === 1 ? plotW / 2 : (index / (points.length - 1)) * plotW);
      return { ...point, x, y: yForScore(point.score) };
    });
    return {
      width,
      height,
      padTop,
      padBottom,
      ticks,
      coords,
      polyline: coords.map((c) => `${c.x},${c.y}`).join(" "),
    };
  }, [points]);

  const padTopPct = (plot.padTop / plot.height) * 100;
  const padBottomPct = (plot.padBottom / plot.height) * 100;
  const labelTopPct = (score: number) =>
    padTopPct + (1 - Math.min(10, Math.max(0, score)) / 10) * (100 - padTopPct - padBottomPct);

  return (
    <div
      className={`teacher-student-overview__chart${points.length === 0 ? " teacher-student-overview__chart--empty" : ""}`}
    >
      <div className="teacher-student-overview__chart-labels" aria-hidden="true">
        {CHART_TICKS.map((tick) => (
          <span key={tick} style={{ top: `${labelTopPct(tick)}%` }}>
            {tick}
          </span>
        ))}
      </div>
      <svg
        className="teacher-student-overview__chart-svg"
        viewBox={`0 0 ${plot.width} ${plot.height}`}
        preserveAspectRatio="none"
        role="img"
        aria-label="Biểu đồ điểm theo thời gian"
      >
        {plot.ticks.map(({ tick, y }) => (
          <line
            key={tick}
            x1={4}
            x2={plot.width - 8}
            y1={y}
            y2={y}
            className={
              tick === 0
                ? "teacher-student-overview__chart-axis"
                : "teacher-student-overview__chart-gridline"
            }
          />
        ))}
        {plot.coords.length > 0 ? (
          <>
            <polyline
              fill="none"
              stroke="#1f6fe5"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
              points={plot.polyline}
            />
            {plot.coords.map((point) => {
              const selected = point.assignmentId === selectedAssignmentId;
              return (
                <circle
                  key={point.assignmentId}
                  cx={point.x}
                  cy={point.y}
                  r={selected ? 7 : 5}
                  vectorEffect="non-scaling-stroke"
                  className={`teacher-student-overview__chart-point${selected ? " is-selected" : ""}`}
                  tabIndex={0}
                  role="button"
                  aria-label={`${point.title}, ${formatAssessmentScore(point.score)} điểm`}
                  onClick={() => onSelect(point.assignmentId)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelect(point.assignmentId);
                    }
                  }}
                />
              );
            })}
          </>
        ) : null}
      </svg>
      {points.length === 0 ? (
        <p>Chưa có bài đã chấm trong khoảng thời gian này</p>
      ) : null}
    </div>
  );
}

function AssignmentAnalysisPanel({
  classId,
  studentId,
  assignmentId,
}: {
  classId: string;
  studentId: string;
  assignmentId: string;
}) {
  const analysisQuery = useAssignmentAnalysis(classId, studentId, assignmentId);

  if (analysisQuery.isLoading) {
    return (
      <div className="teacher-student-overview__selected">
        <Spin />
      </div>
    );
  }

  if (analysisQuery.error instanceof Error) {
    return (
      <div className="teacher-student-overview__selected">
        <Alert
          type="error"
          showIcon
          message={analysisQuery.error.message}
          action={
            <Button size="small" onClick={() => analysisQuery.refetch()}>
              Thử lại
            </Button>
          }
        />
      </div>
    );
  }

  const analysis = analysisQuery.data;
  if (!analysis) return null;

  const delta = formatScoreDelta(analysis.scoreDelta);

  return (
    <div className="teacher-student-overview__analysis">
      <header>
        <h4>{analysis.title}</h4>
        <small>{formatAssessmentDate(analysis.gradedAt)}</small>
      </header>
      <div className="teacher-student-overview__analysis-headline">
        <p className="teacher-student-overview__analysis-score">
          <strong>{formatAssessmentScore(analysis.score)}</strong>
          <span>/ 10</span>
        </p>
        <p className={`teacher-student-overview__analysis-trend teacher-student-overview__analysis-trend--${analysis.trend.toLowerCase()}`}>
          <TrendVisual trend={analysis.trend} />
          <span>
            {labelScoreTrend(analysis.trend)}
            {delta ? ` (${delta})` : ""}
          </span>
        </p>
      </div>
      {analysis.topics.length > 0 ? (
        <section>
          <h5>Chủ đề</h5>
          <TopicList items={analysis.topics} />
        </section>
      ) : null}
      {analysis.thinkingLevels.length > 0 ? (
        <section>
          <h5>Mức tư duy</h5>
          <ul className="teacher-student-overview__levels">
            {analysis.thinkingLevels.map((row) => (
              <li key={row.level}>
                <span>{labelThinkingLevel(row.level)}</span>
                <span
                  className={`teacher-student-overview__bar teacher-student-overview__bar--${row.level.toLowerCase()}`}
                  style={{
                    width: row.correctRate == null ? "0%" : `${Math.round(row.correctRate * 100)}%`,
                  }}
                />
                <strong>{formatCorrectRate(row.correctRate)}</strong>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {analysis.teacherComment ? (
        <section>
          <h5>Nhận xét giáo viên</h5>
          <p className="teacher-student-overview__comment">{analysis.teacherComment}</p>
        </section>
      ) : null}
    </div>
  );
}

function InsightEvaluationBlock({
  insights,
  canGenerate = false,
  isGenerating = false,
  onGenerate,
  aiComment = null,
}: {
  insights: OverviewInsights;
  canGenerate?: boolean;
  isGenerating?: boolean;
  onGenerate?: () => void;
  aiComment?: OverviewSavedComment | null;
}) {
  const hasEvaluation = insights.status === "ready";
  const hasAiComment = Boolean(aiComment);
  // Prop-driven preview (no generate handler) keeps Huân's regen UI when insights are ready.
  const showRegen = hasAiComment || (hasEvaluation && onGenerate == null);

  const createButton = (
    <Button type="primary" disabled={!canGenerate || isGenerating} loading={isGenerating} onClick={onGenerate}>
      Tạo đánh giá
    </Button>
  );

  return (
    <section className="teacher-student-overview__insight-block" aria-label="Nhận định">
      <div className="teacher-student-overview__insight-bar">
        {showRegen && insights.status === "ready" && insights.isStale ? (
          <p>Đã có bài mới. Hãy tạo lại đánh giá.</p>
        ) : null}
        {showRegen ? (
          <Button
            className={`teacher-student-overview__regen${insights.status === "ready" && insights.isStale ? " is-stale" : ""}`}
            aria-label="Tạo lại đánh giá"
            icon={<ReloadOutlined />}
            loading={isGenerating}
            disabled={!canGenerate || isGenerating}
            onClick={onGenerate}
          />
        ) : canGenerate ? (
          createButton
        ) : (
          <Tooltip title="Chưa có dữ liệu">
            <span>{createButton}</span>
          </Tooltip>
        )}
      </div>
      <div className="teacher-student-overview__insights">
        <article className="teacher-student-overview__insight teacher-student-overview__insight--good">
          <h3>
            <CheckSquareFilled /> Điểm mạnh nổi bật
          </h3>
          {hasEvaluation ? (
            <InsightTopics items={insights.strengths} />
          ) : (
            <Unavailable>Chưa có dữ liệu</Unavailable>
          )}
        </article>
        <article className="teacher-student-overview__insight teacher-student-overview__insight--bad">
          <h3>
            <WarningFilled /> Cần cải thiện
          </h3>
          {hasEvaluation ? (
            <InsightTopics items={insights.weaknesses} />
          ) : (
            <Unavailable>Chưa có dữ liệu</Unavailable>
          )}
        </article>
      </div>
      {aiComment?.output.nhanXetChung ? (
        <article className="teacher-student-overview__ai-comment">
          <h3>Nhận xét AI</h3>
          <p>{aiComment.output.nhanXetChung}</p>
        </article>
      ) : null}
    </section>
  );
}

function buildInsightsFromOverview(
  strengths: TopicRate[],
  weaknesses: TopicRate[],
  aiInputHash: string,
  savedComment: OverviewSavedComment | null,
): OverviewInsights {
  if (strengths.length === 0 && weaknesses.length === 0) {
    return { status: "unavailable" };
  }
  return {
    status: "ready",
    strengths,
    weaknesses,
    isStale: Boolean(
      savedComment &&
        savedComment.inputHash &&
        aiInputHash &&
        savedComment.inputHash !== aiInputHash,
    ),
  };
}

function PlaceholderOverview({ insights }: { insights: OverviewInsights }) {
  return (
    <div className="teacher-student-overview">
      <OverviewKpis unavailable />

      <InsightEvaluationBlock insights={insights} />

      <section className="teacher-student-overview__charts">
        <article className="teacher-student-overview__card">
          <h3>Biểu đồ điểm theo thời gian</h3>
          <Unavailable className="teacher-student-overview__chart">
            <div className="teacher-student-overview__chart-grid" aria-hidden="true">
              {CHART_TICKS.map((tick) => (
                <div key={tick}>
                  <span>{tick}</span>
                </div>
              ))}
            </div>
            <p>Chưa có bài đã chấm trong khoảng thời gian này</p>
          </Unavailable>
        </article>
        <article className="teacher-student-overview__card">
          <h3>Chi tiết bài đã chọn</h3>
          <Unavailable className="teacher-student-overview__selected">
            <span className="teacher-student-overview__selected-icon">
              <FileTextOutlined />
            </span>
            <strong>Chọn một điểm trên biểu đồ để xem chi tiết bài</strong>
            <small>Nhấn vào một điểm trên biểu đồ để xem thông tin bài kiểm tra.</small>
          </Unavailable>
        </article>
      </section>
    </div>
  );
}

function LiveOverview({
  classId,
  studentId,
  joinedAt,
  attendanceCounts,
}: {
  classId: string;
  studentId: string;
  joinedAt: string;
  attendanceCounts: AttendanceCounts | null;
}) {
  const overviewQuery = useStudentOverview(classId, studentId, joinedAt);
  const generateComment = useGenerateAssessmentComment(classId, studentId, joinedAt);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedAssignmentId(null);
  }, [classId, studentId]);

  useEffect(() => {
    const points = overviewQuery.data?.points ?? [];
    if (points.length === 0) {
      setSelectedAssignmentId(null);
      return;
    }
    setSelectedAssignmentId((current) => {
      if (current && points.some((point) => point.assignmentId === current)) return current;
      return points[points.length - 1]?.assignmentId ?? null;
    });
  }, [overviewQuery.data?.points]);

  if (overviewQuery.isLoading) {
    return (
      <div className="teacher-student-overview teacher-student-overview--loading">
        <Spin size="large" />
      </div>
    );
  }

  if (overviewQuery.error instanceof Error) {
    return (
      <Alert
        type="error"
        showIcon
        message={overviewQuery.error.message}
        action={
          <Button size="small" onClick={() => overviewQuery.refetch()}>
            Thử lại
          </Button>
        }
      />
    );
  }

  const overview = overviewQuery.data;
  if (!overview) return null;

  const insights = buildInsightsFromOverview(
    overview.strengths,
    overview.weaknesses,
    overview.aiInputHash,
    overview.savedComment,
  );

  return (
    <div className="teacher-student-overview">
      <OverviewKpis
        averageScore={overview.averageScore}
        academicLevel={overview.academicLevel}
        trend={overview.trend}
        scoreDelta={overview.scoreDelta}
        absentSessions={summarizeAttendance(attendanceCounts)?.absentSessions ?? null}
      />

      <InsightEvaluationBlock
        insights={insights}
        canGenerate={overview.points.length > 0}
        isGenerating={generateComment.isPending}
        onGenerate={() => generateComment.mutate()}
        aiComment={overview.savedComment}
      />

      <section className="teacher-student-overview__charts">
        <article className="teacher-student-overview__card">
          <h3>Biểu đồ điểm theo thời gian</h3>
          <ScoreChart
            points={overview.points}
            selectedAssignmentId={selectedAssignmentId}
            onSelect={setSelectedAssignmentId}
          />
        </article>
        <article className="teacher-student-overview__card">
          <h3>Chi tiết bài đã chọn</h3>
          {selectedAssignmentId ? (
            <AssignmentAnalysisPanel
              classId={classId}
              studentId={studentId}
              assignmentId={selectedAssignmentId}
            />
          ) : (
            <div className="teacher-student-overview__selected">
              <span className="teacher-student-overview__selected-icon">
                <FileTextOutlined />
              </span>
              <strong>Chọn một điểm trên biểu đồ để xem chi tiết bài</strong>
              <small>Nhấn vào một điểm trên biểu đồ để xem thông tin bài kiểm tra.</small>
            </div>
          )}
        </article>
      </section>
    </div>
  );
}

export function StudentOverviewTab({
  classId,
  studentId,
  joinedAt,
  attendanceCounts = null,
  insights = { status: "unavailable" },
}: {
  classId?: string;
  studentId?: string;
  joinedAt?: string;
  attendanceCounts?: AttendanceCounts | null;
  insights?: OverviewInsights;
} = {}) {
  if (!classId || !studentId || !joinedAt) {
    return <PlaceholderOverview insights={insights} />;
  }

  return (
    <LiveOverview
      classId={classId}
      studentId={studentId}
      joinedAt={joinedAt}
      attendanceCounts={attendanceCounts}
    />
  );
}
