import {
  ArrowLeftOutlined,
  BarChartOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  CommentOutlined,
  DollarCircleOutlined,
  ExclamationCircleOutlined,
  FlagOutlined,
  HourglassOutlined,
  InfoCircleOutlined,
  LockOutlined,
  PictureOutlined,
  SettingOutlined,
  UploadOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Button, Input, InputNumber, Modal, Radio, Select, Spin, Switch } from 'antd';
import React, { useRef } from 'react';
import { InvitationSettingsTab } from './InvitationSettingsTab';
import type { ClassSettingsFlowController, FeeType, GradeLevel } from '../types/class-settings.types';
import { SESSION_DURATION_LIMITS } from '../utils/sessionDurationValidation';
import './classSettingsScreen.css';

interface ClassSettingsScreenProps {
  flow: ClassSettingsFlowController;
}

function formatVnd(value: number): string {
  if (value <= 0) return '0';
  return new Intl.NumberFormat('vi-VN').format(value);
}

function parseVnd(formattedStr: string): number {
  const cleanStr = formattedStr.replace(/[^\d]/g, '');
  return cleanStr ? parseInt(cleanStr, 10) : 0;
}

export function ClassSettingsScreen({ flow }: ClassSettingsScreenProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (flow.isLoading) {
    return (
      <main className="teacher-class-settings-page" aria-label="Cài đặt lớp">
        <div className="teacher-class-settings-loading">
          <Spin size="large" description="Đang tải thông tin cài đặt lớp..." />
        </div>
      </main>
    );
  }

  if (flow.isError) {
    return (
      <main className="teacher-class-settings-page" aria-label="Cài đặt lớp">
        <div className="teacher-class-settings-error">
          <ExclamationCircleOutlined className="error-icon" />
          <h2>Không thể tải thông tin lớp</h2>
          <p>{flow.errorMessage || 'Lớp học không tồn tại hoặc đã bị xóa.'}</p>
          <Button type="primary" onClick={flow.goBack}>
            Quay lại trang tổng quan
          </Button>
        </div>
      </main>
    );
  }

  const subjectName = flow.data?.subject.subjectName || 'Môn học';
  const displayClassName = flow.className || flow.data?.className || 'Chi tiết lớp';

  return (
    <main className="teacher-class-settings-page" aria-label="Cài đặt lớp">
      {flow.messageContextHolder}
      <div className="teacher-class-settings-container">
        {/* Page Header */}
        <header className="teacher-class-settings-header">
          <div className="teacher-class-settings-header-content">
            <div>
              <h1 className="teacher-class-settings-title">
                Cài đặt lớp – <span className="title-class-name">{displayClassName}</span>
              </h1>
              <p className="teacher-class-settings-sub">
                Quản lý thông tin lớp học, quyền hoạt động và mã lời mời.
              </p>
            </div>
            <Button icon={<ArrowLeftOutlined />} onClick={flow.goBack}>
              Quay lại tổng quan lớp
            </Button>
          </div>
        </header>

        {/* Tab Navigation */}
        <div className="teacher-class-settings-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={flow.activeTab === 'settings'}
            className={`settings-tab-btn ${flow.activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => flow.setActiveTab('settings')}
          >
            <SettingOutlined /> Cài đặt lớp
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={flow.activeTab === 'invitation'}
            className={`settings-tab-btn ${flow.activeTab === 'invitation' ? 'active' : ''}`}
            onClick={() => flow.setActiveTab('invitation')}
          >
            <span style={{ fontSize: 15 }}>🔗</span> Cài đặt mã tham gia
          </button>
        </div>

        {flow.activeTab === 'invitation' ? (
          <InvitationSettingsTab flow={flow.invitationFlow} classId={flow.classId} />
        ) : (
          <form onSubmit={flow.handleSubmit}>
            {/* Row 1: Thông tin lớp */}
            <section className="teacher-class-settings-card" aria-label="Thông tin lớp">
              <div className="card-section-title">
                <InfoCircleOutlined className="icon-orange" />
                <span>THÔNG TIN LỚP</span>
              </div>

              <div className="info-grid">
                {/* Col Left: Image Box */}
                <div className="image-field-group">
                  <label htmlFor="class-image-input">Ảnh lớp</label>
                  <div className="image-upload-wrapper">
                    <div className="image-preview-box">
                      {flow.previewUrl ? (
                        <img src={flow.previewUrl} alt="Ảnh lớp đại diện" className="class-image-img" />
                      ) : (
                        <div className="image-placeholder">
                          <PictureOutlined style={{ fontSize: 36, color: '#cbd5e1' }} />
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
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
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

                {/* Col Right: Fields */}
                <div className="fields-col">
                  {/* Tên lớp */}
                  <div className="form-item">
                    <label htmlFor="class-name-input">
                      Tên lớp <span className="req">*</span>
                    </label>
                    <Input
                      id="class-name-input"
                      value={flow.className}
                      onChange={(e) => flow.setClassName(e.target.value)}
                      maxLength={255}
                      placeholder="Nhập tên lớp..."
                      status={flow.fieldErrors.className ? 'error' : ''}
                    />
                    <div className="field-footer">
                      {flow.fieldErrors.className ? (
                        <span className="field-error-msg">{flow.fieldErrors.className[0]}</span>
                      ) : (
                        <span />
                      )}
                      <span className="char-counter">{flow.className.length}/255</span>
                    </div>
                  </div>

                  {/* Môn học (Disabled) */}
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

                  {/* Khối lớp */}
                  <div className="form-item">
                    <label htmlFor="grade-level-select">
                      Khối lớp <span className="req">*</span>
                    </label>
                    <Select
                      id="grade-level-select"
                      value={flow.gradeLevel}
                      onChange={(val) => flow.setGradeLevel(val as GradeLevel)}
                      options={flow.gradeLevelOptions.map((opt) => ({
                        value: opt.value,
                        label: opt.displayLabel || opt.label,
                      }))}
                      className="grade-select"
                    />
                  </div>

                  {/* Mô tả */}
                  <div className="form-item">
                    <label htmlFor="description-textarea">Mô tả</label>
                    <Input.TextArea
                      id="description-textarea"
                      value={flow.description}
                      onChange={(e) => flow.setDescription(e.target.value)}
                      maxLength={2000}
                      rows={3}
                      placeholder="Mô tả chi tiết về nội dung và lộ trình lớp học..."
                    />
                    <div className="field-footer">
                      <span />
                      <span className="char-counter">{flow.description.length}/2000</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Row 2: 3 Cards (Học phí | Trạng thái | Thiết lập) */}
            <div className="settings-three-cards-grid">
              {/* Card 1: Học phí */}
              <section className="teacher-class-settings-card" aria-label="Học phí">
                <div className="card-section-title">
                  <DollarCircleOutlined className="icon-orange" />
                  <span>HỌC PHÍ</span>
                </div>

                <div className="form-item">
                  <label>
                    Hình thức học phí <span className="req">*</span>
                  </label>
                  <Radio.Group
                    value={flow.feeType}
                    onChange={(e) => flow.setFeeType(e.target.value as FeeType)}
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
                        <span>Học sinh đóng học phí định kỳ hàng tháng</span>
                      </div>
                    </Radio>

                    <Radio value="PerSession" className="fee-radio-item">
                      <div className="radio-label-content">
                        <strong>Theo buổi</strong>
                        <span>Tính học phí dựa trên từng buổi học</span>
                      </div>
                    </Radio>
                  </Radio.Group>
                </div>

                <div className="form-item">
                  <label htmlFor="fee-amount-input">
                    Số tiền (VNĐ) <span className="req">*</span>
                  </label>
                  <Input
                    id="fee-amount-input"
                    value={flow.feeType === 'Free' ? '0' : formatVnd(flow.feeAmount)}
                    onChange={(e) => flow.setFeeAmount(parseVnd(e.target.value))}
                    disabled={flow.feeType === 'Free'}
                    suffix="VNĐ"
                    status={flow.fieldErrors.feeAmount ? 'error' : ''}
                  />
                  <p className="fee-amount-hint">Nhập số tiền lớn hơn 0</p>
                  {flow.fieldErrors.feeAmount && (
                    <span className="field-error-msg">{flow.fieldErrors.feeAmount[0]}</span>
                  )}
                </div>

              </section>

              {/* Card 2: Trạng thái lớp */}
              <section className="teacher-class-settings-card" aria-label="Trạng thái lớp">
                <div className="card-section-title">
                  <FlagOutlined className="icon-orange" />
                  <span>TRẠNG THÁI LỚP</span>
                </div>

                <div className="status-cards-wrapper">
                  <button
                    type="button"
                    className={`status-option-card ${flow.status === 'Active' ? 'selected' : ''}`}
                    onClick={() => flow.setStatus('Active')}
                  >
                    <div className="card-radio-indicator">
                      {flow.status === 'Active' && <span className="radio-dot" />}
                    </div>
                    <div className="status-card-icon-wrapper active">
                      <CheckCircleFilled />
                    </div>
                    <strong className="status-card-title">Hoạt động</strong>
                    <span className="status-badge-tag active">Active</span>
                    <p className="status-card-desc">Lớp đang hoạt động và hiển thị trong danh sách lớp.</p>
                  </button>

                  <button
                    type="button"
                    className={`status-option-card ${flow.status === 'Completed' ? 'selected' : ''}`}
                    onClick={() => flow.setStatus('Completed')}
                  >
                    <div className="card-radio-indicator">
                      {flow.status === 'Completed' && <span className="radio-dot" />}
                    </div>
                    <div className="status-card-icon-wrapper completed">
                      <HourglassOutlined />
                    </div>
                    <strong className="status-card-title">Hoàn thành</strong>
                    <span className="status-badge-tag completed">Completed</span>
                    <p className="status-card-desc">Lớp đã hoàn thành nhưng vẫn hiển thị trong danh sách lớp.</p>
                  </button>
                </div>
              </section>

              {/* Card 3: Thiết lập lớp */}
              <section className="teacher-class-settings-card" aria-label="Thiết lập lớp">
                <div className="card-section-title">
                  <SettingOutlined className="icon-orange" />
                  <span>THIẾT LẬP LỚP</span>
                </div>

                <div className="toggles-list">
                  <div className="session-duration-field">
                    <label htmlFor="session-duration-minutes">Thời lượng một buổi (phút)</label>
                    <InputNumber
                      id="session-duration-minutes"
                      min={SESSION_DURATION_LIMITS.min}
                      max={SESSION_DURATION_LIMITS.max}
                      step={SESSION_DURATION_LIMITS.step}
                      value={flow.settings.sessionDurationMinutes}
                      status={flow.fieldErrors.sessionDurationMinutes ? 'error' : ''}
                      onChange={flow.handleSessionDurationChange}
                    />
                    <span>Dùng để tạo ô trên lịch dạy.</span>
                    {flow.fieldErrors.sessionDurationMinutes && (
                      <span className="field-error-msg" role="alert" aria-live="polite">
                        {flow.fieldErrors.sessionDurationMinutes[0]}
                      </span>
                    )}
                  </div>
                  {/* Toggle 1 */}
                  <div className="toggle-item">
                    <div className="toggle-icon-box green">
                      <UserOutlined />
                    </div>
                    <div className="toggle-text">
                      <strong>Yêu cầu duyệt học sinh</strong>
                      <span>Học sinh cần được giáo viên duyệt trước khi vào lớp</span>
                    </div>
                    <Switch
                      checked={flow.settings.requireStudentApproval}
                      onChange={(checked) =>
                        flow.setSettings((prev) => ({ ...prev, requireStudentApproval: checked }))
                      }
                      className="setting-switch"
                    />
                  </div>

                  {/* Toggle 2 */}
                  <div className="toggle-item">
                    <div className="toggle-icon-box blue">
                      <ClockCircleOutlined />
                    </div>
                    <div className="toggle-text">
                      <strong>Cho phép học sinh tự rời lớp</strong>
                      <span>Học sinh có thể chủ động rời khỏi lớp</span>
                    </div>
                    <Switch
                      checked={flow.settings.allowStudentLeave}
                      onChange={(checked) =>
                        flow.setSettings((prev) => ({ ...prev, allowStudentLeave: checked }))
                      }
                      className="setting-switch"
                    />
                  </div>

                  {/* Toggle 3 */}
                  <div className="toggle-item">
                    <div className="toggle-icon-box purple">
                      <BarChartOutlined />
                    </div>
                    <div className="toggle-text">
                      <strong>Cho phép học sinh xem bảng điểm</strong>
                      <span>Học sinh được xem bảng điểm của mình</span>
                    </div>
                    <Switch
                      checked={flow.settings.allowStudentViewGrades}
                      onChange={(checked) =>
                        flow.setSettings((prev) => ({ ...prev, allowStudentViewGrades: checked }))
                      }
                      className="setting-switch"
                    />
                  </div>

                  {/* Toggle 4 */}
                  <div className="toggle-item">
                    <div className="toggle-icon-box orange">
                      <CommentOutlined />
                    </div>
                    <div className="toggle-text">
                      <strong>Cho phép hoạt động bảng tin</strong>
                      <span>Cho phép hoạt động và tương tác trên bảng tin</span>
                    </div>
                    <Switch
                      checked={flow.settings.allowFeedActivity}
                      onChange={(checked) =>
                        flow.setSettings((prev) => ({ ...prev, allowFeedActivity: checked }))
                      }
                      className="setting-switch"
                    />
                  </div>
                </div>
              </section>
            </div>

            {/* Footer Action Bar */}
            <div className="settings-footer-actions">
              <div className="footer-left-delete">
                <Button danger type="default" onClick={flow.openDeleteModal} className="btn-delete-class">
                  Xóa lớp
                </Button>
                <div className="delete-hint-text">
                  <span>Xóa lớp sẽ ẩn lớp khỏi danh sách lớp đang hoạt động.</span>
                  <span className="warning-red"> Hành động này không thể hoàn tác.</span>
                </div>
              </div>

              <div className="footer-right-buttons">
                <Button type="default" onClick={flow.handleReset} className="btn-cancel">
                  Hủy
                </Button>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={flow.isSaving}
                  className="btn-save-settings"
                >
                  Lưu thay đổi
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        title="Xóa lớp học"
        open={flow.isDeleteModalOpen}
        onOk={flow.handleConfirmDelete}
        onCancel={flow.closeDeleteModal}
        okText="Xóa lớp"
        cancelText="Hủy"
        okButtonProps={{ danger: true, loading: flow.isDeleting }}
      >
        <p>Bạn có chắc chắn muốn xóa lớp học này không? Hành động này không thể hoàn tác.</p>
      </Modal>
    </main>
  );
}
