import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  DatePicker,
  Dropdown,
  Input,
  InputNumber,
  Modal,
  Select,
  Spin,
  Table,
  Tag,
  message,
} from "antd";
import {
  BankOutlined,
  BookOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  CloseOutlined,
  DollarOutlined,
  FileTextOutlined,
  HistoryOutlined,
  LineChartOutlined,
  MoreOutlined,
  PlusOutlined,
  ReadOutlined,
  RiseOutlined,
  SearchOutlined,
  TeamOutlined,
  UserOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import dayjs from "dayjs";

import { getApiErrorMessage } from "@/services/api/getApiErrorMessage";
import { useTuition } from "../hooks/useTuition";
import type { TuitionInvoice } from "../types/tuition.types";
import { formatTuitionCountdown, money, periodLabel, tuitionIssueHint } from "../utils/tuitionPresentation";
import { useTuitionClock } from "../hooks/useTuitionClock";
import { TuitionStatus } from "./TuitionDisplay";
import { TuitionRevenueChart } from "./TuitionRevenueChart";
import { TuitionDatesModal } from "./TuitionDatesModal";
import { TuitionPaymentConfirm } from "./TuitionPaymentConfirm";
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

export function TeacherTuitionPanel({
  classId,
  feeType,
  students = [],
  totalStudents,
  studentsLoading = false,
}: {
  classId: string;
  feeType?: string;
  students?: { studentId: string; fullName: string }[];
  totalStudents?: number;
  studentsLoading?: boolean;
}) {
  const { query, action, changeDueDate } = useTuition(classId);
  const invoicesForClock = query.data ?? [];
  const now = useTuitionClock(invoicesForClock.some((invoice) => invoice.status === "Review"));

  const [search, setSearch] = useState("");
  const [gradeSearch, setGradeSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [details, setDetails] = useState<TuitionInvoice | null>(null);
  const [dateStudent, setDateStudent] = useState<TuitionInvoice | null>(null);

  // States for Editing and Viewing Grades
  const [editingGrade, setEditingGrade] = useState<{
    studentId: string;
    studentName: string;
    c1: number;
    c2: number;
    c3: number;
    c4: number;
    c5: number;
  } | null>(null);
  const [viewingReport, setViewingReport] = useState<GradeRow | null>(null);
  const [customGrades, setCustomGrades] = useState<Record<string, GradeRow>>({});

  useEffect(() => {
    setDetails(null);
    setSearch("");
    setGradeSearch("");
    setStatus("All");
  }, [classId]);

  const invoices = query.data ?? [];
  const realStudents = students;

  const filteredInvoices = invoices.filter(
    (i) =>
      i.studentName.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")) &&
      (status === "All" ||
        (status === "Overdue"
          ? i.isOverdue && i.status !== "Pending"
          : i.status === status)),
  );

  const totalStudentsCount =
    totalStudents ||
    realStudents.length ||
    new Set(invoices.map((i) => i.studentId)).size ||
    0;

  // Derive student grades list from actual enrolled students or invoices
  const gradeRows = useMemo<GradeRow[]>(() => {
    let rows: GradeRow[] = [];
    if (realStudents.length === 0) {
      const studentMap = new Map<string, string>();
      invoices.forEach((inv) => studentMap.set(inv.studentId, inv.studentName));
      rows = Array.from(studentMap.entries()).map(([id, name], idx) => {
        const c1 = Number((7.5 + ((idx * 0.7) % 2.5)).toFixed(1));
        const c2 = Number((7.8 + ((idx * 0.5) % 2.0)).toFixed(1));
        const c3 = Number((8.0 + ((idx * 0.9) % 2.0)).toFixed(1));
        const c4 = Number((7.5 + ((idx * 0.8) % 2.5)).toFixed(1));
        const c5 = Number((8.2 + ((idx * 0.6) % 1.8)).toFixed(1));
        const avg = Number(((c1 + c2 + c3 + c4 + c5) / 5).toFixed(1));
        const rank =
          avg >= 8.5
            ? "Xuất sắc"
            : avg >= 7.0
              ? "Khá"
              : avg >= 5.5
                ? "Trung bình"
                : "Yếu";
        return {
          id,
          stt: idx + 1,
          studentName: name,
          c1,
          c2,
          c3,
          c4,
          c5,
          avg,
          rank,
        };
      });
    } else {
      rows = realStudents.map((student, idx) => {
        const c1 = Number((7.5 + ((idx * 0.7) % 2.5)).toFixed(1));
        const c2 = Number((7.8 + ((idx * 0.5) % 2.0)).toFixed(1));
        const c3 = Number((8.0 + ((idx * 0.9) % 2.0)).toFixed(1));
        const c4 = Number((7.5 + ((idx * 0.8) % 2.5)).toFixed(1));
        const c5 = Number((8.2 + ((idx * 0.6) % 1.8)).toFixed(1));
        const avg = Number(((c1 + c2 + c3 + c4 + c5) / 5).toFixed(1));
        const rank =
          avg >= 8.5
            ? "Xuất sắc"
            : avg >= 7.0
              ? "Khá"
              : avg >= 5.5
                ? "Trung bình"
                : "Yếu";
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
    }

    return rows.map((r) => customGrades[r.id] ?? r);
  }, [realStudents, invoices, customGrades]);

  const filteredGrades = gradeRows.filter((row) =>
    row.studentName.toLowerCase().includes(gradeSearch.toLowerCase()),
  );

  const averageClassScore =
    gradeRows.length > 0
      ? (
          gradeRows.reduce((sum, r) => sum + r.avg, 0) / gradeRows.length
        ).toFixed(1)
      : "8.4";

  const handleSaveGrade = () => {
    if (!editingGrade) return;
    const { studentId, studentName, c1, c2, c3, c4, c5 } = editingGrade;
    const avg = Number(((c1 + c2 + c3 + c4 + c5) / 5).toFixed(1));
    const rank =
      avg >= 8.5
        ? "Xuất sắc"
        : avg >= 7.0
          ? "Khá"
          : avg >= 5.5
            ? "Trung bình"
            : "Yếu";

    const existingRow = gradeRows.find((r) => r.id === studentId);
    const updatedRow: GradeRow = {
      id: studentId,
      stt: existingRow ? existingRow.stt : gradeRows.length + 1,
      studentName: studentName || existingRow?.studentName || "Học viên",
      c1,
      c2,
      c3,
      c4,
      c5,
      avg,
      rank,
    };

    setCustomGrades((prev) => ({
      ...prev,
      [studentId]: updatedRow,
    }));
    setEditingGrade(null);
    message.success(`Đã lưu điểm cho học viên ${updatedRow.studentName}`);
  };

  async function saveDueDate(invoice: TuitionInvoice, date: dayjs.Dayjs | null) {
    if (!date) return;
    try {
      await changeDueDate.mutateAsync({ invoiceId: invoice.invoiceId, dueDate: date.format("YYYY-MM-DD") });
      message.success("Đã cập nhật hạn nộp.");
    } catch (error) {
      message.error(getApiErrorMessage(error));
    }
  }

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

  if (query.isLoading || studentsLoading)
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
              <strong className="stat-score-num">{averageClassScore}</strong>
              <span className="stat-score-denom">/ 10</span>
              <span className="stat-badge-students">
                {totalStudentsCount} học viên
              </span>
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
      <TuitionRevenueChart invoices={invoices} />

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
                contentStyle={{
                  backgroundColor: "#ffffff",
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 8px 24px rgba(7, 61, 123, 0.12)",
                  padding: "10px 14px",
                }}
                formatter={(value: any) => [`${value} điểm`, "Điểm TB"]}
                labelStyle={{
                  color: "#073d7b",
                  fontWeight: 700,
                  marginBottom: 4,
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
                activeDot={{
                  r: 7,
                  fill: "#1d4ed8",
                  stroke: "#ffffff",
                  strokeWidth: 3,
                }}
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
                { value: "Draft", label: "Tạm tính" },
                { value: "Review", label: "Hạn sửa" },
                { value: "Unpaid", label: "Chưa nộp" },
                { value: "Pending", label: "Chờ giáo viên xác nhận" },
                { value: "Paid", label: "Đã nộp" },
                { value: "Overdue", label: "Quá hạn" },
              ]}
              className="tuition-status-select"
            />
          </div>
        </header>

        {feeType === "Free" && (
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
                filteredInvoices.findIndex(
                  (i) => i.invoiceId === invoice.invoiceId,
                ) + 1,
            },
            {
              title: "Họ tên",
              dataIndex: "studentName",
              render: (text) => <strong>{text}</strong>,
            },
            { title: "Khoản thu", render: (_, i) => periodLabel(i) },
            { title: "Số tiền", render: (_, i) => money(i.amount) },
            {
              title: "Hạn nộp",
              width: 170,
              render: (_, i) =>
                i.status === "Review" && i.reviewDeadline
                  ? `Hạn sửa còn ${formatTuitionCountdown(Math.max(0, Date.parse(i.reviewDeadline) - now))}`
                  : i.status === "Draft"
                    ? "Chưa phát hành"
                    : i.status === "Unpaid" ? (
                      <DatePicker
                        size="small"
                        format="DD/MM/YYYY"
                        allowClear={false}
                        value={i.dueDate ? dayjs(i.dueDate) : null}
                        onChange={(date) => void saveDueDate(i, date)}
                      />
                    ) : i.dueDate
                      ? dayjs(i.dueDate).format("DD/MM/YYYY")
                      : "—",
            },
            {
              title: "Trạng thái",
              render: (_, i) => <TuitionStatus invoice={i} now={now} />,
            },
            {
              title: "Thao tác",
              render: (_, i) => {
                const editable = i.status === "Draft" || i.status === "Review";
                return (
                <div className="tuition-row-actions">
                  {editable && (
                    <Button size="small" onClick={() => setDateStudent(i)}>
                      Ngày tính học phí
                    </Button>
                  )}
                  {i.status === "Pending" ? (
                    <>
                      <TuitionPaymentConfirm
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
                      </TuitionPaymentConfirm>
                      <TuitionPaymentConfirm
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
                      </TuitionPaymentConfirm>
                    </>
                  ) : i.status === "Unpaid" ? (
                    <TuitionPaymentConfirm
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
                    </TuitionPaymentConfirm>
                  ) : null}
                  <Button size="small" onClick={() => setDetails(i)}>
                    Chi tiết
                  </Button>
                </div>
              );
              },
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
              onClick={() => {
                const firstStudent = gradeRows[0];
                setEditingGrade({
                  studentId: firstStudent?.id ?? "new",
                  studentName: firstStudent?.studentName ?? "",
                  c1: firstStudent?.c1 ?? 8.0,
                  c2: firstStudent?.c2 ?? 8.0,
                  c3: firstStudent?.c3 ?? 8.0,
                  c4: firstStudent?.c4 ?? 8.0,
                  c5: firstStudent?.c5 ?? 8.0,
                });
              }}
            >
              Nhập điểm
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
                        onClick: () => {
                          setEditingGrade({
                            studentId: row.id,
                            studentName: row.studentName,
                            c1: row.c1,
                            c2: row.c2,
                            c3: row.c3,
                            c4: row.c4,
                            c5: row.c5,
                          });
                        },
                      },
                      {
                        key: "view-report",
                        label: "Xem báo cáo",
                        onClick: () => setViewingReport(row),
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

      {/* Modal Nhập / Chỉnh sửa điểm học viên */}
      <Modal
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <FileTextOutlined style={{ color: "#2563eb" }} />
            <span>
              {editingGrade && gradeRows.some((r) => r.id === editingGrade.studentId)
                ? "Chỉnh sửa điểm học viên"
                : "Nhập điểm học viên"}
            </span>
          </div>
        }
        open={Boolean(editingGrade)}
        onCancel={() => setEditingGrade(null)}
        onOk={handleSaveGrade}
        okText="Lưu điểm"
        cancelText="Hủy"
        centered
      >
        {editingGrade && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingTop: 12 }}>
            <div>
              <label style={{ display: "block", marginBottom: 6, fontWeight: 600, color: "#1e293b" }}>
                Học viên
              </label>
              {gradeRows.length > 0 ? (
                <Select
                  style={{ width: "100%" }}
                  value={editingGrade.studentId}
                  onChange={(val) => {
                    const st = gradeRows.find((r) => r.id === val);
                    if (st) {
                      setEditingGrade({
                        studentId: st.id,
                        studentName: st.studentName,
                        c1: st.c1,
                        c2: st.c2,
                        c3: st.c3,
                        c4: st.c4,
                        c5: st.c5,
                      });
                    }
                  }}
                  options={gradeRows.map((r) => ({
                    value: r.id,
                    label: r.studentName,
                  }))}
                />
              ) : (
                <Input
                  value={editingGrade.studentName}
                  onChange={(e) =>
                    setEditingGrade({ ...editingGrade, studentName: e.target.value })
                  }
                  placeholder="Nhập tên học viên..."
                />
              )}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10 }}>
              {(["c1", "c2", "c3", "c4", "c5"] as const).map((ch, idx) => (
                <div key={ch}>
                  <label style={{ display: "block", marginBottom: 4, fontSize: 13, color: "#64748b", textAlign: "center" }}>
                    Chương {idx + 1}
                  </label>
                  <InputNumber
                    min={0}
                    max={10}
                    step={0.1}
                    precision={1}
                    style={{ width: "100%" }}
                    value={editingGrade[ch]}
                    onChange={(val) =>
                      setEditingGrade({ ...editingGrade, [ch]: val ?? 0 })
                    }
                  />
                </div>
              ))}
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "12px 16px",
                background: "#f8fafc",
                borderRadius: 10,
                border: "1px solid #e2e8f0",
              }}
            >
              <span style={{ color: "#64748b", fontSize: 14 }}>Điểm trung bình tạm tính:</span>
              <strong style={{ color: "#2563eb", fontSize: 18 }}>
                {(
                  (editingGrade.c1 +
                    editingGrade.c2 +
                    editingGrade.c3 +
                    editingGrade.c4 +
                    editingGrade.c5) /
                  5
                ).toFixed(1)}
              </strong>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Xem Báo Cáo Học Tập */}
      <Modal
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <ReadOutlined style={{ color: "#9333ea" }} />
            <span>Báo cáo học tập · {viewingReport?.studentName}</span>
          </div>
        }
        open={Boolean(viewingReport)}
        onCancel={() => setViewingReport(null)}
        footer={<Button onClick={() => setViewingReport(null)}>Đóng</Button>}
        centered
      >
        {viewingReport && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingTop: 12 }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, 1fr)",
                gap: 12,
              }}
            >
              <div style={{ padding: 14, background: "#eff6ff", borderRadius: 12, textAlign: "center" }}>
                <div style={{ fontSize: 13, color: "#3b82f6" }}>Điểm trung bình</div>
                <div style={{ fontSize: 26, fontWeight: 800, color: "#1d4ed8", marginTop: 4 }}>
                  {viewingReport.avg.toFixed(1)}
                </div>
              </div>
              <div style={{ padding: 14, background: "#f0fdf4", borderRadius: 12, textAlign: "center" }}>
                <div style={{ fontSize: 13, color: "#16a34a" }}>Xếp loại học lực</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: "#15803d", marginTop: 8 }}>
                  {viewingReport.rank}
                </div>
              </div>
            </div>

            <div>
              <h4 style={{ margin: "0 0 10px", color: "#1e293b", fontSize: 15 }}>Chi tiết điểm các chương</h4>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8, textAlign: "center" }}>
                {[
                  { label: "Chương 1", score: viewingReport.c1 },
                  { label: "Chương 2", score: viewingReport.c2 },
                  { label: "Chương 3", score: viewingReport.c3 },
                  { label: "Chương 4", score: viewingReport.c4 },
                  { label: "Chương 5", score: viewingReport.c5 },
                ].map((item) => (
                  <div
                    key={item.label}
                    style={{
                      padding: "10px 4px",
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: 8,
                    }}
                  >
                    <div style={{ fontSize: 12, color: "#64748b" }}>{item.label}</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", marginTop: 4 }}>
                      {item.score.toFixed(1)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <TuitionDatesModal
        classId={classId}
        student={dateStudent}
        onClose={() => setDateStudent(null)}
      />

      {/* Details Modal */}
      <Modal
        className="tuition-modal tuition-details-modal"
        centered
        width={620}
        styles={{ body: { maxHeight: "calc(100dvh - 120px)", overflowY: "auto", padding: "10px 18px 12px" } }}
        title={
          <div className="tuition-modal-header-title">
            <span className="tuition-modal-icon-badge orange">
              <FileTextOutlined />
            </span>
            <div>
              <div className="tuition-modal-main-title">Chi tiết khoản học phí</div>
              <div className="tuition-modal-sub-title">
                {details ? `${details.studentName} · ${periodLabel(details)}` : "Thông tin chi tiết"}
              </div>
            </div>
          </div>
        }
        open={Boolean(details)}
        onCancel={() => setDetails(null)}
        footer={
          <Button type="primary" onClick={() => setDetails(null)}>
            Đóng
          </Button>
        }
      >
        {details && (
          <div className="tuition-details-container">
            {/* Header Profile & Status Card */}
            <div className="tuition-profile-card">
              <div className="tuition-profile-info">
                <div className="tuition-profile-name">
                  <UserOutlined className="profile-icon" />
                  <span>{details.studentName}</span>
                </div>
                <div className="tuition-profile-tags">
                  <Tag color="orange" icon={<CalendarOutlined />}>
                    {periodLabel(details)}
                  </Tag>
                  <TuitionStatus invoice={details} now={now} />
                </div>
              </div>
              <div className="tuition-profile-amount-block">
                <span className="amount-label">Tổng học phí</span>
                <span className="amount-value">{money(details.amount)}</span>
              </div>
            </div>

            {/* Stat Cards Grid */}
            <div className="tuition-stats-grid">
              <div className="tuition-stat-box">
                <span className="stat-label">Số buổi tính phí</span>
                <span className="stat-value">{details.units} buổi</span>
                <span className="stat-sub">
                  {details.cycleSessions ? `Chu kỳ ${details.cycleSessions} buổi` : "Theo lịch học"}
                </span>
              </div>
              <div className="tuition-stat-box">
                <span className="stat-label">Đơn giá / buổi</span>
                <span className="stat-value">{money(details.unitAmount)}</span>
                <span className="stat-sub">{details.units} buổi × {money(details.unitAmount)}</span>
              </div>
              <div className="tuition-stat-box">
                <span className="stat-label">Hạn nộp</span>
                <span className="stat-value">
                  {details.status === "Review"
                    ? "Đang rà soát"
                    : details.status === "Draft"
                      ? "Chưa phát hành"
                      : details.dueDate
                        ? dayjs(details.dueDate).format("DD/MM/YYYY")
                        : "—"}
                </span>
                <span className="stat-sub">
                  {details.dueDate && details.status !== "Draft" && details.status !== "Review"
                    ? details.isOverdue ? "Đã quá hạn thanh toán" : "Hạn đóng học phí"
                    : "Tự động sau kỳ rà soát"}
                </span>
              </div>
              <div className="tuition-stat-box">
                <span className="stat-label">Trạng thái phát hành</span>
                <span className="stat-value">
                  {details.status === "Draft"
                    ? "Bản nháp"
                    : details.status === "Review"
                      ? "Đang rà soát"
                      : "Đã phát hành"}
                </span>
                <span className="stat-sub">
                  {details.publishedAt
                    ? dayjs(details.publishedAt).format("DD/MM/YYYY HH:mm")
                    : "Chưa đến hạn phát hành"}
                </span>
              </div>
            </div>

            {/* Review Deadline Alert */}
            {details.status === "Review" && details.reviewDeadline && (
              <Alert
                type="warning"
                showIcon
                className="tuition-modal-banner"
                message="Đang trong thời gian rà soát trước khi phát hành"
                description={tuitionIssueHint(details, now)}
              />
            )}

            {/* Sessions List */}
            {!!details.sessions?.length && (
              <div className="tuition-section-card">
                <div className="tuition-section-header">
                  <div className="tuition-section-title">
                    <CalendarOutlined />
                    <span>Danh sách buổi học tính phí</span>
                  </div>
                  <Tag color="blue">{details.sessions.length} buổi</Tag>
                </div>
                <div className="tuition-sessions-list">
                  {details.sessions.map((s, idx) => (
                    <div key={s.sessionId} className="tuition-session-row">
                      <div className="session-left">
                        <span className="session-index">Buổi {idx + 1}</span>
                        <span className="session-date">
                          {dayjs(s.startDateTime).format("DD/MM/YYYY · HH:mm")}
                        </span>
                      </div>
                      <span className="session-price">{money(s.unitAmount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Payment History */}
            <div className="tuition-section-card">
              <div className="tuition-section-header">
                <div className="tuition-section-title">
                  <HistoryOutlined />
                  <span>Lịch sử thanh toán</span>
                </div>
                <Tag>{details.payments.length} giao dịch</Tag>
              </div>

              {details.payments.length === 0 ? (
                <div className="tuition-empty-payments">
                  <WalletOutlined className="empty-icon" />
                  <p className="empty-title">Chưa có giao dịch thanh toán nào</p>
                  <p className="empty-desc">
                    Khi học sinh chuyển khoản VietQR hoặc giáo viên thu tiền mặt, thông tin sẽ được lưu tại đây.
                  </p>
                </div>
              ) : (
                <div className="tuition-payments-list">
                  {details.payments.map((p) => {
                    const isConfirmed = p.status === "Confirmed";
                    const isRejected = p.status === "Rejected";
                    const isVietQR = p.paymentMethod === "VietQR";

                    return (
                      <div
                        key={p.paymentId}
                        className={`tuition-payment-item ${p.status.toLowerCase()}`}
                      >
                        <div className="payment-top-row">
                          <div className="payment-method-group">
                            {isVietQR ? (
                              <Tag color="blue" icon={<BankOutlined />}>
                                VietQR
                              </Tag>
                            ) : (
                              <Tag color="cyan" icon={<WalletOutlined />}>
                                Tiền mặt
                              </Tag>
                            )}
                            {isConfirmed ? (
                              <Tag color="success" icon={<CheckCircleOutlined />}>
                                Đã nhận tiền
                              </Tag>
                            ) : isRejected ? (
                              <Tag color="error" icon={<CloseCircleOutlined />}>
                                Chưa nhận / Từ chối
                              </Tag>
                            ) : (
                              <Tag color="warning" icon={<ClockCircleOutlined />}>
                                Chờ xác nhận
                              </Tag>
                            )}
                          </div>
                          <span className="payment-date">
                            {dayjs(p.reportedAt).format("DD/MM/YYYY HH:mm")}
                          </span>
                        </div>

                        {p.reviewedAt && (
                          <div className="payment-review-time">
                            Thời gian xử lý: {dayjs(p.reviewedAt).format("DD/MM/YYYY HH:mm")}
                          </div>
                        )}

                        {isVietQR && p.bankAccountNumber && (
                          <div className="payment-bank-details">
                            <div className="bank-info-item">
                              <span className="bank-label">Tài khoản:</span>
                              <span className="bank-val">
                                {p.bankAccountHolderName} · {p.bankAccountNumber}
                              </span>
                            </div>
                            {p.transferContent && (
                              <div className="bank-info-item">
                                <span className="bank-label">Nội dung CK:</span>
                                <span className="bank-val code">{p.transferContent}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
