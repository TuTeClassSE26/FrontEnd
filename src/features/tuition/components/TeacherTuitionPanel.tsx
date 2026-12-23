import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  DatePicker,
  Input,
  Modal,
  Select,
  Spin,
  Table,
  Tag,
  message,
} from "antd";
import {
  BankOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  CloseOutlined,
  DollarOutlined,
  FileTextOutlined,
  HistoryOutlined,
  SearchOutlined,
  UserOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";

import { getApiErrorMessage } from "@/services/api/getApiErrorMessage";
import { useTuition } from "../hooks/useTuition";
import type { TuitionInvoice } from "../types/tuition.types";
import {
  buildTuitionPeriodFilterOptions,
  formatTuitionCountdown,
  money,
  periodLabel,
  tuitionIssueHint,
  tuitionPeriodInfo,
} from "../utils/tuitionPresentation";
import { useTuitionClock } from "../hooks/useTuitionClock";
import { TuitionStatus } from "./TuitionDisplay";
import { TuitionRevenueChart } from "./TuitionRevenueChart";
import { TuitionDatesModal } from "./TuitionDatesModal";
import { TuitionPaymentConfirm } from "./TuitionPaymentConfirm";
import "../tuition.css";

export function TeacherTuitionPanel({
  classId,
  feeType,
}: {
  classId: string;
  feeType?: string;
}) {
  const { query, action, changeDueDate } = useTuition(classId);
  const invoicesForClock = query.data ?? [];
  const now = useTuitionClock(invoicesForClock.some((invoice) => invoice.status === "Review"));

  const [search, setSearch] = useState("");
  const [periodFilter, setPeriodFilter] = useState("All");
  const [status, setStatus] = useState("All");
  const [details, setDetails] = useState<TuitionInvoice | null>(null);
  const [dateStudent, setDateStudent] = useState<TuitionInvoice | null>(null);

  useEffect(() => {
    setDetails(null);
    setSearch("");
    setPeriodFilter("All");
    setStatus("All");
  }, [classId]);

  const invoices = query.data ?? [];
  const periodFilterMeta = useMemo(
    () => buildTuitionPeriodFilterOptions(invoices, feeType),
    [invoices, feeType],
  );

  const filteredInvoices = invoices.filter((i) => {
    const matchesSearch = i.studentName
      .toLocaleLowerCase("vi")
      .includes(search.toLocaleLowerCase("vi"));
    const matchesPeriod =
      periodFilter === "All" || tuitionPeriodInfo(i).key === periodFilter;
    const matchesStatus = status === "All" || i.status === status;
    return matchesSearch && matchesPeriod && matchesStatus;
  });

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

  if (query.isLoading)
    return (
      <div className="tuition-state">
        <Spin /> Đang tải dữ liệu học phí...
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
            <Input
              prefix={<SearchOutlined />}
              placeholder="Tìm kiếm học viên..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="tuition-search-input"
            />
            <Select
              aria-label="Lọc theo tháng hoặc kỳ"
              value={periodFilter}
              onChange={setPeriodFilter}
              options={periodFilterMeta.options}
              className="tuition-period-select"
            />
            <Select
              aria-label="Lọc theo trạng thái"
              value={status}
              onChange={setStatus}
              options={[
                { value: "All", label: "Tất cả" },
                { value: "Review", label: "Hạn sửa" },
                { value: "Unpaid", label: "Chưa nộp" },
                { value: "Pending", label: "Xác nhận" },
                { value: "Paid", label: "Đã nộp" },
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
          locale={{
            emptyText:
              invoices.length === 0
                ? "Chưa có khoản học phí trong lớp."
                : "Không có khoản học phí phù hợp.",
          }}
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
            {
              title: "Khoản thu",
              render: (_, i) => {
                const info = tuitionPeriodInfo(i);
                return (
                  <div className="tuition-period-cell">
                    <strong>{info.title}</strong>
                    {info.subtitle ? <small>{info.subtitle}</small> : null}
                  </div>
                );
              },
            },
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

      <TuitionDatesModal
        classId={classId}
        student={dateStudent ? { studentId: dateStudent.studentId, studentName: dateStudent.studentName, invoiceId: dateStudent.invoiceId } : null}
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
