import {
  CalendarOutlined,
  CheckCircleOutlined,
  WarningOutlined,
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
import { Button, DatePicker, Input, InputNumber, Radio, Select, Spin, Switch, Tag } from "antd";
import dayjs from "dayjs";
import { useEffect, useMemo, useRef } from "react";
import { useScheduleCalendar } from "@/features/schedules";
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

  const periodStartDate = useMemo(() => {
    if (flow.settings.tuitionStartDate) {
      const parsed = dayjs(flow.settings.tuitionStartDate);
      if (parsed.isValid()) return parsed;
    }
    const startMonth = flow.settings.tuitionStartMonth ?? (dayjs().month() + 1);
    const currentYear = dayjs().year();
    return dayjs().year(currentYear).month(startMonth - 1).startOf("month");
  }, [flow.settings.tuitionStartDate, flow.settings.tuitionStartMonth]);

  const periodEndDate = useMemo(() => {
    if (flow.settings.tuitionEndDate) {
      const parsed = dayjs(flow.settings.tuitionEndDate);
      if (parsed.isValid()) return parsed;
    }
    const cycleMonths = flow.settings.tuitionCycleMonths ?? 1;
    return periodStartDate.add(cycleMonths - 1, "month").endOf("month");
  }, [flow.settings.tuitionEndDate, flow.settings.tuitionCycleMonths, periodStartDate]);

  const startDateStr = periodStartDate.format("YYYY-MM-DD");
  const endDateStr = periodEndDate.format("YYYY-MM-DD");

  const { data: scheduleData, isLoading: isScheduleLoading } = useScheduleCalendar(
    startDateStr,
    endDateStr,
    flow.classId,
    Boolean(flow.classId && flow.feeType === "Monthly")
  );

  const activeSessions = useMemo(() => {
    if (!scheduleData?.sessions) return [];
    return scheduleData.sessions.filter(
      (s) => s.classId === flow.classId && s.status !== "Cancelled"
    );
  }, [scheduleData?.sessions, flow.classId]);

  const sessionCount = activeSessions.length;
  const estimatedTotal = sessionCount * flow.feeAmount;
  const daysDiff = periodEndDate.diff(periodStartDate, "day") + 1;
  const cycleMonths =
    flow.settings.tuitionCycleMonths ??
    Math.max(
      1,
      (periodEndDate.year() - periodStartDate.year()) * 12 +
        (periodEndDate.month() - periodStartDate.month()) +
        1
    );

  const handleStartDateChange = (date: dayjs.Dayjs | null) => {
    if (!date) return;
    const newStart = date;
    let newEnd = periodEndDate;
    if (newEnd.isBefore(newStart, "day")) {
      newEnd = newStart.endOf("month");
    }
    const diffMonths = Math.max(
      1,
      (newEnd.year() - newStart.year()) * 12 + (newEnd.month() - newStart.month()) + 1
    );
    flow.setSettings((current) => ({
      ...current,
      tuitionStartDate: newStart.format("YYYY-MM-DD"),
      tuitionEndDate: newEnd.format("YYYY-MM-DD"),
      tuitionStartMonth: newStart.month() + 1,
      tuitionCycleMonths: diffMonths,
    }));
  };

  const handleEndDateChange = (date: dayjs.Dayjs | null) => {
    if (!date) return;
    const newEnd = date;
    const diffMonths = Math.max(
      1,
      (newEnd.year() - periodStartDate.year()) * 12 + (newEnd.month() - periodStartDate.month()) + 1
    );
    flow.setSettings((current) => ({
      ...current,
      tuitionEndDate: newEnd.format("YYYY-MM-DD"),
      tuitionCycleMonths: diffMonths,
    }));
  };

  const perSessionLookupStart = dayjs().subtract(1, "year").format("YYYY-MM-DD");
  const perSessionLookupEnd = dayjs().add(1, "year").format("YYYY-MM-DD");
  const { data: perSessionSchedule, isLoading: isPerSessionScheduleLoading } = useScheduleCalendar(
    perSessionLookupStart,
    perSessionLookupEnd,
    flow.classId,
    Boolean(flow.classId && flow.feeType === "PerSession"),
  );
  const perSessionSessions = useMemo(() => {
    return (perSessionSchedule?.sessions ?? [])
      .filter((session) => session.classId === flow.classId && session.status !== "Cancelled")
      .slice()
      .sort((left, right) => left.startDateTime.localeCompare(right.startDateTime));
  }, [flow.classId, perSessionSchedule?.sessions]);
  const firstSessionDate = perSessionSessions[0] ? dayjs(perSessionSessions[0].startDateTime) : null;
  const perSessionStartDate = flow.settings.tuitionStartDate
    ? dayjs(flow.settings.tuitionStartDate)
    : firstSessionDate;
  const cycleSessions = flow.settings.tuitionCycleSessions ?? 8;
  const sessionsInFirstPeriod = perSessionStartDate
    ? perSessionSessions.filter((session) => !dayjs(session.startDateTime).isBefore(perSessionStartDate, "day"))
    : perSessionSessions;
  const firstPeriodEnd = sessionsInFirstPeriod[cycleSessions - 1]
    ? dayjs(sessionsInFirstPeriod[cycleSessions - 1].startDateTime)
    : null;

  const defaultedPerSessionStart = useRef<string | null>(null);
  const firstSessionDateValue = firstSessionDate?.isValid() ? firstSessionDate.format("YYYY-MM-DD") : null;
  useEffect(() => {
    if (flow.feeType !== "PerSession" || flow.settings.tuitionStartDate || !firstSessionDateValue) return;
    if (defaultedPerSessionStart.current === flow.classId) return;
    defaultedPerSessionStart.current = flow.classId;
    flow.setSettings((current) => current.tuitionStartDate
      ? current
      : { ...current, tuitionStartDate: firstSessionDateValue, tuitionEndDate: null });
  }, [firstSessionDateValue, flow.classId, flow.feeType, flow.settings.tuitionStartDate, flow.setSettings]);

  const handleFeeTypeChange = (feeType: FeeType) => {
    if (feeType === "Monthly") {
      flow.setSettings((current) => ({
        ...current,
        tuitionStartDate: current.tuitionStartDate ?? periodStartDate.format("YYYY-MM-DD"),
        tuitionEndDate: current.tuitionEndDate ?? periodEndDate.format("YYYY-MM-DD"),
      }));
    }
    if (feeType === "PerSession") {
      flow.setSettings((current) => ({
        ...current,
        tuitionEndDate: null,
        tuitionStartDate: current.tuitionStartDate ?? firstSessionDate?.format("YYYY-MM-DD") ?? null,
      }));
    }
    flow.setFeeType(feeType);
  };
  const applyMonthsPreset = (monthsCount: number) => {
    const start =
      periodStartDate && periodStartDate.isValid()
        ? periodStartDate
        : dayjs().startOf("month");
    const end = start.add(monthsCount - 1, "month").endOf("month");
    const diffMonths = Math.max(
      1,
      (end.year() - start.year()) * 12 + (end.month() - start.month()) + 1
    );
    flow.setSettings((current) => ({
      ...current,
      tuitionStartDate: start.format("YYYY-MM-DD"),
      tuitionEndDate: end.format("YYYY-MM-DD"),
      tuitionStartMonth: start.month() + 1,
      tuitionCycleMonths: diffMonths,
    }));
  };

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
                handleFeeTypeChange(event.target.value as FeeType)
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
                  <strong>Theo tháng</strong>
                  <span>Thu theo số buổi hoàn thành trong kỳ, phát hành khi hết kỳ</span>
                </div>
              </Radio>
              <Radio value="PerSession" className="fee-radio-item">
                <div className="radio-label-content">
                  <strong>Theo buổi</strong>
                  <span>Đếm riêng từng học sinh, kiểm tra 48 giờ trước phát hành</span>
                </div>
              </Radio>
            </Radio.Group>
          </div>
          <div className="form-item">
            <label htmlFor="fee-amount-input">
              {flow.feeType === "Free" ? "Số tiền (VNĐ)" : "Học phí một buổi (VNĐ)"} <span className="req">*</span>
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
            {flow.fieldErrors.feeAmount && (
              <span className="field-error-msg">
                {flow.fieldErrors.feeAmount[0]}
              </span>
            )}

            {flow.feeType === "PerSession" && (
              <div
                style={{
                  marginTop: 16,
                  padding: "14px 16px",
                  background: "#f8fafc",
                  borderRadius: 10,
                  border: "1px solid #e2e8f0",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  <label
                    htmlFor="tuition-cycle"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: 13.5,
                      fontWeight: 600,
                      color: "#1e293b",
                      margin: 0,
                    }}
                  >
                    <ClockCircleOutlined style={{ color: "#f97316" }} />
                    <span>
                      Chu kỳ thu học phí (buổi) <span className="req">*</span>
                    </span>
                  </label>
                  <div style={{ display: "flex", gap: 6 }}>
                    {[4, 8, 12, 16].map((count) => (
                      <Button
                        key={count}
                        size="small"
                        type={
                          (flow.settings.tuitionCycleSessions ?? 8) === count
                            ? "primary"
                            : "dashed"
                        }
                        onClick={() =>
                          flow.setSettings((current) => ({
                            ...current,
                            tuitionCycleSessions: count,
                          }))
                        }
                      >
                        {count} buổi
                      </Button>
                    ))}
                  </div>
                </div>

                <InputNumber
                  id="tuition-cycle"
                  style={{ width: "100%" }}
                  value={flow.settings.tuitionCycleSessions ?? 8}
                  min={1}
                  max={10000}
                  step={1}
                  addonAfter="buổi"
                  status={flow.fieldErrors.tuitionCycle ? "error" : undefined}
                  onChange={(value) =>
                    flow.setSettings((current) => ({
                      ...current,
                      tuitionCycleSessions: value ?? 8,
                    }))
                  }
                />
                {flow.fieldErrors.tuitionCycle && (
                  <span className="field-error-msg">
                    {flow.fieldErrors.tuitionCycle[0]}
                  </span>
                )}
                <div>
                  <label htmlFor="per-session-start-date" style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                    <CalendarOutlined style={{ color: "#2563eb" }} />
                    <span><strong>Ngày bắt đầu kỳ</strong> <span className="req">*</span></span>
                  </label>
                  <DatePicker
                    id="per-session-start-date"
                    style={{ width: "100%" }}
                    format="DD/MM/YYYY"
                    placeholder="Ngày của buổi học đầu tiên"
                    value={perSessionStartDate?.isValid() ? perSessionStartDate : null}
                    allowClear={false}
                    onChange={(date) => {
                      if (!date) return;
                      flow.setSettings((current) => ({
                        ...current,
                        tuitionStartDate: date.format("YYYY-MM-DD"),
                        tuitionEndDate: null,
                      }));
                    }}
                  />
                  {flow.fieldErrors.tuitionDates && (
                    <span className="field-error-msg">{flow.fieldErrors.tuitionDates[0]}</span>
                  )}
                </div>
                <p className="fee-amount-hint" style={{ margin: 0, color: "#334155", fontSize: 12 }}>
                  {isPerSessionScheduleLoading
                    ? "Đang lấy buổi học đầu tiên..."
                    : firstPeriodEnd
                      ? `Kỳ đầu từ ${perSessionStartDate?.format("DD/MM/YYYY")} đến ${firstPeriodEnd.format("DD/MM/YYYY")}, là buổi thứ ${cycleSessions} kể từ ngày bắt đầu.`
                      : `Kỳ đầu bắt đầu ${perSessionStartDate ? perSessionStartDate.format("DD/MM/YYYY") : "khi có buổi học"}. Ngày kết thúc là ngày của buổi thứ ${cycleSessions}; lịch hiện chưa đủ buổi.`}
                  {" "}Kỳ sau bắt đầu sau buổi cuối của kỳ trước và không dùng lại buổi đã phát hành.
                </p>
                <p
                  className="fee-amount-hint"
                  style={{ margin: 0, color: "#64748b", fontSize: 12 }}
                >
                  Đủ số buổi của từng học sinh → kiểm tra 48 giờ → tự phát hành. Học sinh vắng vẫn tính tiền; buổi hủy không tính. Hạn nộp: 7 ngày sau phát hành.
                </p>
              </div>
            )}

            {flow.feeType === "Monthly" && (
              <div style={{ marginTop: 14 }}>
                <div style={{ marginBottom: 12 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 8,
                      flexWrap: "wrap",
                      gap: 6,
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#334155" }}>
                      Chọn khoảng kỳ học phí:
                    </span>
                    <div style={{ display: "flex", gap: 6 }}>
                      {[3, 6, 8, 12].map((months) => {
                        const isSelected =
                          periodStartDate &&
                          periodEndDate &&
                          (periodEndDate.year() - periodStartDate.year()) * 12 +
                            (periodEndDate.month() - periodStartDate.month()) +
                            1 ===
                            months;
                        return (
                          <Button
                            key={months}
                            size="small"
                            type={isSelected ? "primary" : "dashed"}
                            onClick={() => applyMonthsPreset(months)}
                          >
                            {months} tháng
                          </Button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                    <div>
                      <label htmlFor="tuition-start-date" style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                        <CalendarOutlined style={{ color: "#2563eb" }} />
                        <span><strong>Ngày bắt đầu kỳ</strong> <span className="req">*</span></span>
                      </label>
                      <DatePicker
                        id="tuition-start-date"
                        style={{ width: "100%" }}
                        format="DD/MM/YYYY"
                        placeholder="Chọn ngày bắt đầu kỳ"
                        value={periodStartDate}
                        allowClear={false}
                        onChange={handleStartDateChange}
                      />
                    </div>
                    <div>
                      <label htmlFor="tuition-end-date" style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                        <CalendarOutlined style={{ color: "#2563eb" }} />
                        <span><strong>Ngày kết thúc kỳ</strong> <span className="req">*</span></span>
                      </label>
                      <DatePicker
                        id="tuition-end-date"
                        style={{ width: "100%" }}
                        format="DD/MM/YYYY"
                        placeholder="Chọn ngày kết thúc kỳ"
                        value={periodEndDate}
                        allowClear={false}
                        disabledDate={(current) =>
                          periodStartDate ? current && current.isBefore(periodStartDate, "day") : false
                        }
                        onChange={handleEndDateChange}
                      />
                    </div>
                  </div>
                </div>

                {flow.fieldErrors.tuitionDates && (
                  <span className="field-error-msg">{flow.fieldErrors.tuitionDates[0]}</span>
                )}

                {flow.fieldErrors.tuitionCycle && (
                  <span className="field-error-msg">{flow.fieldErrors.tuitionCycle[0]}</span>
                )}

                <div
                  style={{
                    padding: "12px 14px",
                    background: "#f8fafc",
                    borderRadius: 10,
                    border: "1px solid #e2e8f0",
                    fontSize: 13,
                    marginBottom: 10,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <CalendarOutlined style={{ color: "#0284c7" }} />
                      <strong style={{ color: "#0f172a" }}>Thông tin kỳ thu học phí:</strong>
                    </div>
                    {isScheduleLoading ? (
                      <span style={{ fontSize: 12, color: "#64748b" }}>
                        <Spin size="small" style={{ marginRight: 6 }} /> Đang tính số buổi...
                      </span>
                    ) : (
                      <Tag color={sessionCount > 0 ? "blue" : "default"} style={{ margin: 0, fontWeight: 600 }}>
                        {sessionCount} buổi học
                      </Tag>
                    )}
                  </div>

                  <div style={{ color: "#334155" }}>
                    Kỳ học phí từ <strong>{periodStartDate.format("DD/MM/YYYY")}</strong> đến hết ngày <strong>{periodEndDate.format("DD/MM/YYYY")}</strong> (Tổng {daysDiff} ngày, tương đương ~{cycleMonths} tháng).
                  </div>

                  <div
                    style={{
                      padding: "10px 12px",
                      background: sessionCount > 0 ? "#f0fdf4" : "#fffbeb",
                      border: `1px solid ${sessionCount > 0 ? "#bbf7d0" : "#fef08a"}`,
                      borderRadius: 8,
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      {sessionCount > 0 ? (
                        <CheckCircleOutlined style={{ color: "#16a34a" }} />
                      ) : (
                        <WarningOutlined style={{ color: "#d97706" }} />
                      )}
                      <span style={{ fontWeight: 600, color: sessionCount > 0 ? "#166534" : "#92400e" }}>
                        {sessionCount > 0
                          ? `Tính được ${sessionCount} buổi học theo lịch trong khoảng kỳ này`
                          : "Chưa có buổi học nào được xếp lịch trong khoảng kỳ này"}
                      </span>
                    </div>

                    {sessionCount > 0 ? (
                      <div style={{ fontSize: 12, color: "#15803d" }}>
                        Dự tính học phí cả kỳ: <strong>{sessionCount} buổi</strong> × {formatVnd(flow.feeAmount)} VNĐ = <strong style={{ color: "#047857" }}>{formatVnd(estimatedTotal)} VNĐ</strong>
                      </div>
                    ) : (
                      <div style={{ fontSize: 12, color: "#b45309" }}>
                        Lớp chưa có buổi học nào được lên lịch từ {periodStartDate.format("DD/MM/YYYY")} đến {periodEndDate.format("DD/MM/YYYY")}. Bạn có thể xếp lịch tại mục Thời khóa biểu.
                      </div>
                    )}
                  </div>

                  <span style={{ color: "#64748b", fontSize: 11 }}>
                    Học phí tháng = số buổi hoàn thành trong kỳ × giá một buổi. Trong những ngày của kỳ, khoản vẫn là Tạm tính. Hết ngày kết thúc kỳ thì khoản được phát hành. Hạn nộp là 7 ngày sau ngày kết thúc kỳ.
                  </span>
                </div>
                <p className="fee-amount-hint">
                  Ví dụ 5 buổi × 2.000đ = 10.000đ. Buổi hủy không tính. Khoản đã phát hành giữ nguyên số tiền.
                </p>
              </div>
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
