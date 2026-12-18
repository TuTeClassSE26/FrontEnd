import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import dayjs from 'dayjs';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { schedulesApi } from '../../api/schedules.api';
import { getScheduleApiErrorMessage } from '../../utils/scheduleError.utils';
import type {
  DeleteSessionPreviewDto,
  DeleteSessionScope,
} from '../../types/schedule.types';
import './delete-session-dialog.css';

export interface DeleteSessionTarget {
  sessionId: string;
  patternId?: string | null;
  startDateTime?: string | null;
  endDateTime?: string | null;
}

interface DeleteSessionDialogProps extends DeleteSessionTarget {
  open: boolean;
  onConfirm: (scope: DeleteSessionScope) => void | Promise<void>;
  onCancel: () => void;
  afterClose?: () => void;
}

interface ScopeOption {
  scope: DeleteSessionScope;
  label: string;
  description: string;
  disabled: boolean;
  deleteCount: number;
  keptCount: number;
}

const WEEKDAY_LABELS = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

export function formatDeleteSessionTime(
  startDateTime?: string | null,
  endDateTime?: string | null,
): string {
  if (!startDateTime) return 'Buổi học đang chọn';
  const start = dayjs(startDateTime);
  const weekday = WEEKDAY_LABELS[start.day()];
  const timeRange = endDateTime
    ? `${start.format('HH:mm')}–${dayjs(endDateTime).format('HH:mm')}`
    : start.format('HH:mm');
  return `${weekday}, ${start.format('DD/MM')}, ${timeRange}`;
}

function buildScopeOptions(
  preview: DeleteSessionPreviewDto,
  startDateTime?: string | null,
  endDateTime?: string | null,
): ScopeOption[] {
  const following = preview.following ?? { deleteCount: 0, keptCount: 0 };
  const all = preview.all ?? { deleteCount: 0, keptCount: 0 };
  const fromDate = startDateTime ? dayjs(startDateTime).format('DD/MM') : null;
  const weekday = startDateTime ? WEEKDAY_LABELS[dayjs(startDateTime).day()] : null;
  const sameWeekday = preview.sameWeekday;
  const sameWeekdayOptions: ScopeOption[] = sameWeekday && weekday
    ? [{
        scope: 'SameWeekdayFollowing',
        label: `Các buổi ${weekday} từ buổi này trở đi`,
        description: sameWeekday.deleteCount > 0
          ? `Xóa ${sameWeekday.deleteCount} buổi ${weekday}`
          : 'Không có buổi nào có thể xóa',
        disabled: sameWeekday.deleteCount === 0,
        deleteCount: sameWeekday.deleteCount,
        keptCount: sameWeekday.keptCount,
      }]
    : [];

  return [
    {
      scope: 'Single',
      label: 'Chỉ buổi này',
      description: preview.canDeleteSingle
        ? formatDeleteSessionTime(startDateTime, endDateTime)
        : preview.singleBlockedReason ?? 'Không thể xóa buổi học này.',
      disabled: !preview.canDeleteSingle,
      deleteCount: preview.canDeleteSingle ? 1 : 0,
      keptCount: 0,
    },
    ...sameWeekdayOptions,
    {
      scope: 'Following',
      label: 'Buổi này và các buổi sau',
      description: following.deleteCount > 0
        ? `Xóa ${following.deleteCount} buổi${fromDate ? ` từ ${fromDate}` : ''}`
        : 'Không có buổi nào có thể xóa',
      disabled: following.deleteCount === 0,
      deleteCount: following.deleteCount,
      keptCount: following.keptCount,
    },
    {
      scope: 'All',
      label: 'Tất cả các buổi',
      description: all.deleteCount > 0
        ? `Xóa ${all.deleteCount} buổi chưa diễn ra`
        : 'Không có buổi nào có thể xóa',
      disabled: all.deleteCount === 0,
      deleteCount: all.deleteCount,
      keptCount: all.keptCount,
    },
  ];
}

