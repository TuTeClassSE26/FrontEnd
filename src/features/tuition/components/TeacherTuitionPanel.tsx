import { TuitionPaymentConfirm } from './TuitionPaymentConfirm'
import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Input,
  Modal,
  Select,
  Spin,
  Table,
  message,
} from "antd";
import {
  BookOutlined,
  CalendarOutlined,
  CheckOutlined,
  CloseOutlined,
  DollarOutlined,
  PlusOutlined,
  ReadOutlined,
  RiseOutlined,
  SearchOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";

import { getApiErrorMessage } from "@/services/api/getApiErrorMessage";

import { useTuition } from "../hooks/useTuition";
import type { TuitionInvoice } from "../types/tuition.types";
import { money, periodLabel } from '../utils/tuitionPresentation'
import { TuitionStatus } from './TuitionDisplay'
import { TuitionRevenueChart } from "./TuitionRevenueChart";
import { TuitionDatesModal } from './TuitionDatesModal';
import "../tuition.css";

// Data for Chapter Scores Area Chart
export function TeacherTuitionPanel({ classId, feeType, students = [], totalStudents, studentsLoading = false }: { classId: string; feeType?: string; students?: { studentId: string; fullName: string }[]; totalStudents?: number; studentsLoading?: boolean }) {
  const { query, action } = useTuition(classId);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [details, setDetails] = useState<TuitionInvoice | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [dateStudent, setDateStudent] = useState<TuitionInvoice | null>(null);

  useEffect(() => {
    setDetails(null);
    setSearch("");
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

  const totalStudentsCount = totalStudents || realStudents.length || new Set(invoices.map(i => i.studentId)).size || 0;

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
    setIsSyncing(true);
    try { await query.refetch(); } finally { setIsSyncing(false); }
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
              <strong className="stat-score-num">Chưa có dữ liệu</strong>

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
            <strong className="stat-score-num text-green">Chưa có dữ liệu</strong>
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
            <strong className="stat-score-num">Chưa có dữ liệu</strong>
            <span className="stat-label">Tổng số chương</span>
          </div>
        </div>
      </section>

      <TuitionRevenueChart invoices={invoices} />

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
              Cập nhật học phí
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
                { value: "Draft", label: "Tạm tính" },
                { value: "Review", label: "Chờ kiểm tra 48 giờ" },
                { value: "Unpaid", label: "Chưa nộp" },
                { value: "Pending", label: "Chờ xác nhận" },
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
                filteredInvoices.findIndex((i) => i.invoiceId === invoice.invoiceId) +
                1,
            },
            { title: "Họ tên", dataIndex: "studentName", render: (text) => <strong>{text}</strong> },
            { title: "Khoản thu", render: (_, i) => periodLabel(i) },
            { title: "Số tiền", render: (_, i) => money(i.amount) },
            {
              title: "Hạn thanh toán",
              render: (_, i) => i.status === "Draft" || i.status === "Review" ? (i.reviewDeadline ? `Kiểm tra đến ${dayjs(i.reviewDeadline).format("DD/MM HH:mm")}` : "Chưa phát hành") : dayjs(i.dueDate).format("DD/MM/YYYY"),
            },
            {
              title: "Trạng thái",
              render: (_, i) => <TuitionStatus invoice={i} />,
            },
            {
              title: "Thao tác",
              render: (_, i) => (
                <div className="tuition-row-actions">
                  <Button size="small" onClick={() => setDateStudent(i)}>Ngày tính học phí</Button>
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
              ),
            },
          ]}
        />
      </section>

      <TuitionDatesModal classId={classId} student={dateStudent} onClose={() => setDateStudent(null)} />
      {/* Details Modal */}
      <Modal className="tuition-modal" centered styles={{ body: { maxHeight: "calc(100dvh - 180px)", overflowY: "auto" } }}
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
              {details.sessions?.length || details.feeType === "PerSession" ? "buổi" : "tháng"} ×{" "}
              {money(details.unitAmount)} = {money(details.amount)}
            </p>
            <TuitionStatus invoice={details} />
            {details.status === 'Review' && details.reviewDeadline && <p>Kiểm tra đến {dayjs(details.reviewDeadline).format('DD/MM/YYYY HH:mm')}; sau đó tự phát hành.</p>}
            {!!details.sessions?.length && <details><summary>Các buổi tính học phí</summary>{details.sessions.map(s =>
              <p key={s.sessionId}>{dayjs(s.startDateTime).format('DD/MM/YYYY')} · {money(s.unitAmount)}</p>)}</details>}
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
