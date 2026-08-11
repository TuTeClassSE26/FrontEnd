import { useState, useEffect, useRef } from 'react';
import { Button, Input, Modal, message, Spin, Tag } from 'antd';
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
  CloseOutlined,
  CheckCircleOutlined,
  BookOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthProvider';
import {
  useProfile,
  useUpdateProfile,
  useUploadAvatar,
  useChangePassword,
  useUpdateTeacherBank,
  profileSessionsQueryKey,
} from '../../features/profile/hooks/useProfile';
import { ActiveSessionsPanel } from '../../features/profile/components/ActiveSessionsPanel';
import type { UpdateProfileRequest } from '../../features/profile/types';
import { validateConfirmPassword, validatePassword } from '../../features/auth/validation';
import { useQueryClient } from '@tanstack/react-query';
import { readAuthTokens } from '../../shared/services/authTokenStorage';

type ProfileViewMode = 'profile' | 'change-password' | 'sessions';

function displayOrEmpty(value?: string | null) {
  return value?.trim() ? value : 'Chưa cập nhật';
}

export function ProfilePage() {
  const { user, refreshSession } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [messageApi, contextHolder] = message.useMessage();

  const { data: profile, isLoading: isProfileLoading, isError: isProfileError, error: profileError, refetch } = useProfile();
  const updateProfileMutation = useUpdateProfile();
  const uploadAvatarMutation = useUploadAvatar();
  const changePasswordMutation = useChangePassword();
  const updateTeacherBankMutation = useUpdateTeacherBank();

  const [viewMode, setViewMode] = useState<ProfileViewMode>('profile');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isEditingBank, setIsEditingBank] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    dob: '',
    schoolName: '',
    parentName: '',
    parentPhone: '',
  });

  const [bankForm, setBankForm] = useState({
    bankName: '',
    bankAccountNumber: '',
    bankAccountHolderName: '',
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewAvatarUrl, setPreviewAvatarUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const effectiveRole = profile?.roleName
    ?? (user?.role === 'teacher' ? 'Teacher' : user?.role === 'student' ? 'Student' : 'Teacher');
  const isTeacher = effectiveRole === 'Teacher' || effectiveRole === 'teacher';
  const isStudent = effectiveRole === 'Student' || effectiveRole === 'student';
  const provider = (profile?.provider ?? 'local').toLowerCase();
  const canChangePassword = provider === 'local';

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const tab = searchParams.get('tab');
    if (tab === 'password') {
      setViewMode('change-password');
    } else if (tab === 'sessions') {
      setViewMode('sessions');
    } else {
      setViewMode('profile');
    }
  }, [location.search]);

  useEffect(() => {
    if (profile) {
      setFormData({
        fullName: profile.fullName || '',
        email: profile.email || '',
        phone: profile.phone || '',
        dob: profile.studentProfile?.dateOfBirth?.slice(0, 10) || '',
        schoolName: profile.studentProfile?.schoolName || '',
        parentName: profile.studentProfile?.parentName || '',
        parentPhone: profile.studentProfile?.parentPhone || '',
      });
      setBankForm({
        bankName: profile.teacherBank?.bankName || '',
        bankAccountNumber: profile.teacherBank?.bankAccountNumber || '',
        bankAccountHolderName: profile.teacherBank?.bankAccountHolderName || '',
      });
      if (profile.avatarUrl) {
        setPreviewAvatarUrl(profile.avatarUrl);
      }
    } else if (user) {
      setFormData((prev) => ({
        ...prev,
        fullName: user.fullName || prev.fullName,
        email: user.email || prev.email,
      }));
    }
  }, [profile, user]);

  const handleFieldChange = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const resetProfileFormFromSource = () => {
    if (!profile) return;
    setFormData({
      fullName: profile.fullName || '',
      email: profile.email || '',
      phone: profile.phone || '',
      dob: profile.studentProfile?.dateOfBirth?.slice(0, 10) || '',
      schoolName: profile.studentProfile?.schoolName || '',
      parentName: profile.studentProfile?.parentName || '',
      parentPhone: profile.studentProfile?.parentPhone || '',
    });
  };

  const resetBankFormFromSource = () => {
    setBankForm({
      bankName: profile?.teacherBank?.bankName || '',
      bankAccountNumber: profile?.teacherBank?.bankAccountNumber || '',
      bankAccountHolderName: profile?.teacherBank?.bankAccountHolderName || '',
    });
  };

  const navigateToProfileRoot = () => {
    setViewMode('profile');
    navigate(location.pathname);
  };

  const handleSaveProfile = async () => {
    if (!formData.fullName.trim()) {
      messageApi.warning('Họ và tên là bắt buộc.');
      return;
    }

    try {
      const payload: UpdateProfileRequest = {
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim() || undefined,
      };

      if (isStudent) {
        payload.dateOfBirth = formData.dob || undefined;
        payload.schoolName = formData.schoolName.trim() || undefined;
        payload.parentName = formData.parentName.trim() || undefined;
        payload.parentPhone = formData.parentPhone.trim() || undefined;
      }

      await updateProfileMutation.mutateAsync(payload);
      await refreshSession();
      messageApi.success('Cập nhật thông tin cá nhân thành công!');
      setIsEditingProfile(false);
    } catch (err: unknown) {
      messageApi.error(err instanceof Error ? err.message : 'Không thể cập nhật thông tin cá nhân.');
    }
  };

  const handleSaveBank = async () => {
    try {
      await updateTeacherBankMutation.mutateAsync({
        bankName: bankForm.bankName.trim() || null,
        bankAccountNumber: bankForm.bankAccountNumber.trim() || null,
        bankAccountHolderName: bankForm.bankAccountHolderName.trim() || null,
      });
      messageApi.success('Cập nhật thông tin ngân hàng thành công!');
      setIsEditingBank(false);
    } catch (err: unknown) {
      messageApi.error(err instanceof Error ? err.message : 'Không thể cập nhật thông tin ngân hàng.');
    }
  };

  const handleChangePasswordSubmit = async () => {
    if (!canChangePassword) {
      messageApi.warning('Tài khoản đăng nhập bằng Google không hỗ trợ đổi mật khẩu tại đây.');
      return;
    }
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      messageApi.warning('Vui lòng điền đầy đủ các thông tin mật khẩu.');
      return;
    }

    const passwordError = validatePassword(passwordForm.newPassword);
    if (passwordError) {
      messageApi.error(passwordError);
      return;
    }

    const confirmError = validateConfirmPassword(passwordForm.newPassword, passwordForm.confirmPassword);
    if (confirmError) {
      messageApi.error(confirmError);
      return;
    }

    const refreshToken = readAuthTokens()?.refreshToken;
    if (!refreshToken) {
      messageApi.error('Không tìm thấy phiên hiện tại. Vui lòng đăng nhập lại.');
      return;
    }

    try {
      await changePasswordMutation.mutateAsync({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
        currentRefreshToken: refreshToken,
      });

      messageApi.success('Đổi mật khẩu thành công. Các phiên đăng nhập khác đã bị thu hồi.');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      void queryClient.invalidateQueries({ queryKey: profileSessionsQueryKey });
      navigateToProfileRoot();
    } catch (err: unknown) {
      messageApi.error(
        err instanceof Error
          ? err.message
          : 'Không thể đổi mật khẩu. Vui lòng kiểm tra lại mật khẩu hiện tại.',
      );
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
      if (!allowedTypes.includes(file.type)) {
        messageApi.error('Định dạng file không hỗ trợ. Vui lòng chọn ảnh JPG, PNG, WEBP hoặc GIF.');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        messageApi.error('Kích thước ảnh vượt quá 5MB.');
        return;
      }
      setSelectedFile(file);
      setPreviewAvatarUrl(URL.createObjectURL(file));
    }
  };

  const handleSaveAvatar = async () => {
    if (!selectedFile) {
      messageApi.info('Vui lòng chọn ảnh trước khi lưu.');
      return;
    }

    try {
      const res = await uploadAvatarMutation.mutateAsync(selectedFile);
      setPreviewAvatarUrl(res.avatarUrl);
      await refreshSession();
      messageApi.success('Cập nhật ảnh đại diện thành công!');
      setIsAvatarModalOpen(false);
      setSelectedFile(null);
    } catch (err: unknown) {
      messageApi.error(err instanceof Error ? err.message : 'Không thể cập nhật ảnh đại diện.');
    }
  };

  const isSaving = updateProfileMutation.isPending
    || updateTeacherBankMutation.isPending
    || uploadAvatarMutation.isPending
    || changePasswordMutation.isPending;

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
      {contextHolder}

      <main className="profile-main">
        {viewMode === 'change-password' ? (
          <div className="profile-card profile-card--change-password">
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
                      onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                    />
                  </div>

                  <div className="pwd-form-group">
                    <label className="pwd-form-label">Mật khẩu mới <span className="req">*</span></label>
                    <Input.Password
                      size="large"
                      placeholder="••••••••"
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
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
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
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
          </div>
        ) : viewMode === 'sessions' ? (
          <ActiveSessionsPanel onBack={navigateToProfileRoot} />
        ) : (
          <>
            <div className="profile-card profile-card--unified">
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
                      onClick={() => {
                        resetProfileFormFromSource();
                        setIsEditingProfile(false);
                      }}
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
                    onClick={() => setIsEditingProfile(true)}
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
                      onClick={() => setIsAvatarModalOpen(true)}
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
                    onClick={() => setIsAvatarModalOpen(true)}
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
                        onClick={() => {
                          resetProfileFormFromSource();
                          setIsEditingProfile(false);
                        }}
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
            </div>

            {isTeacher && (
              <div className="profile-card profile-card--bank">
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
                        onClick={() => {
                          resetBankFormFromSource();
                          setIsEditingBank(false);
                        }}
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        className="btn-navy-primary"
                        disabled={isSaving}
                        onClick={() => void handleSaveBank()}
                      >
                        {updateTeacherBankMutation.isPending ? 'Đang lưu...' : 'Lưu ngân hàng'}
                      </button>
                    </div>
                  ) : (
                    <Button
                      type="default"
                      icon={<EditOutlined />}
                      className="btn-edit-profile-blue"
                      onClick={() => setIsEditingBank(true)}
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
                        onChange={(e) => setBankForm((prev) => ({ ...prev, bankName: e.target.value }))}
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
                        onChange={(e) => setBankForm((prev) => ({ ...prev, bankAccountNumber: e.target.value }))}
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
                        onChange={(e) => setBankForm((prev) => ({ ...prev, bankAccountHolderName: e.target.value }))}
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
              </div>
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

      <Modal
        open={isAvatarModalOpen}
        onCancel={() => {
          setIsAvatarModalOpen(false);
          setSelectedFile(null);
          setPreviewAvatarUrl(profile?.avatarUrl || user?.avatarUrl || null);
        }}
        footer={null}
        closeIcon={<CloseOutlined style={{ fontSize: '16px', color: '#64748b' }} />}
        width={560}
        className="avatar-upload-modal"
        centered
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
              onClick={() => {
                setIsAvatarModalOpen(false);
                setSelectedFile(null);
                setPreviewAvatarUrl(profile?.avatarUrl || user?.avatarUrl || null);
              }}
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
      </Modal>
    </div>
  );
}
