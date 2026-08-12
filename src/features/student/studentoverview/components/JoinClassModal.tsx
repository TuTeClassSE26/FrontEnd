import React, { useState } from 'react';
import { Button, Input, Modal, message } from 'antd';
import { UsergroupAddOutlined } from '@ant-design/icons';

interface JoinClassModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const JoinClassModal: React.FC<JoinClassModalProps> = ({
  open,
  onClose,
  onSuccess,
}) => {
  const [inviteInput, setInviteInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleJoin = async () => {
    const trimmed = inviteInput.trim();
    if (!trimmed) {
      setErrorMessage('Vui lòng nhập mã lớp học hoặc đường link mời.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      // Simulate API join call or link resolution
      await new Promise((resolve) => setTimeout(resolve, 800));

      message.success('Tham gia lớp học thành công!');
      setInviteInput('');
      onSuccess?.();
      onClose();
    } catch {
      setErrorMessage('Mã lớp học không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setInviteInput('');
    setErrorMessage('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onCancel={handleCancel}
      footer={null}
      centered
      width={440}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 19, fontWeight: 800, color: '#0b2f66' }}>
          <span style={{ display: 'grid', placeItems: 'center', width: 36, height: 36, borderRadius: 10, background: '#fff0e2', color: '#ff5c00', fontSize: 18 }}>
            <UsergroupAddOutlined />
          </span>
          <span>Tham gia lớp học</span>
        </div>
      }
    >
      <div style={{ paddingTop: 12, paddingBottom: 8 }}>
        <p style={{ color: '#385178', fontSize: 14, marginBottom: 16, lineHeight: 1.5 }}>
          Nhập mã mởi (8 ký tự) hoặc dán đường link mời do giáo viên cung cấp để gia nhập lớp học.
        </p>

        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontWeight: 700, fontSize: 13, color: '#0b2f66', marginBottom: 6 }}>
            Mã lớp / Link mời <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <Input
            placeholder="Ví dụ: 12345678 hoặc https://.../join-class?token=..."
            value={inviteInput}
            onChange={(e) => {
              setInviteInput(e.target.value);
              if (errorMessage) setErrorMessage('');
            }}
            onPressEnter={() => void handleJoin()}
            size="large"
            style={{ borderRadius: 12 }}
            status={errorMessage ? 'error' : undefined}
            autoFocus
          />
          {errorMessage && (
            <span style={{ display: 'block', marginTop: 6, color: '#ef4444', fontSize: 12.5, fontWeight: 600 }}>
              {errorMessage}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24 }}>
          <Button
            size="large"
            onClick={handleCancel}
            style={{ borderRadius: 12, fontWeight: 700, color: '#385178' }}
          >
            Hủy
          </Button>
          <Button
            type="primary"
            size="large"
            loading={loading}
            onClick={() => void handleJoin()}
            style={{
              borderRadius: 12,
              fontWeight: 800,
              background: '#ff5c00',
              borderColor: '#ff5c00',
              boxShadow: '0 4px 14px rgba(255, 92, 0, 0.25)',
            }}
          >
            Tham gia ngay
          </Button>
        </div>
      </div>
    </Modal>
  );
};
