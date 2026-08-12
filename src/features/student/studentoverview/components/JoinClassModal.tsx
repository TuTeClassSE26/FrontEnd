import React, { useState } from 'react';
import { Button, Input, Modal, message } from 'antd';
import { CloseOutlined, PlusOutlined } from '@ant-design/icons';
import type { JoinClassResponse } from '../types';

interface JoinClassModalProps {
  open: boolean;
  onClose: () => void;
  onJoin?: (codeOrLink: string) => Promise<JoinClassResponse>;
  onSuccess?: () => void;
}

export const JoinClassModal: React.FC<JoinClassModalProps> = ({
  open,
  onClose,
  onJoin,
  onSuccess,
}) => {
  const [classCode, setClassCode] = useState('');
  const [inviteLink, setInviteLink] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleJoinSubmit = async () => {
    const codeValue = classCode.trim();
    const linkValue = inviteLink.trim();

    if (!codeValue && !linkValue) {
      setErrorMessage('Vui lòng nhập mã lớp hoặc dán link mời.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const targetInput = codeValue || linkValue;
      const result = onJoin ? await onJoin(targetInput) : undefined;
      message.success(result?.className ? `Đã tham gia lớp ${result.className}.` : 'Tham gia lớp học thành công!');
      setClassCode('');
      setInviteLink('');
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const errorText = err instanceof Error ? err.message : 'Mã lớp hoặc link mời không hợp lệ hoặc đã hết hạn.';
      setErrorMessage(errorText);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setClassCode('');
    setInviteLink('');
    setErrorMessage('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onCancel={handleCancel}
      footer={null}
      centered
      width={580}
      closeIcon={null}
      modalRender={(node) => (
        <div className="student-join-modal-wrapper">
          {node}
        </div>
      )}
    >
      <div className="student-join-modal-container">
        {/* Header Row */}
        <div className="student-join-modal-head">
          <div className="student-join-modal-title-group">
            <span className="student-join-modal-icon">
              <PlusOutlined />
            </span>
            <div>
              <h2 className="student-join-modal-title">Tham gia lớp học</h2>
              <p className="student-join-modal-sub">
                Nhập mã lớp hoặc link mời do giáo viên cung cấp để thêm lớp vào sổ học tập.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="student-join-modal-close"
            onClick={handleCancel}
            aria-label="Đóng"
          >
            <CloseOutlined />
          </button>
        </div>

        {/* 2 Column Form Fields matching Image 1 */}
        <div className="student-join-modal-form">
          <div className="student-join-modal-col">
            <label className="student-join-modal-label">Mã lớp</label>
            <Input
              placeholder="Ví dụ: MATH9A"
              value={classCode}
              onChange={(e) => {
                setClassCode(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              onPressEnter={() => void handleJoinSubmit()}
              className="student-join-modal-input"
            />
          </div>

          <div className="student-join-modal-col">
            <label className="student-join-modal-label">Link mời</label>
            <Input
              placeholder="https://tuteclass.vn/join/..."
              value={inviteLink}
              onChange={(e) => {
                setInviteLink(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              onPressEnter={() => void handleJoinSubmit()}
              className="student-join-modal-input"
            />
          </div>
        </div>

        {errorMessage && (
          <div className="student-join-modal-error">
            {errorMessage}
          </div>
        )}

        {/* Divider */}
        <div className="student-join-modal-divider" />

        {/* Footer Actions */}
        <div className="student-join-modal-footer">
          <Button
            onClick={handleCancel}
            className="student-join-modal-btn-cancel"
          >
            Hủy
          </Button>
          <Button
            type="primary"
            loading={loading}
            onClick={() => void handleJoinSubmit()}
            className="student-join-modal-btn-submit"
          >
            Tham gia lớp
          </Button>
        </div>
      </div>
    </Modal>
  );
};
