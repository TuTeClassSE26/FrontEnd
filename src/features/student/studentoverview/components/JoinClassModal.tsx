import React, { useEffect, useState } from 'react';
import { Button, Input, Modal, message } from 'antd';
import { ArrowLeftOutlined, CloseOutlined, CopyOutlined, PlusOutlined } from '@ant-design/icons';
import { isPendingEnrollmentStatus, type JoinClassPreviewDto, type JoinClassResponse } from '../types/models';

interface JoinClassModalProps {
  open: boolean;
  onClose: () => void;
  initialInvitation?: string;
  initialStep?: 'input' | 'preview';
  onPreview?: (codeOrLink: string) => Promise<JoinClassPreviewDto>;
  onJoin?: (codeOrLink: string) => Promise<JoinClassResponse>;
  onJoinResult?: (result: JoinClassResponse) => void;
  onGoToClass?: (classId: string) => void;
  onSuccess?: () => void;
}

export const JoinClassModal: React.FC<JoinClassModalProps> = ({
  open,
  onClose,
  initialInvitation,
  initialStep = 'preview',
  onPreview,
  onJoin,
  onJoinResult,
  onGoToClass,
  onSuccess,
}) => {
  const [step, setStep] = useState<'input' | 'preview'>('input');
  const [invitationInput, setInvitationInput] = useState('');
  const [pendingInput, setPendingInput] = useState('');
  const [preview, setPreview] = useState<JoinClassPreviewDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const previewValue = pendingInput || invitationInput.trim();
  const maskedPreviewValue = previewValue.length > 42 ? `${previewValue.slice(0, 24)}...${previewValue.slice(-10)}` : previewValue;
  const isAlreadyJoined = preview?.status === 'AlreadyJoined';
  const isPendingPreview = preview?.status === 'Pending';
  const canConfirmJoin = !preview || preview.status === 'Available';

  useEffect(() => {
    if (!open || !initialInvitation) return;
    setStep(initialStep);
    setInvitationInput(initialInvitation);
    setPendingInput(initialStep === 'preview' ? initialInvitation : '');
    setPreview(null);
    setErrorMessage('');
  }, [initialInvitation, initialStep, open]);

  useEffect(() => {
    if (!open || initialStep !== 'preview' || !initialInvitation || !onPreview) return;
    let isCurrent = true;
    setIsPreviewLoading(true);
    void onPreview(initialInvitation)
      .then((previewResult) => {
        if (isCurrent) setPreview(previewResult);
      })
      .catch((err: unknown) => {
        if (!isCurrent) return;
        const errorText = err instanceof Error ? err.message : 'Không thể xem thông tin lớp từ mã hoặc link mời.';
        setErrorMessage(errorText);
      })
      .finally(() => {
        if (isCurrent) setIsPreviewLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [initialInvitation, initialStep, onPreview, open]);

  const submitJoin = async (targetInput: string) => {
    setLoading(true);
    setErrorMessage('');

    try {
      const result = onJoin ? await onJoin(targetInput) : undefined;
      if (isPendingEnrollmentStatus(result?.enrollmentStatus)) {
        message.info('Yêu cầu tham gia đã được gửi, chờ giáo viên duyệt.');
      } else {
        message.success(result?.className ? `Đã tham gia lớp ${result.className}.` : 'Tham gia lớp học thành công!');
      }
      if (result) onJoinResult?.(result);
      setInvitationInput('');
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const errorText = err instanceof Error ? err.message : 'Mã lớp hoặc link mời không hợp lệ hoặc đã hết hạn.';
      setErrorMessage(errorText);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinSubmit = async () => {
    const inputValue = invitationInput.trim();

    if (!inputValue) {
      setErrorMessage('Vui lòng nhập mã lớp hoặc dán link mời.');
      return;
    }

    setPendingInput(inputValue);
    setPreview(null);
    setErrorMessage('');
    setIsPreviewLoading(true);
    try {
      const previewResult = onPreview ? await onPreview(inputValue) : null;
      setPreview(previewResult);
      setStep('preview');
    } catch (err: unknown) {
      const errorText = err instanceof Error ? err.message : 'Không thể xem thông tin lớp từ mã hoặc link mời.';
      setErrorMessage(errorText);
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleCancel = () => {
    setStep('input');
    setInvitationInput('');
    setPendingInput('');
    setPreview(null);
    setErrorMessage('');
    onClose();
  };

  const handleCopyInvitation = async () => {
    if (!previewValue) return;
    try {
      await navigator.clipboard.writeText(previewValue);
      message.success('Đã sao chép mã hoặc link mời.');
    } catch {
      message.error('Không thể sao chép. Vui lòng thử lại.');
    }
  };

  return (
    <Modal
      open={open}
      onCancel={handleCancel}
      footer={null}
      centered
      width={720}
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
                {step === 'input'
                  ? 'Nhập mã lớp hoặc link mời do giáo viên cung cấp để xem thông tin lớp.'
                  : 'Kiểm tra thông tin lớp trước khi gửi yêu cầu tham gia.'}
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

        {step === 'input' ? (
          <div className="student-join-modal-form">
            <div className="student-join-modal-col">
              <label className="student-join-modal-label">Mã lớp hoặc link mời</label>
              <Input
                placeholder="Ví dụ: 92898074 hoặc http://localhost:8081/join-class?token=..."
                value={invitationInput}
                onChange={(e) => {
                  setInvitationInput(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                onPressEnter={() => void handleJoinSubmit()}
                className="student-join-modal-input"
              />
            </div>
          </div>
        ) : (
          <div className="student-join-preview student-join-preview--modal">
            <div className="student-join-preview__media" aria-hidden="true">TC</div>
            <div className="student-join-preview__body">
              <span className="student-join-preview__eyebrow">Thông tin lớp học</span>
              <h3>{preview?.className ?? 'Đang chờ dữ liệu lớp từ mã mời'}</h3>
              <dl className="student-join-preview__meta">
                <div><dt>Giáo viên</dt><dd>{preview?.teacherDisplayName ?? 'Sẽ hiển thị sau khi xác thực mã mời'}</dd></div>
                <div><dt>Môn học</dt><dd>{preview?.subjectName ?? 'Sẽ hiển thị từ Backend preview'}</dd></div>
                <div><dt>Khối lớp</dt><dd>{preview?.gradeLevel ?? 'Sẽ hiển thị từ Backend preview'}</dd></div>
              </dl>
              {isAlreadyJoined && <p className="student-join-preview__notice">Bạn đã ở trong lớp này.</p>}
              {isPendingPreview && <p className="student-join-preview__notice">Yêu cầu tham gia đã được gửi, chờ giáo viên duyệt.</p>}
              <div className="student-join-preview__source">
                <span>Mã hoặc link mời</span>
                <div className="student-join-preview__source-value">
                  <strong title={previewValue}>{maskedPreviewValue}</strong>
                  <button
                    type="button"
                    className="student-join-preview__copy"
                    aria-label="Sao chép mã hoặc link mời"
                    title="Sao chép"
                    onClick={() => void handleCopyInvitation()}
                  >
                    <CopyOutlined />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="student-join-modal-error">
            {errorMessage}
          </div>
        )}

        {/* Divider */}
        <div className="student-join-modal-divider" />

        {/* Footer Actions */}
        <div className="student-join-actions">
          <Button
            onClick={step === 'preview' ? () => {
              setStep('input');
              setPreview(null);
              setPendingInput('');
              setErrorMessage('');
            } : handleCancel}
            className="student-join-btn student-join-btn--secondary"
            icon={step === 'preview' ? <ArrowLeftOutlined /> : undefined}
          >
            {step === 'preview' ? 'Kiểm tra lại' : 'Hủy'}
          </Button>
          {step === 'preview' && isAlreadyJoined ? (
            <Button
              type="primary"
              onClick={() => {
                if (preview?.classId) onGoToClass?.(preview.classId);
                onSuccess?.();
                onClose();
              }}
              className="student-join-btn student-join-btn--primary"
            >
              Vào lớp
            </Button>
          ) : canConfirmJoin && !isPendingPreview && !isPreviewLoading && (
            <Button
              type="primary"
              loading={loading || isPreviewLoading}
              onClick={() => void (step === 'preview' ? submitJoin(pendingInput) : handleJoinSubmit())}
              className="student-join-btn student-join-btn--primary"
            >
              {step === 'preview' ? 'Xác nhận tham gia' : 'Xem thông tin lớp'}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
};
