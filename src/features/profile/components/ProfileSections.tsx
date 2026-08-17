import type { PropsWithChildren } from 'react';
import { CloseOutlined } from '@ant-design/icons';
import { Modal } from 'antd';

export function ProfileDetailsSection({ children }: PropsWithChildren) {
  return <div className="profile-card profile-card--unified">{children}</div>;
}

export function TeacherBankSection({ children }: PropsWithChildren) {
  return <div className="profile-card profile-card--bank">{children}</div>;
}

export function TeacherTeachingWindowSection({ children }: PropsWithChildren) {
  return <div className="profile-card profile-card--bank">{children}</div>;
}

export function ChangePasswordSection({ children }: PropsWithChildren) {
  return <div className="profile-card profile-card--change-password">{children}</div>;
}

export function ProfileAvatarModal({ open, onCancel, children }: PropsWithChildren<{ open: boolean; onCancel: () => void }>) {
  return (
    <Modal
      open={open}
      onCancel={onCancel}
      footer={null}
      closeIcon={<CloseOutlined style={{ fontSize: '16px', color: '#64748b' }} />}
      width={560}
      className="avatar-upload-modal"
      centered
    >
      {children}
    </Modal>
  );
}
