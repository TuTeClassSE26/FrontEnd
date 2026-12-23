import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Modal } from 'antd';
import {
  CheckOutlined,
  CloseOutlined,
  DeleteOutlined,
  ExclamationOutlined,
  InfoCircleOutlined,
} from '@ant-design/icons';
import './confirm-dialog.css';

export type ConfirmDialogType = 'danger' | 'warning' | 'primary' | 'info';

export interface ConfirmDialogOptions {
  type?: ConfirmDialogType;
  title: string;
  content: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  confirmIcon?: React.ReactNode;
  cancelIcon?: React.ReactNode;
  loading?: boolean;
  /** Disable the confirm button (e.g. while data for the dialog is loading). */
  confirmDisabled?: boolean;
  /** Modal width in px (default 450). */
  width?: number;
  onConfirm?: () => void | Promise<void>;
  onCancel?: () => void;
}

export interface ConfirmDialogProps extends ConfirmDialogOptions {
  open: boolean;
  afterClose?: () => void;
}

/* Botanical Leaf Decorative SVG matching Image 2 */
function LeafDecoration({ className }: { className: string }) {
  return (
    <svg
      className={`confirm-dialog-card__bg-decor ${className}`}
      viewBox="0 0 140 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M10 110C35 90 45 60 40 10C65 35 60 70 50 100"
        stroke="#ffd8be"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M25 80C10 70 5 50 15 35C30 50 35 70 25 80Z"
        fill="#fff7f2"
        stroke="#ffe3d1"
        strokeWidth="1"
      />
      <path
        d="M45 65C35 50 38 30 52 20C60 38 58 55 45 65Z"
        fill="#fff7f2"
        stroke="#ffe3d1"
        strokeWidth="1"
      />
      <path
        d="M35 105C55 100 80 95 110 90"
        stroke="#ffe3d1"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M60 98C70 85 85 80 95 90C85 100 70 105 60 98Z"
        fill="#fffaf7"
        stroke="#ffeadc"
        strokeWidth="1"
      />
    </svg>
  );
}

function getDefaultBadgeIcon(type: ConfirmDialogType): React.ReactNode {
  switch (type) {
    case 'danger':
      return <DeleteOutlined />;
    case 'warning':
      return <ExclamationOutlined />;
    case 'primary':
      return <CheckOutlined />;
    case 'info':
    default:
      return <InfoCircleOutlined />;
  }
}

function getDefaultConfirmIcon(type: ConfirmDialogType): React.ReactNode {
  switch (type) {
    case 'danger':
      return <DeleteOutlined />;
    case 'primary':
      return <CheckOutlined />;
    case 'warning':
      return <ExclamationOutlined />;
    default:
      return null;
  }
}

export function ConfirmDialog({
  open,
  type = 'danger',
  title,
  content,
  confirmText,
  cancelText = 'Hủy',
  confirmIcon,
  cancelIcon = <CloseOutlined />,
  loading = false,
  confirmDisabled = false,
  width = 450,
  onConfirm,
  onCancel,
  afterClose,
}: ConfirmDialogProps) {
  const [internalLoading, setInternalLoading] = useState(false);

  const isBtnLoading = loading || internalLoading;
  const resolvedConfirmText = confirmText ?? (type === 'danger' ? 'Xóa' : 'Xác nhận');
  const resolvedConfirmIcon = confirmIcon ?? getDefaultConfirmIcon(type);

  const handleConfirm = async () => {
    if (!onConfirm) return;
    try {
      setInternalLoading(true);
      await onConfirm();
    } finally {
      setInternalLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      footer={null}
      closable={false}
      centered
      destroyOnHidden
      width={width}
      onCancel={onCancel}
      afterClose={afterClose}
      className="confirm-dialog-modal"
    >
      <div className="confirm-dialog-card">
        <LeafDecoration className="confirm-dialog-card__bg-decor--left" />
        <LeafDecoration className="confirm-dialog-card__bg-decor--right" />

        <div className="confirm-dialog-card__inner">
          <div className={`confirm-dialog-badge confirm-dialog-badge--${type}`}>
            <div className="confirm-dialog-badge__inner-circle">
              <span className="confirm-dialog-badge__icon">
                {getDefaultBadgeIcon(type)}
              </span>
            </div>
          </div>

          <h3 className="confirm-dialog-title">{title}</h3>
          <div className={`confirm-dialog-divider confirm-dialog-divider--${type}`} />

          <div className="confirm-dialog-content">{content}</div>

          <div className="confirm-dialog-actions">
            <button
              type="button"
              className="confirm-dialog-btn confirm-dialog-btn--cancel"
              onClick={onCancel}
              disabled={isBtnLoading}
            >
              {cancelIcon}
              <span>{cancelText}</span>
            </button>

            <button
              type="button"
              className={`confirm-dialog-btn confirm-dialog-btn--${type}`}
              onClick={handleConfirm}
              disabled={isBtnLoading || confirmDisabled}
            >
              {resolvedConfirmIcon}
              <span>{isBtnLoading ? 'Đang xử lý...' : resolvedConfirmText}</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/**
 * Programmatic helper to show the centered ConfirmDialog matching Image 2 design
 */
export function confirmDialog(options: ConfirmDialogOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    let settled = false;

    const destroy = () => {
      root.unmount();
      container.remove();
    };

    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    const render = (open: boolean) => {
      root.render(
        <ConfirmDialog
          open={open}
          {...options}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
          afterClose={destroy}
        />,
      );
    };

    const handleConfirm = async () => {
      try {
        if (options.onConfirm) {
          await options.onConfirm();
        }
        finish(true);
        render(false);
      } catch {
        finish(false);
        render(false);
      }
    };

    const handleCancel = () => {
      options.onCancel?.();
      finish(false);
      render(false);
    };

    render(true);
  });
}
