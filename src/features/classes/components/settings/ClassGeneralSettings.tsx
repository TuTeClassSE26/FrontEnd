import {
  BarChartOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  CommentOutlined,
  DollarCircleOutlined,
  FlagOutlined,
  HourglassOutlined,
  InfoCircleOutlined,
  LockOutlined,
  PictureOutlined,
  SettingOutlined,
  UploadOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Button, Input, InputNumber, Radio, Select, Switch } from "antd";
import { useRef } from "react";
import type {
  ClassSettingsFlowController,
  FeeType,
  GradeLevel,
} from "@/features/classes/types/classSettings.types";
import { SESSION_DURATION_LIMITS } from "@/features/classes/utils/classSettings.utils";

function formatVnd(value: number) {
  return value <= 0 ? "0" : new Intl.NumberFormat("vi-VN").format(value);
}

function parseVnd(formattedValue: string) {
  const digits = formattedValue.replace(/[^\d]/g, "");
  return digits ? Number.parseInt(digits, 10) : 0;
}

interface ClassGeneralSettingsProps {
  flow: ClassSettingsFlowController;
  subjectName: string;
}

export function ClassGeneralSettings({
  flow,
  subjectName,
}: ClassGeneralSettingsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <section
        className="teacher-class-settings-card"
        aria-label="Thông tin lớp"
      >
        <div className="card-section-title">
          <InfoCircleOutlined className="icon-orange" />
          <span>THÔNG TIN LỚP</span>
        </div>
        <div className="info-grid">
          <div className="image-field-group">
            <label htmlFor="class-image-input">Ảnh lớp</label>
            <div className="image-upload-wrapper">
              <div className="image-preview-box">
                {flow.previewUrl ? (
                  <img
                    src={flow.previewUrl}
                    alt="Ảnh lớp đại diện"
                    className="class-image-img"
                  />
                ) : (
                  <div className="image-placeholder">
                    <PictureOutlined className="image-placeholder-icon" />
                    <span>Chưa có ảnh</span>
                  </div>
                )}
              </div>
              <div className="image-action-buttons">
                <input
                  ref={fileInputRef}
                  id="class-image-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="class-image-file-input"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void flow.handleImageSelect(file);
                  }}
                />
                <Button
                  type="default"
                  icon={<UploadOutlined />}
                  loading={flow.isUploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-change-image"
                >
                  Đổi ảnh
                </Button>
                <Button
                  type="default"
                  danger
                  onClick={flow.handleRemoveImage}
                  disabled={!flow.imageUrl && !flow.previewUrl}
                  className="btn-remove-image"
                >
                  Xóa ảnh
                </Button>
                <p className="image-hint">
                  JPG, PNG, WEBP
                  <br />
                  Tối đa 5 MB
                </p>
              </div>
            </div>
          </div>

          <div className="fields-col">
            <div className="form-item">
              <label htmlFor="class-name-input">
                Tên lớp <span className="req">*</span>
              </label>
              <Input
                id="class-name-input"
                value={flow.className}
                onChange={(event) => flow.setClassName(event.target.value)}
                maxLength={255}
                placeholder="Nhập tên lớp..."
                status={flow.fieldErrors.className ? "error" : ""}
              />
              <div className="field-footer">
                {flow.fieldErrors.className ? (
                  <span className="field-error-msg">
                    {flow.fieldErrors.className[0]}
                  </span>
                ) : (
                  <span />
                )}
                <span className="char-counter">
                  {flow.className.length}/255
                </span>
              </div>
            </div>
            <div className="form-item">
              <label htmlFor="subject-disabled-input">Môn học</label>
              <div className="disabled-input-wrapper">
                <Input
                  id="subject-disabled-input"
                  value={subjectName}
                  disabled
                  className="subject-disabled-input"
                />
                <span className="lock-badge">
                  <LockOutlined /> Không thể sửa
                </span>
              </div>
            </div>
            <div className="form-item">
              <label htmlFor="grade-level-select">
                Khối lớp <span className="req">*</span>
              </label>
              <Select
                id="grade-level-select"
                value={flow.gradeLevel}
                onChange={(value) => flow.setGradeLevel(value as GradeLevel)}
                options={flow.gradeLevelOptions.map((option) => ({
                  value: option.value,
                  label: option.displayLabel || option.label,
                }))}
                className="grade-select"
              />
            </div>
            <div className="form-item">
              <label htmlFor="description-textarea">Mô tả</label>
              <Input.TextArea
                id="description-textarea"
                value={flow.description}
                onChange={(event) => flow.setDescription(event.target.value)}
                maxLength={2000}
                rows={3}
                placeholder="Mô tả chi tiết về nội dung và lộ trình lớp học..."
              />
              <div className="field-footer">
                <span />
                <span className="char-counter">
                  {flow.description.length}/2000
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="settings-grid-layout">
        <section id="tuition-settings" className="teacher-class-settings-card" aria-label="Học phí">
          <div className="card-section-title">
            <DollarCircleOutlined className="icon-orange" />
            <span>HỌC PHÍ</span>
          </div>
          <div className="form-item">
            <label>
              Chu kỳ thu học phí <span className="req">*</span>
            </label>
            <Radio.Group
              value={flow.feeType}
              onChange={(event) =>
                flow.setFeeType(event.target.value as FeeType)
              }
              className="fee-type-radio-group"
            >
              <Radio value="Free" className="fee-radio-item">
                <div className="radio-label-content">
                  <strong>Miễn phí</strong>
                  <span>Học sinh không cần đóng học phí</span>
                </div>
              </Radio>
              <Radio value="Monthly" className="fee-radio-item">
                <div className="radio-label-content">
                  <strong>Cuối tháng</strong>
                  <span>Thu theo số buổi hoàn thành trong tháng</span>
                </div>
              </Radio>
              <Radio value="PerSession" className="fee-radio-item">
                <div className="radio-label-content">
                  <strong>Đủ số buổi</strong>
                  <span>Đếm riêng từng học sinh, kiểm tra 48 giờ trước phát hành</span>
                </div>
              </Radio>
            </Radio.Group>
          </div>
          <div className="form-item">
            <label htmlFor="fee-amount-input">
              {flow.settings.tuitionPerSessionPricing ? 'Học phí một buổi (VNĐ)' : 'Học phí theo cấu hình hiện tại (VNĐ)'} <span className="req">*</span>
            </label>
            <Input
              id="fee-amount-input"
              value={flow.feeType === "Free" ? "0" : formatVnd(flow.feeAmount)}
              onChange={(event) =>
                flow.setFeeAmount(parseVnd(event.target.value))
              }
              disabled={flow.feeType === "Free"}
              suffix="VNĐ"
              status={flow.fieldErrors.feeAmount ? "error" : ""}
            />
            <p className="fee-amount-hint">Nhập số tiền lớn hơn 0</p>
            {flow.feeType === "PerSession" && <>
              <label htmlFor="tuition-cycle">Chu kỳ thu học phí ({flow.feeType === "PerSession" ? "buổi" : "tháng"})</label>
              <InputNumber id="tuition-cycle" style={{ width: "100%", marginBottom: 12 }}
                value={flow.feeType === "PerSession" ? flow.settings.tuitionCycleSessions ?? 8 : flow.settings.tuitionCycleMonths ?? 1}
                min={1} max={flow.feeType === "PerSession" ? 10000 : 120} step={1}
                status={flow.fieldErrors.tuitionCycle ? "error" : undefined}
                onChange={value => flow.setSettings(current => flow.feeType === "PerSession"
                  ? { ...current, tuitionCycleSessions: value ?? 0 }
                  : { ...current, tuitionCycleMonths: value ?? 0 })} />
              {flow.fieldErrors.tuitionCycle && <span className="field-error-msg">{flow.fieldErrors.tuitionCycle[0]}</span>}
              {flow.feeType !== "PerSession" && <><label htmlFor="tuition-start">Tháng bắt đầu kỳ</label>
              <Select id="tuition-start" style={{ width: "100%" }} value={flow.settings.tuitionStartMonth ?? 1}
                options={Array.from({ length: 12 }, (_, index) => ({ value: index + 1, label: `Tháng ${index + 1}` }))}
                onChange={value => flow.setSettings(current => ({ ...current, tuitionStartMonth: value }))} /></>}
              <p className="fee-amount-hint">{flow.feeType === "PerSession"
                ? "Đủ số buổi của từng học sinh → kiểm tra 48 giờ → tự phát hành. Học sinh vắng vẫn tính tiền; buổi hủy không tính. Hạn nộp: 7 ngày sau phát hành."
                : "Nhập số nguyên dương, ví dụ 1, 2 hoặc 3 tháng. Hạn nộp là ngày cuối kỳ."}</p>
            </>}
            {flow.feeType === 'Monthly' && <p className="fee-amount-hint">Cuối tháng chốt số buổi hoàn thành × giá một buổi. Chỉ tính từ ngày tham gia; vắng vẫn tính, hủy không tính.</p>}
            {!flow.data?.settings.tuitionPerSessionPricing && (
              <label>
                <input
                  type="checkbox"
                  checked={Boolean(flow.settings.tuitionPerSessionPricing)}
                  onChange={event => {
                    flow.setSettings(current => ({ ...current, tuitionPerSessionPricing: event.target.checked }))
                    flow.setFeeAmount(event.target.checked ? 0 : flow.data?.feeAmount ?? 0)
                  }}
                />
                Chuyển sang giá mỗi buổi từ hôm nay. Hãy nhập lại đơn giá trước khi lưu.
              </label>
            )}
            {flow.fieldErrors.feeAmount && (
              <span className="field-error-msg">
                {flow.fieldErrors.feeAmount[0]}
              </span>
            )}
          </div>
        </section>

        <div className="settings-right-col">
          <section
            className="teacher-class-settings-card"
            aria-label="Thiết lập lớp"
          >
            <div className="card-section-title">
              <SettingOutlined className="icon-orange" />
              <span>THIẾT LẬP LỚP</span>
            </div>
            <div className="toggles-list">
              <div className="session-duration-field">
                <label htmlFor="session-duration-minutes">
                  Thời lượng một buổi (phút)
                </label>
                <InputNumber
                  id="session-duration-minutes"
                  min={SESSION_DURATION_LIMITS.min}
                  max={SESSION_DURATION_LIMITS.max}
                  step={SESSION_DURATION_LIMITS.step}
                  value={flow.settings.sessionDurationMinutes}
                  status={flow.fieldErrors.sessionDurationMinutes ? "error" : ""}
                  onChange={flow.handleSessionDurationChange}
                />
                <span>Dùng để tạo ô trên lịch dạy.</span>
                {flow.fieldErrors.sessionDurationMinutes && (
                  <span
                    className="field-error-msg"
                    role="alert"
                    aria-live="polite"
                  >
                    {flow.fieldErrors.sessionDurationMinutes[0]}
                  </span>
                )}
              </div>
              <SettingToggle
                tone="green"
                icon={<UserOutlined />}
                title="Yêu cầu duyệt học sinh"
                description="Học sinh cần được giáo viên duyệt trước khi vào lớp"
                checked={flow.settings.requireStudentApproval}
                onChange={(checked) =>
                  flow.setSettings((current) => ({
                    ...current,
                    requireStudentApproval: checked,
                  }))
                }
              />
              <SettingToggle
                tone="blue"
                icon={<ClockCircleOutlined />}
                title="Cho phép học sinh tự rời lớp"
                description="Học sinh có thể chủ động rời khỏi lớp"
                checked={flow.settings.allowStudentLeave}
                onChange={(checked) =>
                  flow.setSettings((current) => ({
                    ...current,
                    allowStudentLeave: checked,
                  }))
                }
              />
              <SettingToggle
                tone="purple"
                icon={<BarChartOutlined />}
                title="Cho phép học sinh xem bảng điểm"
                description="Học sinh được xem bảng điểm của mình"
                checked={flow.settings.allowStudentViewGrades}
                onChange={(checked) =>
                  flow.setSettings((current) => ({
                    ...current,
                    allowStudentViewGrades: checked,
                  }))
                }
              />
              <SettingToggle
                tone="orange"
                icon={<CommentOutlined />}
                title="Cho phép hoạt động bảng tin"
                description="Cho phép hoạt động và tương tác trên bảng tin"
                checked={flow.settings.allowFeedActivity}
                onChange={(checked) =>
                  flow.setSettings((current) => ({
                    ...current,
                    allowFeedActivity: checked,
                  }))
                }
              />
            </div>
          </section>

          <section
            className="teacher-class-settings-card"
            aria-label="Trạng thái lớp"
          >
            <div className="card-section-title">
              <FlagOutlined className="icon-orange" />
              <span>TRẠNG THÁI LỚP</span>
            </div>
            <div className="status-cards-wrapper">
              <button
                type="button"
                className={`status-option-card ${flow.status === "Active" ? "selected" : ""}`}
                onClick={() => flow.setStatus("Active")}
              >
                <div className="card-radio-indicator">
                  {flow.status === "Active" && <span className="radio-dot" />}
                </div>
                <div className="status-card-icon-wrapper active">
                  <CheckCircleFilled />
                </div>
                <strong className="status-card-title">Hoạt động</strong>
                <span className="status-badge-tag active">Active</span>
                <p className="status-card-desc">
                  Lớp đang hoạt động và hiển thị trong danh sách lớp.
                </p>
              </button>
              <button
                type="button"
                className={`status-option-card ${flow.status === "Completed" ? "selected" : ""}`}
                onClick={() => flow.setStatus("Completed")}
              >
                <div className="card-radio-indicator">
                  {flow.status === "Completed" && <span className="radio-dot" />}
                </div>
                <div className="status-card-icon-wrapper completed">
                  <HourglassOutlined />
                </div>
                <strong className="status-card-title">Hoàn thành</strong>
                <span className="status-badge-tag completed">Completed</span>
                <p className="status-card-desc">
                  Lớp đã hoàn thành nhưng vẫn hiển thị trong danh sách lớp.
                </p>
              </button>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

interface SettingToggleProps {
  tone: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function SettingToggle({
  tone,
  icon,
  title,
  description,
  checked,
  onChange,
}: SettingToggleProps) {
  return (
    <div className="toggle-item">
      <div className={`toggle-icon-box ${tone}`}>{icon}</div>
      <div className="toggle-text">
        <strong>{title}</strong>
        <span>{description}</span>
      </div>
      <Switch
        checked={checked}
        onChange={onChange}
        className="setting-switch"
      />
    </div>
  );
}
