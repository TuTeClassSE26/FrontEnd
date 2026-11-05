import { Alert, Button, DatePicker, Input, Modal, Spin, Tag } from "antd";
import {
  CalendarOutlined,
  CheckCircleOutlined,
  CheckOutlined,
  EyeOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { useMemo } from "react";
import { money } from "../utils/tuitionPresentation";
import { useTuitionDates } from "../hooks/useTuitionDates";
import { useTuition } from "../hooks/useTuition";

export function TuitionDatesModal({
  classId,
  student,
  onClose,
}: {
  classId: string;
  student: { studentId: string; studentName: string } | null;
  onClose: () => void;
}) {
  const {
    startDate,
    setStart,
    endDate,
    setEnd,
    reason,
    setReason,
    busy,
    preview,
    setPreview,
    error,
    submit,
  } = useTuitionDates(classId, student, onClose);

  const { query: tuitionQuery } = useTuition(classId);
  const studentInvoices = useMemo(() => {
    if (!student?.studentId || !tuitionQuery.data) return [];
    return tuitionQuery.data.filter((i) => i.studentId === student.studentId);
  }, [student?.studentId, tuitionQuery.data]);

  const lockedStudentInvoices = useMemo(() => {
    return studentInvoices.filter((i) => i.status !== "Draft");
  }, [studentInvoices]);



  const studentLockedEnd = useMemo(() => {
    if (lockedStudentInvoices.length === 0) return null;
    let maxDate: dayjs.Dayjs | null = null;
    for (const inv of lockedStudentInvoices) {
      if (inv.periodEnd) {
        const pEnd = dayjs(inv.periodEnd);
        if (pEnd.isValid() && (!maxDate || pEnd.isAfter(maxDate))) maxDate = pEnd;
      }
      if (inv.sessions && inv.sessions.length > 0) {
        for (const s of inv.sessions) {
          const sDate = dayjs(s.startDateTime);
          if (sDate.isValid() && (!maxDate || sDate.isAfter(maxDate))) maxDate = sDate;
        }
      }
    }
    return maxDate;
  }, [lockedStudentInvoices]);

  return (
    <Modal
      open={Boolean(student)}
      title={
        <div className="tuition-modal-header-title">
          <span className="tuition-modal-icon-badge orange">
            <CalendarOutlined />
          </span>
          <div>
            <div className="tuition-modal-main-title">Ngày tính học phí</div>
            <div className="tuition-modal-sub-title">
              Học viên: <strong>{student?.studentName ?? ""}</strong>
            </div>
          </div>
        </div>
      }
      centered
      className="tuition-modal tuition-dates-modal"
      width={580}
      styles={{
        body: {
          maxHeight: "calc(100dvh - 180px)",
          overflowY: "auto",
          padding: "16px 24px 20px",
        },
      }}
      onCancel={onClose}
      footer={
        <div className="tuition-dates-footer">
          <Button onClick={onClose}>Hủy</Button>
          <Button
            disabled={!startDate || !reason.trim()}
            loading={busy}
            icon={<EyeOutlined />}
            onClick={() => void submit(false)}
          >
            Xem trước
          </Button>
          <Button
            type="primary"
            disabled={!preview}
            loading={busy}
            icon={<CheckOutlined />}
            onClick={() => void submit(true)}
          >
            Lưu điều chỉnh
          </Button>
        </div>
      }
    >
      <Spin spinning={busy}>
        <div className="tuition-dates-container">


          <div className="tuition-dates-grid">
            <div className="tuition-form-item">
              <label className="tuition-form-label">
                Ngày bắt đầu học thực tế <span className="req">*</span>
              </label>
              <DatePicker
                className="tuition-date-picker"
                value={startDate ? dayjs(startDate) : null}
                format="DD/MM/YYYY"
                allowClear={false}
                placeholder="Chọn ngày bắt đầu"
                disabledDate={(current) => {
                  if (!current || !studentLockedEnd) return false;
                  return current.isBefore(studentLockedEnd, "day") || current.isSame(studentLockedEnd, "day");
                }}
                onChange={(value) => {
                  setStart(value?.format("YYYY-MM-DD") ?? "");
                  setPreview(null);
                }}
              />
                <span className="tuition-form-help">
                  Mặc định lấy từ buổi đầu tiên tham gia lớp
                </span>
            </div>

            <div className="tuition-form-item">
              <label className="tuition-form-label">
                Ngày học cuối cùng (nếu có)
              </label>
              <DatePicker
                className="tuition-date-picker"
                value={endDate ? dayjs(endDate) : null}
                format="DD/MM/YYYY"
                placeholder="Để trống nếu đang học"
                allowClear
                disabledDate={(current) => {
                  if (!current) return false;
                  if (startDate && current.isBefore(dayjs(startDate), "day")) return true;
                  if (studentLockedEnd && (current.isBefore(studentLockedEnd, "day") || current.isSame(studentLockedEnd, "day"))) {
                    return true;
                  }
                  return false;
                }}
                onChange={(value) => {
                  setEnd(value?.format("YYYY-MM-DD") ?? null);
                  setPreview(null);
                }}
              />
              <span className="tuition-form-help">
                Bỏ trống nếu học viên vẫn đang theo học bình thường
              </span>
            </div>
          </div>

          <div className="tuition-form-item">
            <label className="tuition-form-label">
              Lý do điều chỉnh <span className="req">*</span>
            </label>
            <Input.TextArea
              value={reason}
              maxLength={1000}
              rows={3}
              showCount
              placeholder="Nhập lý do thay đổi ngày tính học phí (VD: Học sinh vào học muộn, bảo lưu, chuyển lớp...)"
              onChange={(e) => {
                setReason(e.target.value);
                setPreview(null);
              }}
            />
          </div>

          {error && (
            <Alert
              type="error"
              showIcon
              message={error}
              className="tuition-form-error"
            />
          )}

          {preview && (
            <div className="tuition-preview-box">
              <div className="preview-header">
                <CheckCircleOutlined style={{ color: "#16a34a" }} />
                <span>Kết quả dự kiến sau điều chỉnh:</span>
              </div>
              {preview.invoices.length > 0 ? (
                <div className="preview-invoices-list">
                  {preview.invoices.map((i) => (
                    <div key={i.invoiceId} className="preview-invoice-row">
                      <div className="preview-amount-change">
                        <span className="before-amount">{money(i.before)}</span>
                        <span className="arrow">→</span>
                        <span className="after-amount">{money(i.after)}</span>
                      </div>
                      <div className="preview-tags">
                        {i.addedSessions > 0 && (
                          <Tag color="green">+{i.addedSessions} buổi</Tag>
                        )}
                        {i.removedSessions > 0 && (
                          <Tag color="volcano">-{i.removedSessions} buổi</Tag>
                        )}
                        {i.addedSessions === 0 && i.removedSessions === 0 && (
                          <Tag color="default">Không đổi số buổi</Tag>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="preview-empty-text">
                  Không thay đổi khoản đã có. Kỳ chưa phát hành sẽ được tính lại theo ngày mới.
                </p>
              )}
            </div>
          )}
        </div>
      </Spin>
    </Modal>
  );
}
