import { useState } from 'react';
import { Input, Tooltip, message } from 'antd';
import { CheckOutlined, CloseOutlined, EditOutlined } from '@ant-design/icons';
import { useUpdateSessionLessonMutation } from '../../hooks/useSessionLesson';
import { SESSION_LESSON_LIMITS } from '../../types/sessionComment.types';
import type { SessionDetailViewModel } from '../../types/sessionDetail.types';
import { getScheduleApiErrorMessage } from '../../utils/scheduleError.utils';

interface SessionTitleHeadingProps {
  viewModel: SessionDetailViewModel;
  sessionId: string;
  isTeacher: boolean;
}

/** Modal heading = the lesson title (Lessons.Title). Teachers rename it in place. */
export function SessionTitleHeading({ viewModel, sessionId, isTeacher }: SessionTitleHeadingProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const mutation = useUpdateSessionLessonMutation(sessionId);
  const title = viewModel.lessonTitle;

  if (!isTeacher) return <h1>{viewModel.title}</h1>;

  async function save() {
    if (draft === null) return;
    const next = draft.trim();
    if (next === title) {
      setDraft(null);
      return;
    }
    try {
      await mutation.mutateAsync({
        title: next,
        contentSummary: viewModel.description,
        teacherNote: viewModel.teacherNote,
      });
      message.success('Đã đổi tên buổi học.');
      setDraft(null);
    } catch (error) {
      message.error(getScheduleApiErrorMessage(error, 'Không thể đổi tên buổi học. Vui lòng thử lại.'));
    }
  }

  if (draft !== null) {
    return (
      <div className="sd-title-edit">
        <Input
          autoFocus
          size="large"
          value={draft}
          maxLength={SESSION_LESSON_LIMITS.title}
          placeholder="Ví dụ: Phương trình bậc hai"
          aria-label="Tên buổi học"
          disabled={mutation.isPending}
          onChange={(event) => setDraft(event.target.value)}
          onPressEnter={() => void save()}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              setDraft(null);
            }
          }}
        />
        <Tooltip title="Lưu">
          <button
            type="button"
            className="sd-title-btn sd-title-btn--save"
            aria-label="Lưu tên buổi học"
            disabled={mutation.isPending}
            onClick={() => void save()}
          >
            <CheckOutlined />
          </button>
        </Tooltip>
        <Tooltip title="Hủy">
          <button
            type="button"
            className="sd-title-btn"
            aria-label="Hủy đổi tên"
            disabled={mutation.isPending}
            onClick={() => setDraft(null)}
          >
            <CloseOutlined />
          </button>
        </Tooltip>
      </div>
    );
  }

  return (
    <div className="sd-title-row">
      <h1 className={title ? undefined : 'sd-title-placeholder'}>{title || 'Chưa đặt tên buổi học'}</h1>
      <Tooltip title="Đổi tên buổi học">
        <button
          type="button"
          className="sd-title-btn"
          aria-label="Đổi tên buổi học"
          onClick={() => setDraft(title)}
        >
          <EditOutlined />
        </button>
      </Tooltip>
    </div>
  );
}
