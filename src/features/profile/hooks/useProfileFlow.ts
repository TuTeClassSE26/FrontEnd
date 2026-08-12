import { message } from 'antd';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { validateConfirmPassword, validatePassword } from '../../../utils/passwordValidation';
import type { BankFormData } from '../types/bank.types';
import type { PasswordFormData } from '../types/password.types';
import type { ProfileFlowController, ProfileViewMode } from '../types/profile-flow.types';
import type { ProfileFormData, UpdateProfileRequest } from '../types/profile.types';
import type { UserSession } from '../types/sessions.types';
import { useUploadAvatar } from './useAvatar';
import { useChangePassword } from './useChangePassword';
import { useProfile, useUpdateProfile } from './useProfileDetails';
import { useRevokeOtherSessions, useRevokeSession, useSessions } from './useSessions';
import { useUpdateTeacherBank } from './useTeacherBank';

const emptyProfileForm: ProfileFormData = { fullName: '', email: '', phone: '', dob: '', schoolName: '', parentName: '', parentPhone: '' };
const emptyBankForm: BankFormData = { bankName: '', bankAccountNumber: '', bankAccountHolderName: '' };
const emptyPasswordForm: PasswordFormData = { currentPassword: '', newPassword: '', confirmPassword: '' };

export function useProfileFlow(): ProfileFlowController {
  const { user, refreshSession } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [messageApi, messageContextHolder] = message.useMessage();
  const [sessionMessageApi, sessionMessageContextHolder] = message.useMessage();
  const { data: profile, isLoading: isProfileLoading, isError: isProfileError, error: profileError, refetch } = useProfile();
  const updateProfileMutation = useUpdateProfile();
  const uploadAvatarMutation = useUploadAvatar();
  const changePasswordMutation = useChangePassword();
  const updateTeacherBankMutation = useUpdateTeacherBank();
  const [viewMode, setViewMode] = useState<ProfileViewMode>(() => {
    const tab = new URLSearchParams(location.search).get('tab');
    return tab === 'password' ? 'change-password' : tab === 'sessions' ? 'sessions' : 'profile';
  });
  const sessionQuery = useSessions(viewMode === 'sessions');
  const revokeSessionMutation = useRevokeSession();
  const revokeOthersMutation = useRevokeOtherSessions();
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isEditingBank, setIsEditingBank] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [formData, setFormData] = useState<ProfileFormData>(emptyProfileForm);
  const [bankForm, setBankForm] = useState<BankFormData>(emptyBankForm);
  const [passwordForm, setPasswordForm] = useState<PasswordFormData>(emptyPasswordForm);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewAvatarUrl, setPreviewAvatarUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const effectiveRole = profile?.roleName ?? (user?.role === 'teacher' ? 'Teacher' : user?.role === 'student' ? 'Student' : 'Teacher');
  const isTeacher = effectiveRole === 'Teacher' || effectiveRole === 'teacher';
  const isStudent = effectiveRole === 'Student' || effectiveRole === 'student';
  const canChangePassword = (profile?.provider ?? 'local').toLowerCase() === 'local';

  useEffect(() => {
    const tab = new URLSearchParams(location.search).get('tab');
    setViewMode(tab === 'password' ? 'change-password' : tab === 'sessions' ? 'sessions' : 'profile');
  }, [location.search]);

  useEffect(() => {
    if (profile) {
      setFormData({
        fullName: profile.fullName || '', email: profile.email || '', phone: profile.phone || '',
        dob: profile.studentProfile?.dateOfBirth?.slice(0, 10) || '', schoolName: profile.studentProfile?.schoolName || '',
        parentName: profile.studentProfile?.parentName || '', parentPhone: profile.studentProfile?.parentPhone || '',
      });
      setBankForm({
        bankName: profile.teacherBank?.bankName || '', bankAccountNumber: profile.teacherBank?.bankAccountNumber || '',
        bankAccountHolderName: profile.teacherBank?.bankAccountHolderName || '',
      });
      if (profile.avatarUrl) setPreviewAvatarUrl(profile.avatarUrl);
    } else if (user) {
      setFormData((current) => ({ ...current, fullName: user.fullName || current.fullName, email: user.email || current.email }));
    }
  }, [profile, user]);

  const resetProfileFormFromSource = () => {
    if (!profile) return;
    setFormData({
      fullName: profile.fullName || '', email: profile.email || '', phone: profile.phone || '',
      dob: profile.studentProfile?.dateOfBirth?.slice(0, 10) || '', schoolName: profile.studentProfile?.schoolName || '',
      parentName: profile.studentProfile?.parentName || '', parentPhone: profile.studentProfile?.parentPhone || '',
    });
  };
  const resetBankFormFromSource = () => setBankForm({
    bankName: profile?.teacherBank?.bankName || '', bankAccountNumber: profile?.teacherBank?.bankAccountNumber || '',
    bankAccountHolderName: profile?.teacherBank?.bankAccountHolderName || '',
  });
  const navigateToProfileRoot = () => { setViewMode('profile'); navigate(location.pathname); };

  const handleSaveProfile = async () => {
    if (!formData.fullName.trim()) { messageApi.warning('Họ và tên là bắt buộc.'); return; }
    try {
      const payload: UpdateProfileRequest = { fullName: formData.fullName.trim(), phone: formData.phone.trim() || undefined };
      if (isStudent) Object.assign(payload, {
        dateOfBirth: formData.dob || undefined, schoolName: formData.schoolName.trim() || undefined,
        parentName: formData.parentName.trim() || undefined, parentPhone: formData.parentPhone.trim() || undefined,
      });
      await updateProfileMutation.mutateAsync(payload);
      await refreshSession();
      messageApi.success('Cập nhật thông tin cá nhân thành công!');
      setIsEditingProfile(false);
    } catch (error) { messageApi.error(error instanceof Error ? error.message : 'Không thể cập nhật thông tin cá nhân.'); }
  };

  const handleSaveBank = async () => {
    try {
      await updateTeacherBankMutation.mutateAsync({
        bankName: bankForm.bankName.trim() || null, bankAccountNumber: bankForm.bankAccountNumber.trim() || null,
        bankAccountHolderName: bankForm.bankAccountHolderName.trim() || null,
      });
      messageApi.success('Cập nhật thông tin ngân hàng thành công!');
      setIsEditingBank(false);
    } catch (error) { messageApi.error(error instanceof Error ? error.message : 'Không thể cập nhật thông tin ngân hàng.'); }
  };

  const handleChangePasswordSubmit = async () => {
    if (!canChangePassword) { messageApi.warning('Tài khoản đăng nhập bằng Google không hỗ trợ đổi mật khẩu tại đây.'); return; }
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) { messageApi.warning('Vui lòng điền đầy đủ các thông tin mật khẩu.'); return; }
    const passwordError = validatePassword(passwordForm.newPassword);
    if (passwordError) { messageApi.error(passwordError); return; }
    const confirmError = validateConfirmPassword(passwordForm.newPassword, passwordForm.confirmPassword);
    if (confirmError) { messageApi.error(confirmError); return; }
    try {
      await changePasswordMutation.mutateAsync({ currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword });
      messageApi.success('Đổi mật khẩu thành công. Các phiên đăng nhập khác đã bị thu hồi.');
      setPasswordForm(emptyPasswordForm);
      navigateToProfileRoot();
    } catch (error) { messageApi.error(error instanceof Error ? error.message : 'Không thể đổi mật khẩu. Vui lòng kiểm tra lại mật khẩu hiện tại.'); }
  };

  const handleFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) { messageApi.error('Định dạng file không hỗ trợ. Vui lòng chọn ảnh JPG, PNG, WEBP hoặc GIF.'); return; }
    if (file.size > 5 * 1024 * 1024) { messageApi.error('Kích thước ảnh vượt quá 5MB.'); return; }
    setSelectedFile(file);
    setPreviewAvatarUrl(URL.createObjectURL(file));
  };
  const cancelAvatar = () => { setIsAvatarModalOpen(false); setSelectedFile(null); setPreviewAvatarUrl(profile?.avatarUrl || user?.avatarUrl || null); };
  const handleSaveAvatar = async () => {
    if (!selectedFile) { messageApi.info('Vui lòng chọn ảnh trước khi lưu.'); return; }
    try {
      const result = await uploadAvatarMutation.mutateAsync(selectedFile);
      setPreviewAvatarUrl(result.avatarUrl); await refreshSession(); messageApi.success('Cập nhật ảnh đại diện thành công!');
      setIsAvatarModalOpen(false); setSelectedFile(null);
    } catch (error) { messageApi.error(error instanceof Error ? error.message : 'Không thể cập nhật ảnh đại diện.'); }
  };

  const sessions = sessionQuery.data ?? [];
  const otherSessionsCount = sessions.filter((session) => !session.isCurrent).length;
  const handleRevokeOne = async (session: UserSession) => {
    if (session.isCurrent) return;
    try { await revokeSessionMutation.mutateAsync(session.sessionId); sessionMessageApi.success('Đã thu hồi phiên đăng nhập.'); }
    catch (error) { sessionMessageApi.error(error instanceof Error ? error.message : 'Không thể thu hồi phiên đăng nhập.'); }
  };
  const handleRevokeOthers = async () => {
    if (otherSessionsCount === 0) { sessionMessageApi.info('Không có phiên đăng nhập nào khác để thu hồi.'); return; }
    try { await revokeOthersMutation.mutateAsync(); sessionMessageApi.success('Đã thu hồi tất cả phiên đăng nhập khác.'); }
    catch (error) { sessionMessageApi.error(error instanceof Error ? error.message : 'Không thể thu hồi các phiên khác.'); }
  };

  return {
    user, profile, profileError, isProfileLoading, isProfileError, viewMode, isEditingProfile, isEditingBank,
    isAvatarModalOpen, formData, bankForm, passwordForm, previewAvatarUrl, fileInputRef, effectiveRole,
    isTeacher, isStudent, canChangePassword,
    isSaving: updateProfileMutation.isPending || updateTeacherBankMutation.isPending || uploadAvatarMutation.isPending || changePasswordMutation.isPending,
    updateTeacherBankPending: updateTeacherBankMutation.isPending, messageContextHolder,
    sessions: {
      sessions, isLoading: sessionQuery.isLoading, isFetching: sessionQuery.isFetching, isError: sessionQuery.isError,
      error: sessionQuery.error, otherSessionsCount, isBusy: revokeSessionMutation.isPending || revokeOthersMutation.isPending,
      revokeOthersPending: revokeOthersMutation.isPending, messageContextHolder: sessionMessageContextHolder,
      refetch: sessionQuery.refetch, handleRevokeOne, handleRevokeOthers,
    },
    refetch, navigateToProfileRoot,
    handleFieldChange: (field, value) => setFormData((current) => ({ ...current, [field]: value })),
    handleBankFieldChange: (field, value) => setBankForm((current) => ({ ...current, [field]: value })),
    handlePasswordFieldChange: (field, value) => setPasswordForm((current) => ({ ...current, [field]: value })),
    startEditingProfile: () => setIsEditingProfile(true), cancelProfileEdit: () => { resetProfileFormFromSource(); setIsEditingProfile(false); },
    startEditingBank: () => setIsEditingBank(true), cancelBankEdit: () => { resetBankFormFromSource(); setIsEditingBank(false); },
    openAvatarModal: () => setIsAvatarModalOpen(true), cancelAvatar,
    handleSaveProfile, handleSaveBank, handleChangePasswordSubmit, handleFileSelect, handleSaveAvatar,
  };
}
