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
import { useTuition } from "@/features/tuition";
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

  const scheduleLookupStart = dayjs().subtract(2, "year").format("YYYY-MM-DD");
  const scheduleLookupEnd = dayjs().add(2, "year").format("YYYY-MM-DD");
  const { data: scheduleData, isLoading: isScheduleLoading } = useScheduleCalendar(
    scheduleLookupStart,
    scheduleLookupEnd,
    flow.classId,
    Boolean(flow.classId && flow.feeType !== "Free")
  );

  const { query: tuitionQuery } = useTuition(flow.classId || null);
  const invoices = tuitionQuery.data ?? [];

  const lockedInvoices = useMemo(() => {
    const now = Date.now();
    return invoices.filter((inv) => {
      if (inv.status === "Draft") return false;
      if (inv.status === "Review") {
        return Boolean(inv.reviewDeadline && Date.parse(inv.reviewDeadline) <= now);
      }
      return true;
    });
  }, [invoices]);

  const latestLockedDate = useMemo(() => {
    if (lockedInvoices.length === 0) return null;
    let maxDate: dayjs.Dayjs | null = null;
    for (const inv of lockedInvoices) {
      if (inv.periodEnd) {
        // Monthly PeriodEnd is exclusive midnight of the next day; subtract 1ms for the inclusive last day.
        const rawEnd = dayjs(inv.periodEnd);
        const pEnd = inv.feeType === "Monthly" ? rawEnd.subtract(1, "millisecond") : rawEnd;
        if (pEnd.isValid() && (!maxDate || pEnd.isAfter(maxDate))) {
          maxDate = pEnd;
        }
      }
      if (inv.sessions && inv.sessions.length > 0) {
        for (const s of inv.sessions) {
          const sDate = dayjs(s.startDateTime);
          if (sDate.isValid() && (!maxDate || sDate.isAfter(maxDate))) {
            maxDate = sDate;
          }
        }
      }
    }
    return maxDate;
  }, [lockedInvoices]);

  const isDateLocked = (current: dayjs.Dayjs | null) => {
    if (!current || !latestLockedDate) return false;
    return current.isBefore(latestLockedDate, "day") || current.isSame(latestLockedDate, "day");
  };

  const allClassSessions = useMemo(() => {
    return (scheduleData?.sessions ?? [])
      .filter((session) => session.classId === flow.classId && session.status !== "Cancelled")
      .slice()
      .sort((left, right) => left.startDateTime.localeCompare(right.startDateTime));
  }, [flow.classId, scheduleData?.sessions]);

  const firstSessionDate = allClassSessions[0]
    ? dayjs(allClassSessions[0].startDateTime)
    : null;
  const firstSessionDateValue = firstSessionDate?.isValid()
    ? firstSessionDate.format("YYYY-MM-DD")
    : null;

  const isAutoNextPeriod = useMemo(() => {
    if (!latestLockedDate) return false;
    if (!flow.settings.tuitionStartDate) return true;
    const saved = dayjs(flow.settings.tuitionStartDate);
    return !saved.isValid() || !saved.isAfter(latestLockedDate, "day");
  }, [flow.settings.tuitionStartDate, latestLockedDate]);

  const nextAvailableStartDate = useMemo(() => {
    if (!latestLockedDate) return null;
    const dayAfter = latestLockedDate.add(1, "day").startOf("day");
    if (flow.feeType === "PerSession") {
      const nextSession = allClassSessions.find((s) =>
        dayjs(s.startDateTime).isAfter(latestLockedDate, "day")
      );
      if (nextSession) return dayjs(nextSession.startDateTime).startOf("day");
    }
    return dayAfter;
  }, [allClassSessions, flow.feeType, latestLockedDate]);

  const periodStartDate = useMemo(() => {
    if (isAutoNextPeriod && nextAvailableStartDate) {
      return nextAvailableStartDate;
    }
    if (flow.settings.tuitionStartDate) {
      const parsed = dayjs(flow.settings.tuitionStartDate);
      if (parsed.isValid()) return parsed;
    }
    if (firstSessionDate && firstSessionDate.isValid()) {
      return firstSessionDate.startOf("day");
    }
    return dayjs().startOf("month");
  }, [isAutoNextPeriod, nextAvailableStartDate, flow.settings.tuitionStartDate, firstSessionDate]);

  const periodEndDate = useMemo(() => {
    if (isAutoNextPeriod && nextAvailableStartDate) {
      const savedEnd = flow.settings.tuitionEndDate ? dayjs(flow.settings.tuitionEndDate) : null;
      if (savedEnd && savedEnd.isValid() && !savedEnd.isBefore(periodStartDate, "day") && latestLockedDate && savedEnd.isAfter(latestLockedDate, "day")) {
        return savedEnd;
      }
      const cycleMonthsForNext = flow.settings.tuitionCycleMonths ?? 1;
      return periodStartDate.add(cycleMonthsForNext - 1, "month").endOf("month");
    }
    if (flow.settings.tuitionEndDate) {
      const parsed = dayjs(flow.settings.tuitionEndDate);
      if (parsed.isValid()) return parsed;
    }
    const cycleMonths = flow.settings.tuitionCycleMonths ?? 1;
    return periodStartDate.add(cycleMonths - 1, "month").endOf("month");
  }, [isAutoNextPeriod, nextAvailableStartDate, flow.settings.tuitionEndDate, flow.settings.tuitionCycleMonths, periodStartDate, latestLockedDate]);

  const activeSessions = useMemo(() => {
    if (!allClassSessions.length) return [];
    const startStr = periodStartDate.format("YYYY-MM-DD");
    const endStr = periodEndDate.format("YYYY-MM-DD");
    return allClassSessions.filter((s) => {
      const sDate = s.startDateTime.slice(0, 10);
      return sDate >= startStr && sDate <= endStr;
    });
  }, [allClassSessions, periodStartDate, periodEndDate]);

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

  const defaultedTuitionStart = useRef<string | null>(null);
  useEffect(() => {
    if (flow.feeType === "Free" || flow.settings.tuitionStartDate || !firstSessionDateValue) return;
    const key = `${flow.classId}_${flow.feeType}_${firstSessionDateValue}`;
    if (defaultedTuitionStart.current === key) return;
    defaultedTuitionStart.current = key;

    if (flow.feeType === "PerSession") {
      flow.setSettings((current) => current.tuitionStartDate
        ? current
        : { ...current, tuitionStartDate: firstSessionDateValue, tuitionEndDate: null });
    } else if (flow.feeType === "Monthly") {
      const defaultCycleMonths = flow.settings.tuitionCycleMonths ?? 1;
      const defaultEndDate = firstSessionDate
        ? firstSessionDate.add(defaultCycleMonths - 1, "month").endOf("month").format("YYYY-MM-DD")
        : null;
      flow.setSettings((current) => current.tuitionStartDate
        ? current
        : {
            ...current,
            tuitionStartDate: firstSessionDateValue,
            tuitionEndDate: current.tuitionEndDate ?? defaultEndDate,
            tuitionStartMonth: firstSessionDate ? firstSessionDate.month() + 1 : current.tuitionStartMonth,
            tuitionCycleMonths: defaultCycleMonths,
          });
    }
  }, [firstSessionDate, firstSessionDateValue, flow.classId, flow.feeType, flow.settings.tuitionCycleMonths, flow.settings.tuitionStartDate, flow.setSettings]);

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
      tuitionStartDate: current.tuitionStartDate ?? periodStartDate.format("YYYY-MM-DD"),
      tuitionEndDate: newEnd.format("YYYY-MM-DD"),
      tuitionCycleMonths: diffMonths,
    }));
  };

  const perSessionStartDate = useMemo(() => {
    if (isAutoNextPeriod && nextAvailableStartDate) return nextAvailableStartDate;
    return flow.settings.tuitionStartDate
      ? dayjs(flow.settings.tuitionStartDate)
      : firstSessionDate;
  }, [isAutoNextPeriod, nextAvailableStartDate, flow.settings.tuitionStartDate, firstSessionDate]);

  const perSessionEstimatedEndDate = useMemo(() => {
    if (!perSessionStartDate || !perSessionStartDate.isValid()) return null;
    const cycleSessions = flow.settings.tuitionCycleSessions ?? 8;
    const startStr = perSessionStartDate.format("YYYY-MM-DD");
    const upcoming = allClassSessions.filter((s) => s.startDateTime.slice(0, 10) >= startStr);
    if (upcoming.length === 0) return null;
    const target = upcoming[Math.min(cycleSessions, upcoming.length) - 1];
    return {
      date: dayjs(target.startDateTime),
      isPartial: upcoming.length < cycleSessions,
      count: Math.min(cycleSessions, upcoming.length),
      targetCount: cycleSessions,
    };
  }, [allClassSessions, flow.settings.tuitionCycleSessions, perSessionStartDate]);

  const handleFeeTypeChange = (feeType: FeeType) => {
    if (feeType === "Monthly") {
      const start = flow.settings.tuitionStartDate
        ? dayjs(flow.settings.tuitionStartDate)
        : (firstSessionDate ?? dayjs().startOf("month"));
      const cycle = flow.settings.tuitionCycleMonths ?? 1;
      const end = flow.settings.tuitionEndDate
        ? dayjs(flow.settings.tuitionEndDate)
        : start.add(cycle - 1, "month").endOf("month");
      flow.setSettings((current) => ({
        ...current,
        tuitionStartDate: current.tuitionStartDate ?? start.format("YYYY-MM-DD"),
        tuitionEndDate: current.tuitionEndDate ?? end.format("YYYY-MM-DD"),
        tuitionStartMonth: current.tuitionStartMonth ?? (start.month() + 1),
        tuitionCycleMonths: cycle,
      }));
    }
    if (feeType === "PerSession") {
      flow.setSettings((current) => ({
        ...current,
        tuitionEndDate: null,
        tuitionStartDate: current.tuitionStartDate ?? firstSessionDateValue ?? null,
      }));
    }
    flow.setFeeType(feeType);
  };

  const applyMonthsPreset = (monthsCount: number) => {
    let start =
      periodStartDate && periodStartDate.isValid()
        ? periodStartDate
        : (firstSessionDate?.isValid() ? firstSessionDate : dayjs().startOf("month"));
    if (latestLockedDate && (start.isBefore(latestLockedDate, "day") || start.isSame(latestLockedDate, "day"))) {
      start = latestLockedDate.add(1, "day");
    }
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
                    disabledDate={isDateLocked}
                    onChange={(date) => {
                      if (!date) return;
                      flow.setSettings((current) => ({
                        ...current,
                        tuitionStartDate: date.format("YYYY-MM-DD"),
                        tuitionEndDate: null,
                      }));
                    }}
                  />
                  {isAutoNextPeriod && latestLockedDate && (
                    <div style={{ marginTop: 4, fontSize: 12, color: "#0284c7" }}>
                      Tự động hiển thị kỳ tiếp theo sau kỳ đã phát hành đến {latestLockedDate.format("DD/MM/YYYY")}.
                    </div>
                  )}
                  {perSessionEstimatedEndDate && (
                    <div style={{ marginTop: 6, fontSize: 12.5, color: "#475569" }}>
                      Ngày kết thúc kỳ dự kiến:{" "}
                      <strong>{perSessionEstimatedEndDate.date.format("DD/MM/YYYY")}</strong>
                      {perSessionEstimatedEndDate.isPartial
                        ? ` (mới có ${perSessionEstimatedEndDate.count}/${perSessionEstimatedEndDate.targetCount} buổi trên lịch)`
                        : ` (đủ ${perSessionEstimatedEndDate.targetCount} buổi)`}
                    </div>
                  )}

                  {flow.fieldErrors.tuitionDates && (
                    <span className="field-error-msg">{flow.fieldErrors.tuitionDates[0]}</span>
                  )}
                </div>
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
                        disabledDate={isDateLocked}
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
                        disabledDate={(current) => {
                          if (!current) return false;
                          if (periodStartDate && current.isBefore(periodStartDate, "day")) return true;
                          if (latestLockedDate && (current.isBefore(latestLockedDate, "day") || current.isSame(latestLockedDate, "day"))) {
                            return true;
                          }
                          return false;
                        }}
                        onChange={handleEndDateChange}
                      />
                    </div>
                  </div>
                </div>

                {isAutoNextPeriod && latestLockedDate && (
                  <div style={{ marginTop: 6, fontSize: 12, color: "#0284c7" }}>
                    Tự động hiển thị kỳ tiếp theo sau kỳ đã phát hành đến {latestLockedDate.format("DD/MM/YYYY")}.
                  </div>
                )}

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
                </div>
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