export function DeleteSessionDialog({
  open,
  sessionId,
  startDateTime,
  endDateTime,
  onConfirm,
  onCancel,
  afterClose,
}: DeleteSessionDialogProps) {
  const [preview, setPreview] = useState<DeleteSessionPreviewDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scope, setScope] = useState<DeleteSessionScope>('Single');

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setPreview(null);
    setError(null);
    schedulesApi
      .previewDeleteSession(sessionId)
      .then((result) => {
        if (cancelled) return;
        setPreview(result);
        const options = buildScopeOptions(result, startDateTime, endDateTime);
        const firstEnabled = options.find((option) => !option.disabled);
        setScope(firstEnabled?.scope ?? 'Single');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(getScheduleApiErrorMessage(err, 'Không tải được thông tin xóa buổi học.'));
      });
    return () => {
      cancelled = true;
    };
  }, [open, sessionId, startDateTime, endDateTime]);

  const options = preview ? buildScopeOptions(preview, startDateTime, endDateTime) : [];
  const selected = options.find((option) => option.scope === scope);
  const canConfirm = Boolean(selected && !selected.disabled);
  const confirmText = !selected || selected.scope === 'Single'
    ? 'Xóa buổi học'
    : `Xóa ${selected.deleteCount} buổi`;

  const content = (
    <div className="delete-session-dialog">
      <p className="delete-session-dialog__intro">Chọn các buổi bạn muốn xóa khỏi lịch.</p>

      {error ? (
        <p className="delete-session-dialog__error" role="alert">{error}</p>
      ) : !preview ? (
        <p className="delete-session-dialog__loading">Đang tải thông tin lịch lặp...</p>
      ) : (
        <div className="delete-session-dialog__options" role="radiogroup" aria-label="Phạm vi xóa">
          {options.map((option) => {
            const isSelected = option.scope === scope;
            return (
              <button
                key={option.scope}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={option.disabled}
                className={[
                  'delete-session-dialog__option',
                  isSelected ? 'delete-session-dialog__option--selected' : '',
                  option.disabled ? 'delete-session-dialog__option--disabled' : '',
                ].filter(Boolean).join(' ')}
                onClick={() => setScope(option.scope)}
              >
                <span className="delete-session-dialog__radio" aria-hidden="true" />
                <span className="delete-session-dialog__text">
                  <span className="delete-session-dialog__label">{option.label}</span>
                  <span className="delete-session-dialog__desc">{option.description}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {selected && selected.scope !== 'Single' && selected.keptCount > 0 && (
        <p className="delete-session-dialog__kept">
          Giữ lại {selected.keptCount} buổi đã diễn ra, đã điểm danh hoặc có bài tập.
        </p>
      )}
    </div>
  );

  return (
    <ConfirmDialog
      open={open}
      type="danger"
      title="Xóa buổi học"
      content={content}
      confirmText={confirmText}
      cancelText="Hủy"
      confirmDisabled={!canConfirm}
      onConfirm={async () => {
        if (!canConfirm) return;
        await onConfirm(scope);
      }}
      onCancel={onCancel}
      afterClose={afterClose}
    />
  );
}

/**
 * Mở hộp xóa buổi thuộc lịch lặp (cùng style ConfirmDialog) và chờ người dùng chọn phạm vi.
 * Trả về true nếu đã xác nhận xóa.
 */
export function confirmDeleteSession(
  target: DeleteSessionTarget & {
    onConfirm: (scope: DeleteSessionScope) => void | Promise<void>;
  },
): Promise<boolean> {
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
        <DeleteSessionDialog
          open={open}
          sessionId={target.sessionId}
          patternId={target.patternId}
          startDateTime={target.startDateTime}
          endDateTime={target.endDateTime}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
          afterClose={destroy}
        />,
      );
    };

    async function handleConfirm(scope: DeleteSessionScope) {
      try {
        await target.onConfirm(scope);
        finish(true);
      } catch {
        finish(false);
      }
      render(false);
    }

    function handleCancel() {
      finish(false);
      render(false);
    }

    render(true);
  });
}
