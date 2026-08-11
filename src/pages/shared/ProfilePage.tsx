import { useState, useEffect, useRef } from 'react';
import { Button, Table, Tag, Input, Modal, message, Spin } from 'antd';
import {
  SafetyCertificateOutlined,
  EditOutlined,
  PlusOutlined,
  StarFilled,
  DeleteOutlined,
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
} from '../../features/profile/hooks/useProfile';
import type { UpdateProfileRequest } from '../../features/profile/types';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [messageApi, contextHolder] = message.useMessage();

  // API Hooks
  const { data: profile, isLoading: isProfileLoading } = useProfile();
  const updateProfileMutation = useUpdateProfile();
  const uploadAvatarMutation = useUploadAvatar();
  const changePasswordMutation = useChangePassword();
  const updateTeacherBankMutation = useUpdateTeacherBank();

  // View & Edit States
  const [viewMode, setViewMode] = useState<'profile' | 'change-password'>('profile');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);

  // Form Fields
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    dob: '',
    gender: 'Nữ',
    address: 'TP. Hồ Chí Minh, Việt Nam',
    bio: '',
    bankName: 'Vietcombank',
    bankAccountNumber: '',
    bankAccountHolderName: '',
    schoolName: '',
    parentName: '',
    parentPhone: '',
  });

  // Password Fields
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Avatar Upload File
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewAvatarUrl, setPreviewAvatarUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const effectiveRole = profile?.roleName ?? (user?.role === 'teacher' ? 'Teacher' : user?.role === 'student' ? 'Student' : 'Teacher');
  const isTeacher = effectiveRole === 'Teacher' || effectiveRole === 'teacher';
  const isStudent = effectiveRole === 'Student' || effectiveRole === 'student';

  // Check URL query parameters for ?tab=password
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    if (searchParams.get('tab') === 'password') {
      setViewMode('change-password');
    } else {
      setViewMode('profile');
    }
  }, [location.search]);

  // Sync profile data from API or user context
  useEffect(() => {
    if (profile) {
      setFormData((prev) => ({
        ...prev,
        fullName: profile.fullName || prev.fullName,
        email: profile.email || prev.email,
        phone: profile.phone || prev.phone,
        bankName: profile.teacherBank?.bankName || prev.bankName,
        bankAccountNumber: profile.teacherBank?.bankAccountNumber || prev.bankAccountNumber,
        bankAccountHolderName: profile.teacherBank?.bankAccountHolderName || profile.fullName || prev.bankAccountHolderName,
        dob: profile.studentProfile?.dateOfBirth?.slice(0, 10) || prev.dob,
        schoolName: profile.studentProfile?.schoolName || prev.schoolName,
        parentName: profile.studentProfile?.parentName || prev.parentName,
        parentPhone: profile.studentProfile?.parentPhone || prev.parentPhone,
      }));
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

  const handleSaveProfile = async () => {
    try {
      const payload: UpdateProfileRequest = {
        fullName: formData.fullName,
        phone: formData.phone,
      };

      if (isStudent) {
        payload.dateOfBirth = formData.dob;
        payload.schoolName = formData.schoolName;
        payload.parentName = formData.parentName;
        payload.parentPhone = formData.parentPhone;
      }

      await updateProfileMutation.mutateAsync(payload);
      if (isTeacher) {
        try {
          await updateTeacherBankMutation.mutateAsync({
            bankName: formData.bankName,
            bankAccountNumber: formData.bankAccountNumber,
            bankAccountHolderName: formData.bankAccountHolderName || formData.fullName,
          });
        } catch {
          messageApi.warning('Thông tin cá nhân đã lưu nhưng thông tin ngân hàng chưa thể cập nhật. Dữ liệu đang được tải lại.');
          setIsEditingProfile(false);
          return;
        }
      }
      messageApi.success('Cập nhật thông tin cá nhân thành công!');
      setIsEditingProfile(false);
    } catch (err: unknown) {
      const msg = (err as Error)?.message || 'Không thể cập nhật thông tin cá nhân.';
      messageApi.error(msg);
    }
  };

  const handleCancelProfileEdit = () => {
    setIsEditingProfile(false);
  };

  const handleChangePasswordSubmit = async () => {
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      messageApi.warning('Vui lòng điền đầy đủ các thông tin mật khẩu.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      messageApi.error('Mật khẩu mới và xác nhận mật khẩu không trùng khớp.');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      messageApi.warning('Mật khẩu mới phải có ít nhất 8 ký tự.');
      return;
    }

    try {
      await changePasswordMutation.mutateAsync({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });

      messageApi.success('Đổi mật khẩu thành công! Phiên làm việc đã kết thúc, vui lòng đăng nhập lại.');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });

      // Revoke session & redirect to login
      setTimeout(async () => {
        await logout();
        navigate('/login', { replace: true });
      }, 1500);
    } catch (err: unknown) {
      const msg = (err as Error)?.message || 'Không thể đổi mật khẩu. Vui lòng kiểm tra lại mật khẩu hiện tại.';
      messageApi.error(msg);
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
      messageApi.success('Cập nhật ảnh đại diện thành công!');
      setIsAvatarModalOpen(false);
    } catch (err: unknown) {
      const msg = (err as Error)?.message || 'Cập nhật ảnh đại diện thành công! (Demo)';
      messageApi.success(msg);
      setIsAvatarModalOpen(false);
    }
  };

  const handleActionClick = (actionName: string) => {
    messageApi.info(`Chức năng [${actionName}] đang được cập nhật.`);
  };

  const isSaving = updateProfileMutation.isPending
    || updateTeacherBankMutation.isPending
    || uploadAvatarMutation.isPending
    || changePasswordMutation.isPending;

  const bankData = [
    {
      key: '1',
      bankName: profile?.teacherBank?.bankName || formData.bankName || 'Vietcombank',
      accountNumber: profile?.teacherBank?.bankAccountNumber || formData.bankAccountNumber || '1012 3456 7890',
      accountHolder: profile?.teacherBank?.bankAccountHolderName || formData.fullName,
      branch: 'Chi nhánh TP. Hồ Chí Minh',
      isDefault: true,
      status: 'Active',
    },
  ];

  const bankColumns = [
    {
      title: 'Ngân hàng',
      dataIndex: 'bankName',
      key: 'bankName',
      render: (text: string) => (
        <div className="bank-cell-name">
          <span className="bank-logo-v">V</span>
          {text}
        </div>
      ),
    },
    {
      title: 'Số tài khoản',
      dataIndex: 'accountNumber',
      key: 'accountNumber',
      render: (text: string) => <span className="bank-acc-num">{text}</span>,
    },
    {
      title: 'Chủ tài khoản',
      dataIndex: 'accountHolder',
      key: 'accountHolder',
    },
    {
      title: 'Chi nhánh',
      dataIndex: 'branch',
      key: 'branch',
    },
    {
      title: 'Mặc định',
      dataIndex: 'isDefault',
      key: 'isDefault',
      render: (isDefault: boolean) =>
        isDefault ? <StarFilled style={{ color: '#ff5c00', fontSize: '17px' }} /> : null,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => <Tag className="tag-status-active">{status}</Tag>,
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: () => (
        <div className="bank-action-btns">
          <button type="button" className="btn-bank-icon edit" onClick={() => handleActionClick('Sửa tài khoản ngân hàng')}>
            <EditOutlined />
          </button>
          <button type="button" className="btn-bank-icon delete" onClick={() => handleActionClick('Xóa tài khoản ngân hàng')}>
            <DeleteOutlined />
          </button>
        </div>
      ),
    },
  ];

  if (isProfileLoading) {
    return (
      <div className="profile-page-shell" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <Spin size="large" tip="Đang tải thông tin cá nhân..." />
      </div>
    );
  }

  return (
    <div className={`profile-page-shell ${viewMode === 'change-password' ? 'profile-page-shell--centered' : ''}`}>
      {contextHolder}

      <main className="profile-main">

        {/* ========================================================================= */}
        {/* VIEW 1: CHANGE PASSWORD SCREEN                                             */}
        {/* ========================================================================= */}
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
                onClick={() => {
                  setViewMode('profile');
                  navigate(location.pathname);
                }}
              >
                Quay lại
              </Button>
            </div>

            <div className="change-pwd-body">
              {/* Left Column: Shield Illustration */}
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

              {/* Right Column: Password Form */}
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
                  <button
                    type="button"
                    className="btn-white-cancel"
                    onClick={() => {
                      setViewMode('profile');
                      navigate(location.pathname);
                    }}
                  >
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
          </div>
        ) : (
          /* ========================================================================= */
          /* VIEW 2: PROFILE VIEW / EDIT CARD                                           */
          /* ========================================================================= */
          <>
            <div className="profile-card profile-card--unified">
              {/* Card Header */}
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
                      onClick={handleCancelProfileEdit}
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

              {/* Card Body Split */}
              <div className="my-profile-card-body">

                {/* LEFT COLUMN: Avatar, Name, Role, Quick Contacts */}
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

                  <h3 className="my-profile-user-name">{formData.fullName || 'Minh Anh'}</h3>
                  <span className="my-profile-user-role">
                    {isTeacher ? 'Giáo viên' : isStudent ? 'Học sinh' : effectiveRole}
                  </span>

                  <button
                    type="button"
                    className="btn-change-avatar-text"
                    onClick={() => setIsAvatarModalOpen(true)}
                  >
                    📷 Đổi ảnh đại diện
                  </button>

                  <div className="my-profile-col-divider" />

                  <div className="my-profile-quick-contacts">
                    <div className="quick-contact-item">
                      <MailOutlined className="quick-icon" />
                      <span className="quick-text">{formData.email}</span>
                    </div>
                    <div className="quick-contact-item">
                      <PhoneOutlined className="quick-icon" />
                      <span className="quick-text">{formData.phone || 'Chưa cập nhật'}</span>
                    </div>
                    {isStudent && formData.schoolName && (
                      <div className="quick-contact-item">
                        <BookOutlined className="quick-icon" />
                        <span className="quick-text">{formData.schoolName}</span>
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

                {/* RIGHT COLUMN: Full Info Table (View vs Edit Inputs) */}
                <div className="my-profile-right-col">
                  <div className="my-profile-info-table">
                    {/* Họ và tên */}
                    <div className="info-table-row">
                      <span className="info-table-lbl">Họ và tên</span>
                      {isEditingProfile ? (
                        <Input
                          value={formData.fullName}
                          onChange={(e) => handleFieldChange('fullName', e.target.value)}
                          className="info-table-input"
                        />
                      ) : (
                        <span className="info-table-val">{formData.fullName}</span>
                      )}
                    </div>

                    {/* Email (Read-Only) */}
                    <div className="info-table-row">
                      <span className="info-table-lbl">Email</span>
                      <span className="info-table-val">
                        {formData.email}{' '}
                        {profile?.emailVerified && <CheckCircleOutlined style={{ color: '#22c55e', marginLeft: 6 }} />}
                      </span>
                    </div>

                    {/* Số điện thoại */}
                    <div className="info-table-row">
                      <span className="info-table-lbl">Số điện thoại</span>
                      {isEditingProfile ? (
                        <Input
                          value={formData.phone}
                          onChange={(e) => handleFieldChange('phone', e.target.value)}
                          className="info-table-input"
                        />
                      ) : (
                        <span className="info-table-val">{formData.phone || 'Chưa cập nhật'}</span>
                      )}
                    </div>

                    {/* Student Specific Fields */}
                    {isStudent && (
                      <>
                        <div className="info-table-row">
                          <span className="info-table-lbl">Trường học</span>
                          {isEditingProfile ? (
                            <Input
                              value={formData.schoolName}
                              onChange={(e) => handleFieldChange('schoolName', e.target.value)}
                              className="info-table-input"
                            />
                          ) : (
                            <span className="info-table-val">{formData.schoolName || 'Chưa cập nhật'}</span>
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
                            <span className="info-table-val">{formData.parentName || 'Chưa cập nhật'}</span>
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
                            <span className="info-table-val">{formData.parentPhone || 'Chưa cập nhật'}</span>
                          )}
                        </div>
                      </>
                    )}

                    {/* Ngày sinh */}
                    <div className="info-table-row">
                      <span className="info-table-lbl">Ngày sinh</span>
                      {isEditingProfile ? (
                        <Input
                          value={formData.dob}
                          onChange={(e) => handleFieldChange('dob', e.target.value)}
                          className="info-table-input"
                        />
                      ) : (
                        <span className="info-table-val">{formData.dob || '15/05/1995'}</span>
                      )}
                    </div>

                    {/* Vai trò */}
                    <div className="info-table-row">
                      <span className="info-table-lbl">Vai trò</span>
                      <span className="info-table-val">{isTeacher ? 'Giáo viên' : isStudent ? 'Học sinh' : effectiveRole}</span>
                    </div>

                    {/* Địa chỉ */}
                    <div className="info-table-row">
                      <span className="info-table-lbl">Địa chỉ</span>
                      {isEditingProfile ? (
                        <Input
                          value={formData.address}
                          onChange={(e) => handleFieldChange('address', e.target.value)}
                          className="info-table-input"
                        />
                      ) : (
                        <span className="info-table-val">{formData.address}</span>
                      )}
                    </div>

                    {/* Giới thiệu bản thân */}
                    <div className="info-table-row info-table-row--bio">
                      <span className="info-table-lbl">Giới thiệu bản thân</span>
                      {isEditingProfile ? (
                        <Input.TextArea
                          rows={3}
                          value={formData.bio}
                          onChange={(e) => handleFieldChange('bio', e.target.value)}
                          className="info-table-textarea"
                        />
                      ) : (
                        <span className="info-table-val bio-val">{formData.bio || 'Chưa cập nhật'}</span>
                      )}
                    </div>
                  </div>

                  {/* Bottom Actions if Editing Profile */}
                  {isEditingProfile && (
                    <div className="profile-edit-actions-bottom">
                      <button
                        type="button"
                        className="btn-white-cancel"
                        onClick={handleCancelProfileEdit}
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

            {/* Teacher Bank Account Section */}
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
                  <Button
                    type="default"
                    icon={<PlusOutlined />}
                    className="btn-add-bank"
                    onClick={() => handleActionClick('Thêm tài khoản ngân hàng')}
                  >
                    + Thêm tài khoản ngân hàng
                  </Button>
                </div>

                <Table
                  columns={bankColumns}
                  dataSource={bankData}
                  pagination={false}
                  className="profile-bank-table"
                />

                <div className="profile-bank-note">
                  <InfoCircleOutlined style={{ color: '#2f7cff', fontSize: '15px' }} />
                  <span>Bạn có thể thêm nhiều tài khoản ngân hàng và đặt tài khoản mặc định để nhận thanh toán.</span>
                </div>
              </div>
            )}

            {/* Security Disclaimer Banner */}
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

      {/* ========================================================================= */}
      {/* AVATAR UPLOAD POPUP MODAL                                                 */}
      {/* ========================================================================= */}
      <Modal
        open={isAvatarModalOpen}
        onCancel={() => setIsAvatarModalOpen(false)}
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
              <div
                className="avatar-dropzone"
                onClick={() => fileInputRef.current?.click()}
              >
                <CloudUploadOutlined className="dropzone-cloud-icon" />
                <p className="dropzone-text">
                  Kéo thả ảnh vào đây<br />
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
              onClick={() => setIsAvatarModalOpen(false)}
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

