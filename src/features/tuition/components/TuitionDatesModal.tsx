import { Alert, Button, DatePicker, Input, Modal, Spin, Tag } from "antd";
import {
  CalendarOutlined,
  CheckCircleOutlined,
  CheckOutlined,
  LoadingOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { money } from "../utils/tuitionPresentation";
import { useTuitionDates } from "../hooks/useTuitionDates";

export function TuitionDatesModal({
  classId,
  student,
  onClose,
}: {
  classId: string;
  student: { studentId: string; studentName: string; invoiceId?: string | null } | null;
  onClose: () => void;
}) {
  const {
    startDate,
    setStart,
    endDate,
    setEnd,
    reason,
    setReason,
    isLoading,
    isPreviewing,
    isSaving,
    preview,
    setPreview,
    minStartDate,
    cycleNumber,
    editable,
    lockedReason,
    canSave,
    error,
    submit,
  } = useTuitionDates(classId, student, onClose);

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
            type="primary"
            disabled={!canSave}
            loading={isSaving}
            icon={<CheckOutlined />}
            onClick={() => void submit(true)}
          >
            Lưu điều chỉnh
          </Button>
        </div>
      }
    >
      <Spin spinning={isLoading || isSaving}>
        <div className="tuition-dates-container">
          {!editable && !isLoading && lockedReason && (
            <Alert type="warning" showIcon message={lockedReason} className="tuition-form-error" />
          )}

          <div className="tuition-dates-grid">
            <div className="tuition-form-item">
              <label className="tuition-form-label">
                Ngày bắt đầu kỳ{cycleNumber ? ` (kỳ ${cycleNumber})` : ""}
              </label>
              <DatePicker
                className="tuition-date-picker"
                value={startDate ? dayjs(startDate) : null}
                format="DD/MM/YYYY"
                allowClear={false}
                disabled={!editable}
                disabledDate={(current) => {
                  if (!current) return false;
                  if (minStartDate && current.isBefore(dayjs(minStartDate), "day")) return true;
                  if (endDate && current.isAfter(dayjs(endDate), "day")) return true;
                  return false;
                }}
                onChange={(value) => {
                  if (!value) return;
                  setStart(value.format("YYYY-MM-DD"));
                  setPreview(null);
                }}
              />
              <span className="tuition-form-help">
                {minStartDate
                  ? `Học phí của kỳ tính từ ngày này (sau ${dayjs(minStartDate).subtract(1, "day").format("DD/MM/YYYY")})`
                  : "Học phí của kỳ tính từ ngày này"}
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
                disabled={!editable}
                disabledDate={(current) =>
                  Boolean(current && startDate && current.isBefore(dayjs(startDate), "day"))
                }
                onChange={(value) => {
                  setEnd(value?.format("YYYY-MM-DD") ?? null);
                  setPreview(null);
                }}
              />
              <span className="tuition-form-help">
                Học phí tính các buổi đã hoàn thành từ ngày bắt đầu kỳ đến ngày này. Bỏ trống nếu học viên vẫn đang theo học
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
              disabled={!editable}
              placeholder="Nhập lý do thay đổi ngày tính học phí (VD: Học sinh nghỉ học, bận việc, bảo lưu, chuyển lớp...)"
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

          {isPreviewing && (
            <p className="preview-empty-text">
              <LoadingOutlined /> Đang tính lại học phí…
            </p>
          )}

          {preview && !isPreviewing && (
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
