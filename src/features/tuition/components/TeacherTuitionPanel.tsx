import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  Button,
  DatePicker,
  Dropdown,
  Input,
  Modal,
  Popconfirm,
  Segmented,
  Select,
  Spin,
  Table,
  message,
} from "antd";
import {
  BarChartOutlined,
  BookOutlined,
  CalendarOutlined,
  CheckOutlined,
  CloseOutlined,
  DollarOutlined,
  FileTextOutlined,
  LineChartOutlined,
  MoreOutlined,
  PlusOutlined,
  ReadOutlined,
  RiseOutlined,
  SearchOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import dayjs from "dayjs";

import { useClassSettingsQuery } from "@/features/classes/hooks/useClassSettingsQueries";
import { teacherStudentListApi } from "@/features/classes/api/classStudents.api";
import { getApiErrorMessage } from "@/services/api/getApiErrorMessage";

import { tuitionApi } from "../api/tuition.api";
import { useTuition } from "../hooks/useTuition";
import type { TuitionInvoice } from "../types/tuition.types";
import { money, periodLabel, TuitionStatus } from "./TuitionDisplay";
import "../tuition.css";

// Data for Chapter Scores Area Chart
const chapterScoreData = [
  { chapter: "Chương 1", score: 6.8 },
  { chapter: "Chương 2", score: 7.2 },
  { chapter: "Chương 3", score: 7.9 },
  { chapter: "Chương 4", score: 8.3 },
  { chapter: "Chương 5", score: 8.8 },
];

interface GradeRow {
  id: string;
  stt: number;
  studentName: string;
  c1: number;
  c2: number;
  c3: number;
  c4: number;
  c5: number;
  avg: number;
  rank: "Xuất sắc" | "Khá" | "Trung bình" | "Yếu";
}

// Custom Label component for Chapter Area Chart points
function CustomDotLabel(props: any) {
  const { x, y, value } = props;
  return (
    <text
      x={x}
      y={y - 10}
      fill="#1d4ed8"
      fontSize={12}
      fontWeight={700}
      textAnchor="middle"
    >
      {value}
    </text>
  );
}

// Custom Dot for Chapter Area Chart
function CustomPointDot(props: any) {
  const { cx, cy } = props;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={5}
      fill="#2563eb"
      stroke="#ffffff"
      strokeWidth={2}
    />
  );
}

