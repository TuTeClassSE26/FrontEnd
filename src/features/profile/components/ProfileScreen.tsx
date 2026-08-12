import { Button, Input, Spin, Tag } from 'antd';
import {
  SafetyCertificateOutlined,
  EditOutlined,
  InfoCircleOutlined,
  MailOutlined,
  PhoneOutlined,
  CreditCardOutlined,
  ArrowLeftOutlined,
  CloudUploadOutlined,
  CameraOutlined,
  CheckCircleOutlined,
  BookOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { ActiveSessionsPanel } from './ActiveSessionsPanel';
import { ChangePasswordSection, ProfileAvatarModal, ProfileDetailsSection, TeacherBankSection } from './ProfileSections';
import type { ProfileFlowController } from '../types/profile-flow.types';

function displayOrEmpty(value?: string | null) {
  return value?.trim() ? value : 'Chưa cập nhật';
}

export function ProfileScreen({ flow }: { flow: ProfileFlowController }) {
  const {
    user, profile, profileError, isProfileLoading, isProfileError, refetch,
    viewMode, isEditingProfile, isEditingBank, isAvatarModalOpen,
    formData, bankForm, passwordForm, previewAvatarUrl, fileInputRef,
    effectiveRole, isTeacher, isStudent, canChangePassword, isSaving,
    updateTeacherBankPending, messageContextHolder, sessions,
    navigateToProfileRoot, handleFieldChange, handleBankFieldChange,
    handlePasswordFieldChange, startEditingProfile, cancelProfileEdit,
    startEditingBank, cancelBankEdit, openAvatarModal, cancelAvatar,
    handleSaveProfile, handleSaveBank, handleChangePasswordSubmit,
    handleFileSelect, handleSaveAvatar,
  } = flow;

  if (isProfileLoading) {
    return (
      <div className="profile-page-shell" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <Spin size="large" tip="Đang tải thông tin cá nhân..." />
      </div>
    );
  }

  if (isProfileError && !profile) {
    return (
      <div className="profile-page-shell" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh', gap: 16 }}>
        <p>{profileError instanceof Error ? profileError.message : 'Không thể tải hồ sơ cá nhân.'}</p>
        <button type="button" className="btn-navy-primary" onClick={() => void refetch()}>
          Thử lại
        </button>
      </div>
    );
  }

  return (
    <div className={`profile-page-shell ${viewMode !== 'profile' ? 'profile-page-shell--centered' : ''}`}>
      {messageContextHolder}

      <main className="profile-main">
        {viewMode === 'change-password' ? (
          <ChangePasswordSection>
            <div className="change-pwd-head">
              <div>
                <h2 className="my-profile-title">Đổi mật khẩu</h2>
                <p className="my-profile-sub">Cập nhật mật khẩu để bảo vệ tài khoản của bạn.</p>
              </div>
              <Button
                type="default"
                icon={<ArrowLeftOutlined />}
                className="btn-white-cancel"
                onClick={navigateToProfileRoot}
              >
                Quay lại
              </Button>
            </div>

            {!canChangePassword ? (
              <div className="pwd-provider-notice">
                <InfoCircleOutlined />
                <span>
                  Tài khoản đăng nhập bằng {profile?.provider || 'Google'} không có mật khẩu nội bộ.
                  Vui lòng quản lý mật khẩu tại nhà cung cấp đăng nhập.
                </span>
              </div>
            ) : (
              <div className="change-pwd-body">
                <div className="change-pwd-left-col">
                  <div className="pwd-shield-illustration">
                    <div className="pwd-shield-ring">
                      <SafetyCertificateOutlined className="pwd-shield-icon" />
                    </div>
                    <div className="pwd-dots-badge">••••••••</div>
                  </div>

                  <div className="pwd-info-callout">
                    <InfoCircleOutlined className="pwd-info-icon" />
                    <span>
                      Mật khẩu nên có ít nhất 8 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt.
                    </span>
                  </div>
                </div>

                <div className="change-pwd-right-col">
                  <div className="pwd-form-group">
                    <label className="pwd-form-label">Mật khẩu hiện tại <span className="req">*</span></label>
                    <Input.Password
                      size="large"
                      placeholder="••••••••"
                      value={passwordForm.currentPassword}
                      onChange={(e) => handlePasswordFieldChange('currentPassword', e.target.value)}
                    />
                  </div>

                  <div className="pwd-form-group">
                    <label className="pwd-form-label">Mật khẩu mới <span className="req">*</span></label>
                    <Input.Password
                      size="large"
                      placeholder="••••••••"
                      value={passwordForm.newPassword}
                      onChange={(e) => handlePasswordFieldChange('newPassword', e.target.value)}
                    />
                    <span className="pwd-form-hint">
                      Ít nhất 8 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt.
                    </span>
                  </div>

                  <div className="pwd-form-group">
                    <label className="pwd-form-label">Xác nhận mật khẩu mới <span className="req">*</span></label>
                    <Input.Password
                      size="large"
                      placeholder="••••••••"
                      value={passwordForm.confirmPassword}
                      onChange={(e) => handlePasswordFieldChange('confirmPassword', e.target.value)}
                    />
                  </div>

                  <div className="pwd-action-footer">
                    <button type="button" className="btn-white-cancel" onClick={navigateToProfileRoot}>
                      Hủy
                    </button>
                    <button
                      type="button"
                      className="btn-navy-primary"
                      disabled={isSaving}
                      onClick={() => void handleChangePasswordSubmit()}
                    >
                      {isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </ChangePasswordSection>
        ) : viewMode === 'sessions' ? (
          <ActiveSessionsPanel sessions={sessions} onBack={navigateToProfileRoot} />
        ) : (
          <>
            <ProfileDetailsSection>
              <div className="my-profile-card-head">
                <div>
                  <h2 className="my-profile-title">
                    Hồ sơ của tôi{' '}
                    {profile?.emailVerified && (
                      <Tag color="success" icon={<CheckCircleOutlined />}>
                        Đã xác thực email
                      </Tag>
                    )}
                  </h2>
                  <p className="my-profile-sub">Xem và quản lý thông tin cá nhân của bạn.</p>
                </div>

                {isEditingProfile ? (
                  <div className="profile-edit-actions-top">
                    <button
                      type="button"
                      className="btn-white-cancel"
                      onClick={cancelProfileEdit}
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      className="btn-navy-primary"
                      disabled={isSaving}
                      onClick={() => void handleSaveProfile()}
                    >
                      {isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
                    </button>
                  </div>
                ) : (
                  <Button
                    type="default"
                    icon={<EditOutlined />}
                    className="btn-edit-profile-blue"
                    onClick={startEditingProfile}
                  >
                    Chỉnh sửa
                  </Button>
                )}
              </div>

              <div className="my-profile-card-body">
                <div className="my-profile-left-col">
                  <div className="my-profile-avatar-wrapper">
                    <div className="my-profile-avatar-circle">
                      <img
                        src={previewAvatarUrl || profile?.avatarUrl || user?.avatarUrl || '/assets/sticker/img9.png'}
                        alt="Avatar"
                      />
                    </div>
                    <button
                      type="button"
                      className="btn-avatar-edit-overlay"
                      title="Cập nhật ảnh đại diện"
                      onClick={openAvatarModal}
                    >
                      <CameraOutlined />
                    </button>
                  </div>

                  <h3 className="my-profile-user-name">{displayOrEmpty(formData.fullName)}</h3>
                  <span className="my-profile-user-role">
                    {isTeacher ? 'Giáo viên' : isStudent ? 'Học sinh' : effectiveRole}
                  </span>

                  <button
                    type="button"
                    className="btn-change-avatar-text"
                    onClick={openAvatarModal}
                  >
                    Đổi ảnh đại diện
                  </button>

                  <div className="my-profile-col-divider" />

                  <div className="my-profile-quick-contacts">
                    <div className="quick-contact-item">
                      <MailOutlined className="quick-icon" />
                      <span className="quick-text">{displayOrEmpty(formData.email)}</span>
                    </div>
                    <div className="quick-contact-item">
                      <PhoneOutlined className="quick-icon" />
                      <span className="quick-text">{displayOrEmpty(formData.phone)}</span>
                    </div>
                    {isStudent && (
                      <div className="quick-contact-item">
                        <BookOutlined className="quick-icon" />
                        <span className="quick-text">{displayOrEmpty(formData.schoolName)}</span>
                      </div>
                    )}
                    {isStudent && formData.parentName && (
                      <div className="quick-contact-item">
                        <UserOutlined className="quick-icon" />
                        <span className="quick-text">Phụ huynh: {formData.parentName}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="my-profile-right-col">
                  <div className="my-profile-info-table">
                    <div className="info-table-row">
                      <span className="info-table-lbl">Họ và tên</span>
                      {isEditingProfile ? (
                        <Input
                          value={formData.fullName}
                          onChange={(e) => handleFieldChange('fullName', e.target.value)}
                          className="info-table-input"
                        />
                      ) : (
                        <span className="info-table-val">{displayOrEmpty(formData.fullName)}</span>
                      )}
                    </div>

                    <div className="info-table-row">
                      <span className="info-table-lbl">Email</span>
                      <span className="info-table-val">
                        {displayOrEmpty(formData.email)}{' '}
                        {profile?.emailVerified && (
                          <CheckCircleOutlined style={{ color: '#22c55e', marginLeft: 6 }} />
                        )}
                      </span>
                    </div>

                    <div className="info-table-row">
                      <span className="info-table-lbl">Số điện thoại</span>
                      {isEditingProfile ? (
                        <Input
                          value={formData.phone}
                          onChange={(e) => handleFieldChange('phone', e.target.value)}
                          className="info-table-input"
                        />
                      ) : (
                        <span className="info-table-val">{displayOrEmpty(formData.phone)}</span>
                      )}
                    </div>

                    <div className="info-table-row">
                      <span className="info-table-lbl">Vai trò</span>
                      <span className="info-table-val">
                        {isTeacher ? 'Giáo viên' : isStudent ? 'Học sinh' : effectiveRole}
                      </span>
                    </div>

                    {isStudent && (
                      <>
                        <div className="info-table-row">
                          <span className="info-table-lbl">Ngày sinh</span>
                          {isEditingProfile ? (
                            <Input
                              type="date"
                              value={formData.dob}
                              onChange={(e) => handleFieldChange('dob', e.target.value)}
                              className="info-table-input"
                            />
                          ) : (
                            <span className="info-table-val">{displayOrEmpty(formData.dob)}</span>
                          )}
                        </div>

                        <div className="info-table-row">
                          <span className="info-table-lbl">Trường học</span>
                          {isEditingProfile ? (
                            <Input
                              value={formData.schoolName}
                              onChange={(e) => handleFieldChange('schoolName', e.target.value)}
                              className="info-table-input"
                            />
                          ) : (
                            <span className="info-table-val">{displayOrEmpty(formData.schoolName)}</span>
                          )}
                        </div>

                        <div className="info-table-row">
                          <span className="info-table-lbl">Họ tên phụ huynh</span>
                          {isEditingProfile ? (
                            <Input
                              value={formData.parentName}
                              onChange={(e) => handleFieldChange('parentName', e.target.value)}
                              className="info-table-input"
                            />
                          ) : (
                            <span className="info-table-val">{displayOrEmpty(formData.parentName)}</span>
                          )}
                        </div>

                        <div className="info-table-row">
                          <span className="info-table-lbl">SĐT phụ huynh</span>
                          {isEditingProfile ? (
                            <Input
                              value={formData.parentPhone}
                              onChange={(e) => handleFieldChange('parentPhone', e.target.value)}
                              className="info-table-input"
                            />
                          ) : (
                            <span className="info-table-val">{displayOrEmpty(formData.parentPhone)}</span>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  {isEditingProfile && (
                    <div className="profile-edit-actions-bottom">
                      <button
                        type="button"
                        className="btn-white-cancel"
                        onClick={cancelProfileEdit}
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        className="btn-navy-primary"
                        disabled={isSaving}
                        onClick={() => void handleSaveProfile()}
                      >
                        {isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </ProfileDetailsSection>

            {isTeacher && (
              <TeacherBankSection>
                <div className="profile-bank-head">
                  <div>
                    <div className="profile-card-title">
                      <CreditCardOutlined style={{ color: '#ff5c00' }} />
                      <span>Thông tin tài khoản ngân hàng</span>
                    </div>
                    <p className="profile-bank-sub">
                      Dùng để nhận thanh toán học phí, hoàn tiền hoặc các giao dịch khác.
                    </p>
                  </div>
                  {isEditingBank ? (
                    <div className="profile-edit-actions-top">
                      <button
                        type="button"
                        className="btn-white-cancel"
                        onClick={cancelBankEdit}
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        className="btn-navy-primary"
                        disabled={isSaving}
                        onClick={() => void handleSaveBank()}
                      >
                        {updateTeacherBankPending ? 'Đang lưu...' : 'Lưu ngân hàng'}
                      </button>
                    </div>
                  ) : (
                    <Button
                      type="default"
                      icon={<EditOutlined />}
                      className="btn-edit-profile-blue"
                      onClick={startEditingBank}
                    >
                      Chỉnh sửa
                    </Button>
                  )}
                </div>

                <div className="bank-form-grid">
                  <div className="bank-form-field">
                    <label>Ngân hàng</label>
                    {isEditingBank ? (
                      <Input
                        value={bankForm.bankName}
                        onChange={(e) => handleBankFieldChange('bankName', e.target.value)}
                        placeholder="Ví dụ: Vietcombank"
                      />
                    ) : (
                      <span>{displayOrEmpty(bankForm.bankName)}</span>
                    )}
                  </div>
                  <div className="bank-form-field">
                    <label>Số tài khoản</label>
                    {isEditingBank ? (
                      <Input
                        value={bankForm.bankAccountNumber}
                        onChange={(e) => handleBankFieldChange('bankAccountNumber', e.target.value)}
                        placeholder="Nhập số tài khoản"
                      />
                    ) : (
                      <span>{displayOrEmpty(bankForm.bankAccountNumber)}</span>
                    )}
                  </div>
                  <div className="bank-form-field">
                    <label>Chủ tài khoản</label>
                    {isEditingBank ? (
                      <Input
                        value={bankForm.bankAccountHolderName}
                        onChange={(e) => handleBankFieldChange('bankAccountHolderName', e.target.value)}
                        placeholder="Họ tên chủ tài khoản"
                      />
                    ) : (
                      <span>{displayOrEmpty(bankForm.bankAccountHolderName)}</span>
                    )}
                  </div>
                </div>

                <div className="profile-bank-note">
                  <InfoCircleOutlined style={{ color: '#2f7cff', fontSize: '15px' }} />
                  <span>Mỗi giáo viên chỉ có một bộ thông tin ngân hàng để nhận thanh toán.</span>
                </div>
              </TeacherBankSection>
            )}

            <div className="profile-disclaimer-banner">
              <SafetyCertificateOutlined className="disclaimer-icon" />
              <div>
                <b>Bảo mật thông tin</b>
                <p>Chúng tôi cam kết bảo mật thông tin cá nhân và chỉ sử dụng cho mục đích vận hành hệ thống.</p>
              </div>
            </div>
          </>
        )}
      </main>

      <ProfileAvatarModal
        open={isAvatarModalOpen}
        onCancel={cancelAvatar}
      >
        <div className="avatar-modal-content">
          <h3 className="avatar-modal-title">Cập nhật ảnh đại diện</h3>

          <div className="avatar-modal-body">
            <div className="avatar-modal-left">
              <div className="avatar-modal-circle">
                <img
                  src={previewAvatarUrl || profile?.avatarUrl || user?.avatarUrl || '/assets/sticker/img9.png'}
                  alt="Avatar Preview"
                />
                <button
                  type="button"
                  className="btn-modal-avatar-edit"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <EditOutlined />
                </button>
              </div>
            </div>

            <div className="avatar-modal-right">
              <div className="avatar-dropzone" onClick={() => fileInputRef.current?.click()}>
                <CloudUploadOutlined className="dropzone-cloud-icon" />
                <p className="dropzone-text">
                  Kéo thả ảnh vào đây
                  <br />
                  <span>hoặc</span>
                </p>
                <button type="button" className="btn-dropzone-select">
                  Chọn ảnh từ thiết bị
                </button>

                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/png, image/jpeg, image/jpg, image/webp, image/gif"
                  style={{ display: 'none' }}
                  onChange={handleFileSelect}
                />
              </div>

              <p className="avatar-format-hint">
                Định dạng: JPG, PNG, WEBP, GIF. Kích thước tối đa: 5MB.
              </p>
            </div>
          </div>

          <div className="avatar-modal-footer">
            <button
              type="button"
              className="btn-white-cancel"
              onClick={cancelAvatar}
            >
              Hủy
            </button>
            <button
              type="button"
              className="btn-navy-primary"
              disabled={isSaving}
              onClick={() => void handleSaveAvatar()}
            >
              {isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </div>
      </ProfileAvatarModal>
    </div>
  );
}