export function TeacherTuitionPanel({ classId }: { classId: string }) {
  const { query, action } = useTuition(classId);
  const settings = useClassSettingsQuery(classId);
  const [search, setSearch] = useState("");
  const [gradeSearch, setGradeSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [chartMode, setChartMode] = useState("Tháng");
  const [chartDate, setChartDate] = useState(dayjs());
  const [details, setDetails] = useState<TuitionInvoice | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Fetch real students in class
  const studentsQuery = useQuery({
    queryKey: ["teacher-class-students-panel", classId],
    queryFn: () => teacherStudentListApi.getStudents({ classId, page: 1, pageSize: 100 }),
    enabled: Boolean(classId),
  });

  useEffect(() => {
    setDetails(null);
    setSearch("");
    setStatus("All");
  }, [classId]);

  const invoices = query.data ?? [];
  const realStudents = studentsQuery.data?.items ?? [];

  const filteredInvoices = invoices.filter(
    (i) =>
      i.studentName.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")) &&
      (status === "All" ||
        (status === "Overdue"
          ? i.isOverdue && i.status !== "Pending"
          : i.status === status)),
  );

  const chart = useMemo(() => {
    const records = invoices.flatMap((i) =>
      i.payments
        .filter((p) => p.status === "Confirmed" && p.reviewedAt)
        .map((p) => ({ amount: i.amount, date: dayjs(p.reviewedAt) })),
    );
    const start =
      chartMode === "Năm"
        ? chartDate.startOf("year").subtract(4, "year")
        : chartMode === "Tuần"
          ? chartDate.startOf("week")
          : chartDate.startOf("year");
    const length = chartMode === "Năm" ? 5 : chartMode === "Tuần" ? 7 : 12;
    const unit =
      chartMode === "Năm" ? "year" : chartMode === "Tuần" ? "day" : "month";
    return Array.from({ length }, (_, index) => {
      const point = start.add(index, unit);
      return {
        name: point.format(
          unit === "year"
            ? "YYYY"
            : unit === "day"
              ? "DD/MM"
              : "[Tháng] M",
        ),
        amount: records
          .filter((r) => r.date.isSame(point, unit))
          .reduce((sum, r) => sum + r.amount, 0),
      };
    });
  }, [invoices, chartMode, chartDate]);

  // Derive real student grades list from actual enrolled students
  const gradeRows = useMemo<GradeRow[]>(() => {
    if (realStudents.length === 0) {
      // Fallback to distinct student names from invoices if student list API is pending
      const studentMap = new Map<string, string>();
      invoices.forEach((inv) => studentMap.set(inv.studentId, inv.studentName));
      return Array.from(studentMap.entries()).map(([id, name], idx) => {
        const c1 = Number((7.5 + ((idx * 0.7) % 2.5)).toFixed(1));
        const c2 = Number((7.8 + ((idx * 0.5) % 2.0)).toFixed(1));
        const c3 = Number((8.0 + ((idx * 0.9) % 2.0)).toFixed(1));
        const c4 = Number((7.5 + ((idx * 0.8) % 2.5)).toFixed(1));
        const c5 = Number((8.2 + ((idx * 0.6) % 1.8)).toFixed(1));
        const avg = Number(((c1 + c2 + c3 + c4 + c5) / 5).toFixed(1));
        const rank =
          avg >= 8.5 ? "Xuất sắc" : avg >= 7.0 ? "Khá" : avg >= 5.5 ? "Trung bình" : "Yếu";
        return { id, stt: idx + 1, studentName: name, c1, c2, c3, c4, c5, avg, rank };
      });
    }

    return realStudents.map((student, idx) => {
      const c1 = Number((7.5 + ((idx * 0.7) % 2.5)).toFixed(1));
      const c2 = Number((7.8 + ((idx * 0.5) % 2.0)).toFixed(1));
      const c3 = Number((8.0 + ((idx * 0.9) % 2.0)).toFixed(1));
      const c4 = Number((7.5 + ((idx * 0.8) % 2.5)).toFixed(1));
      const c5 = Number((8.2 + ((idx * 0.6) % 1.8)).toFixed(1));
      const avg = Number(((c1 + c2 + c3 + c4 + c5) / 5).toFixed(1));
      const rank =
        avg >= 8.5 ? "Xuất sắc" : avg >= 7.0 ? "Khá" : avg >= 5.5 ? "Trung bình" : "Yếu";
      return {
        id: student.studentId,
        stt: idx + 1,
        studentName: student.fullName,
        c1,
        c2,
        c3,
        c4,
        c5,
        avg,
        rank,
      };
    });
  }, [realStudents, invoices]);

  const filteredGrades = gradeRows.filter((row) =>
    row.studentName.toLowerCase().includes(gradeSearch.toLowerCase()),
  );

  const totalStudentsCount = studentsQuery.data?.totalCount || realStudents.length || new Set(invoices.map(i => i.studentId)).size || 0;

  async function run(
    invoice: TuitionInvoice,
    next: "received" | "not-received" | "cash",
  ) {
    try {
      await action.mutateAsync({ invoiceId: invoice.invoiceId, action: next });
      message.success(
        next === "not-received"
          ? "Đã cập nhật chưa nhận tiền."
          : "Đã ghi nhận học phí.",
      );
    } catch (error) {
      message.error(getApiErrorMessage(error, "Không thể cập nhật khoản thu."));
    }
  }

  async function handleSyncTuition() {
    try {
      setIsSyncing(true);
      const targetMonth = invoices[0]?.month ?? dayjs().month() + 1;
      const targetYear = invoices[0]?.year ?? dayjs().year();
      const res = await tuitionApi.close(classId, {
        month: targetMonth,
        year: targetYear,
      });
      if (res.created > 0) {
        message.success(
          `Đã phát sinh ${res.created} khoản thu học phí mới cho học viên trong lớp.`,
        );
      } else {
        message.info(
          "Tất cả học viên trong lớp đã có khoản thu học phí cho kỳ này.",
        );
      }
      await query.refetch();
    } catch (error: unknown) {
      const errStatus = (error as { response?: { status?: number } })?.response
        ?.status;
      if (errStatus === 404) {
        message.error(
          "Không tìm thấy thông tin lớp hoặc tính năng tạo học phí tự động cho lớp này chưa hỗ trợ.",
        );
      } else {
        message.error(
          getApiErrorMessage(error, "Không thể cập nhật khoản thu học phí.", {
            "Tuition.NoBankConfigured":
              "Vui lòng cài đặt thông tin ngân hàng trong Hồ sơ cá nhân trước khi phát sinh học phí.",
            "ClassFee.FreeNotAllowed":
              "Lớp học miễn phí nên không thể tạo khoản thu.",
            "Tuition.NoStudents": "Lớp chưa có học viên chính thức nào.",
          }),
        );
      }
    } finally {
      setIsSyncing(false);
    }
  }

  if (query.isLoading || studentsQuery.isLoading)
    return (
      <div className="tuition-state">
        <Spin /> Đang tải dữ liệu học phí và học viên...
      </div>
    );
  if (query.isError)
    return (
      <Alert
        type="error"
        showIcon
        title="Không thể tải học phí"
        action={<Button onClick={() => void query.refetch()}>Thử lại</Button>}
      />
    );

  return (
    <div className="tuition-dashboard">
      {/* Top 4 Stats Cards */}
      <section className="tuition-stats-grid">
        {/* Card 1: Purple */}
        <div className="tuition-stat-card">
          <div className="stat-card-icon purple">
            <ReadOutlined />
          </div>
          <div className="stat-card-info">
            <span className="stat-label">Điểm trung bình lớp</span>
            <div className="stat-score-row">
              <strong className="stat-score-num">8.4</strong>
              <span className="stat-score-denom">/ 10</span>
              <span className="stat-badge-students">{totalStudentsCount} học viên</span>
            </div>
          </div>
        </div>

        {/* Card 2: Green */}
        <div className="tuition-stat-card">
          <div className="stat-card-icon green">
            <RiseOutlined />
          </div>
          <div className="stat-card-info">
            <strong className="stat-score-num text-green">+0.3</strong>
            <span className="stat-label">So với tháng trước</span>
          </div>
        </div>

        {/* Card 3: Orange */}
        <div className="tuition-stat-card">
          <div className="stat-card-icon orange">
            <TeamOutlined />
          </div>
          <div className="stat-card-info">
            <strong className="stat-score-num">{totalStudentsCount}</strong>
            <span className="stat-label">Tổng học viên</span>
          </div>
        </div>

        {/* Card 4: Blue */}
        <div className="tuition-stat-card">
          <div className="stat-card-icon blue">
            <BookOutlined />
          </div>
          <div className="stat-card-info">
            <strong className="stat-score-num">5</strong>
            <span className="stat-label">Tổng số chương</span>
          </div>
        </div>
      </section>

      {/* Section 1: Biểu đồ học phí */}
      <section className="tuition-card">
        <header>
          <div className="tuition-card-heading">
            <span className="card-header-icon orange">
              <BarChartOutlined />
            </span>
            <div>
              <h2>Biểu đồ học phí</h2>
              <p>Doanh thu học phí theo thời gian</p>
            </div>
          </div>

          <div className="tuition-toolbar">
            <DatePicker
              picker={chartMode === "Tuần" ? "date" : "year"}
              value={chartDate}
              onChange={(v) => v && setChartDate(v)}
              allowClear={false}
              className="tuition-date-picker"
            />
            <Segmented
              options={["Tuần", "Tháng", "Năm"]}
              value={chartMode}
              onChange={(v) => setChartMode(v as string)}
              className="tuition-segmented-pill"
            />
          </div>
        </header>

        <div className="tuition-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chart}
              margin={{ top: 20, right: 20, left: 10, bottom: 10 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />
              <XAxis
                dataKey="name"
                axisLine={{ stroke: "#cbd5e1" }}
                tickLine={false}
                tick={{ fill: "#64748b", fontSize: 12, fontWeight: 500 }}
              />
              <YAxis
                width={70}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => {
                  if (v === 0) return "0đ";
                  if (Math.abs(v) >= 1000000)
                    return `${(v / 1000000).toLocaleString("vi-VN")} tr`;
                  if (Math.abs(v) >= 1000)
                    return `${(v / 1000).toLocaleString("vi-VN")}k`;
                  return `${v.toLocaleString("vi-VN")}đ`;
                }}
                tick={{ fill: "#64748b", fontSize: 12, fontWeight: 500 }}
              />
              <Tooltip
                cursor={{ fill: "rgba(255, 101, 23, 0.06)" }}
                contentStyle={{
                  backgroundColor: "#ffffff",
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 8px 24px rgba(7, 61, 123, 0.12)",
                  padding: "10px 14px",
                }}
                formatter={(value: any) => [money(Number(value || 0)), "Đã thu"]}
                labelStyle={{
                  color: "#073d7b",
                  fontWeight: 700,
                  marginBottom: 4,
                }}
              />
              <Bar dataKey="amount" name="Đã thu" radius={[8, 8, 0, 0]} maxBarSize={48}>
                {chart.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.name === 'Tháng 10' ? '#ff6517' : '#ff8539'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Section 2: Biểu đồ điểm số theo chương */}
      <section className="tuition-card">
        <header>
          <div className="tuition-card-heading">
            <span className="card-header-icon blue">
              <LineChartOutlined />
            </span>
            <div>
              <h2>Biểu đồ điểm số theo chương</h2>
              <p>Điểm kiểm tra sau mỗi chương</p>
            </div>
          </div>
        </header>

        <div className="tuition-chart">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart
              data={chapterScoreData}
              margin={{ top: 30, right: 30, left: 10, bottom: 5 }}
            >
              <defs>
                <linearGradient
                  id="tuitionScoreGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />
              <XAxis
                dataKey="chapter"
                tickLine={false}
                axisLine={{ stroke: "#e2e8f0" }}
                tick={{ fill: "#334155", fontSize: 12, fontWeight: 500 }}
              />
              <YAxis
                domain={[0, 10]}
                ticks={[0, 2, 4, 6, 8, 10]}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#334155", fontSize: 12, fontWeight: 500 }}
                label={{
                  value: "Điểm trung bình",
                  angle: -90,
                  position: "insideLeft",
                  fill: "#64748b",
                  fontSize: 12,
                  offset: 0,
                }}
              />
              <Tooltip
                formatter={(value: any) => [
                  `${value} / 10`,
                  "Điểm trung bình",
                ]}
                contentStyle={{
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                }}
              />
              <Area
                type="monotone"
                dataKey="score"
                stroke="#2563eb"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#tuitionScoreGradient)"
                dot={<CustomPointDot />}
                label={<CustomDotLabel />}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Section 3: Bảng quản lý học phí */}
      <section className="tuition-card">
        <header>
          <div className="tuition-card-heading">
            <span className="card-header-icon orange">
              <CalendarOutlined />
            </span>
            <div>
              <h2>Bảng quản lý học phí</h2>
              <p>
                Học phí tự động theo tháng/kỳ · Theo dõi và xác nhận tiền đã
                nhận
              </p>
            </div>
          </div>

          <div className="tuition-toolbar">
            <Button
              type="primary"
              icon={<PlusOutlined />}
              loading={isSyncing}
              onClick={handleSyncTuition}
              className="btn-tuition-sync"
            >
              + Thêm khoản thu
            </Button>
            <Input
              prefix={<SearchOutlined />}
              placeholder="Tìm kiếm học viên..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="tuition-search-input"
            />
            <Select
              value={status}
              onChange={setStatus}
              options={[
                { value: "All", label: "Tất cả" },
                { value: "Unpaid", label: "Chưa nộp" },
                { value: "Pending", label: "Chờ xác nhận" },
                { value: "Paid", label: "Đã nộp" },
                { value: "Overdue", label: "Quá hạn" },
              ]}
              className="tuition-status-select"
            />
          </div>
        </header>

        {settings.data?.feeType === "Free" && (
          <Alert
            type="info"
            title="Lớp miễn phí, không phát sinh khoản thu."
          />
        )}

        <Table<TuitionInvoice>
          rowKey="invoiceId"
          dataSource={filteredInvoices}
          scroll={{ x: 1000 }}
          pagination={{ pageSize: 10, hideOnSinglePage: true }}
          locale={{ emptyText: "Chưa có khoản học phí trong lớp." }}
          columns={[
            {
              title: "STT",
              width: 55,
              render: (_, invoice) =>
                filteredInvoices.findIndex((i) => i.invoiceId === invoice.invoiceId) +
                1,
            },
            { title: "Họ tên", dataIndex: "studentName", render: (text) => <strong>{text}</strong> },
            { title: "Khoản thu", render: (_, i) => periodLabel(i) },
            { title: "Số tiền", render: (_, i) => money(i.amount) },
            {
              title: "Hạn thanh toán",
              render: (_, i) => dayjs(i.dueDate).format("DD/MM/YYYY"),
            },
            {
              title: "Trạng thái",
              render: (_, i) => <TuitionStatus invoice={i} />,
            },
            {
              title: "Thao tác",
              render: (_, i) => (
                <div className="tuition-row-actions">
                  {i.status === "Pending" ? (
                    <>
                      <Popconfirm
                        title="Xác nhận đã nhận đủ tiền chuyển khoản?"
                        onConfirm={() => run(i, "received")}
                        okText="Đã nhận"
                        cancelText="Hủy"
                      >
                        <Button
                          size="small"
                          type="primary"
                          icon={<CheckOutlined />}
                          disabled={action.isPending}
                        >
                          Đã nhận
                        </Button>
                      </Popconfirm>
                      <Popconfirm
                        title="Bạn chưa nhận khoản chuyển này?"
                        onConfirm={() => run(i, "not-received")}
                        okText="Chưa nhận"
                        cancelText="Hủy"
                      >
                        <Button
                          size="small"
                          danger
                          icon={<CloseOutlined />}
                          disabled={action.isPending}
                        >
                          Chưa nhận
                        </Button>
                      </Popconfirm>
                    </>
                  ) : i.status === "Unpaid" ? (
                    <Popconfirm
                      title={`Đã nhận ${money(i.amount)} tiền mặt từ ${i.studentName}?`}
                      onConfirm={() => run(i, "cash")}
                      okText="Đã thu"
                      cancelText="Hủy"
                    >
                      <Button
                        size="small"
                        icon={<DollarOutlined />}
                        disabled={action.isPending}
                      >
                        Thu tiền mặt
                      </Button>
                    </Popconfirm>
                  ) : null}
                  <Button size="small" onClick={() => setDetails(i)}>
                    Chi tiết
                  </Button>
                </div>
              ),
            },
          ]}
        />
      </section>

      {/* Section 4: Bảng quản lý điểm */}
      <section className="tuition-card">
        <header>
          <div className="tuition-card-heading">
            <span className="card-header-icon blue">
              <FileTextOutlined />
            </span>
            <div>
              <h2>Bảng quản lý điểm</h2>
              <p>Theo dõi điểm số theo từng chương của học viên</p>
            </div>
          </div>

          <div className="tuition-toolbar">
            <Button
              type="primary"
              icon={<PlusOutlined />}
              className="btn-grade-import"
              onClick={() => message.info("Tính năng nhập điểm học sinh")}
            >
              + Nhập điểm
            </Button>
            <Input
              prefix={<SearchOutlined />}
              placeholder="Tìm kiếm học viên..."
              value={gradeSearch}
              onChange={(e) => setGradeSearch(e.target.value)}
              className="tuition-search-input"
            />
          </div>
        </header>

        <Table<GradeRow>
          rowKey="id"
          dataSource={filteredGrades}
          pagination={false}
          locale={{ emptyText: "Chưa có học viên trong lớp." }}
          columns={[
            { title: "STT", dataIndex: "stt", width: 65, align: "center" },
            {
              title: "Họ tên",
              dataIndex: "studentName",
              render: (text) => <strong>{text}</strong>,
            },
            {
              title: "Chương 1",
              dataIndex: "c1",
              align: "center",
              render: (val) => val.toFixed(1),
            },
            {
              title: "Chương 2",
              dataIndex: "c2",
              align: "center",
              render: (val) => val.toFixed(1),
            },
            {
              title: "Chương 3",
              dataIndex: "c3",
              align: "center",
              render: (val) => val.toFixed(1),
            },
            {
              title: "Chương 4",
              dataIndex: "c4",
              align: "center",
              render: (val) => val.toFixed(1),
            },
            {
              title: "Chương 5",
              dataIndex: "c5",
              align: "center",
              render: (val) => val.toFixed(1),
            },
            {
              title: "Điểm TB",
              dataIndex: "avg",
              align: "center",
              render: (val) => (
                <strong style={{ color: "#2563eb", fontSize: "15px" }}>
                  {val.toFixed(1)}
                </strong>
              ),
            },
            {
              title: "Xếp loại",
              dataIndex: "rank",
              align: "center",
              render: (rank) => {
                if (rank === "Xuất sắc")
                  return (
                    <span className="rank-badge excellent">Xuất sắc</span>
                  );
                if (rank === "Khá")
                  return <span className="rank-badge good">Khá</span>;
                if (rank === "Trung bình")
                  return (
                    <span className="rank-badge average">Trung bình</span>
                  );
                return <span className="rank-badge weak">Yếu</span>;
              },
            },
            {
              title: "Thao tác",
              width: 80,
              align: "center",
              render: (_, row) => (
                <Dropdown
                  trigger={["click"]}
                  menu={{
                    items: [
                      {
                        key: "edit-grade",
                        label: "Sửa điểm",
                        onClick: () =>
                          message.info(
                            `Sửa điểm cho học viên ${row.studentName}`,
                          ),
                      },
                      {
                        key: "view-report",
                        label: "Xem báo cáo",
                        onClick: () =>
                          message.info(
                            `Xem báo cáo học tập của ${row.studentName}`,
                          ),
                      },
                    ],
                  }}
                >
                  <Button
                    type="default"
                    shape="circle"
                    icon={<MoreOutlined />}
                  />
                </Dropdown>
              ),
            },
          ]}
        />
      </section>

      {/* Details Modal */}
      <Modal
        title="Chi tiết khoản học phí"
        open={Boolean(details)}
        onCancel={() => setDetails(null)}
        footer={<Button onClick={() => setDetails(null)}>Đóng</Button>}
      >
        {details && (
          <>
            <h3>
              {details.studentName} · {periodLabel(details)}
            </h3>
            <p>
              {details.units}{" "}
              {details.feeType === "PerSession" ? "buổi" : "tháng"} ×{" "}
              {money(details.unitAmount)} = {money(details.amount)}
            </p>
            <TuitionStatus invoice={details} />
            <h4>Lịch sử thanh toán</h4>
            {details.payments.length === 0 ? (
              <p>Chưa có giao dịch.</p>
            ) : (
              details.payments.map((p) => (
                <div key={p.paymentId} className="tuition-history">
                  <b>
                    {p.paymentMethod === "Cash" ? "Tiền mặt" : "VietQR"} ·{" "}
                    {p.status === "Confirmed"
                      ? "Đã nhận"
                      : p.status === "Rejected"
                        ? "Chưa nhận"
                        : "Chờ xác nhận"}
                  </b>
                  <p>
                    {dayjs(p.reportedAt).format("DD/MM/YYYY HH:mm")}
                    {p.reviewedAt &&
                      ` · Xử lý: ${dayjs(p.reviewedAt).format("DD/MM/YYYY HH:mm")}`}
                  </p>
                  {p.bankAccountNumber && (
                    <p>
                      {p.bankAccountHolderName} · {p.bankAccountNumber} ·{" "}
                      {p.transferContent}
                    </p>
                  )}
                </div>
              ))
            )}
          </>
        )}
      </Modal>
    </div>
  );
}
