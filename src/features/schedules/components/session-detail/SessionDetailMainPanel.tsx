import { useMemo, useState } from 'react';
import { Tooltip } from 'antd';
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent';
import type { SessionDetailViewModel } from '../../types/sessionDetail.types';
import { SessionComments } from './SessionComments';
import { SessionLessonEditModal } from './SessionLessonEditModal';

interface SessionDetailMainPanelProps {
  viewModel: SessionDetailViewModel;
  sessionId: string;
  isTeacher: boolean;
}

export function SessionDetailMainPanel({ viewModel, sessionId, isTeacher }: SessionDetailMainPanelProps) {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const formValues = useMemo(
    () => ({
      title: viewModel.lessonTitle,
      contentSummary: viewModel.description ?? '',
      teacherNote: viewModel.teacherNote ?? '',
    }),
    [viewModel.description, viewModel.lessonTitle, viewModel.teacherNote]
  );
  const hasContent = Boolean(viewModel.description) || (viewModel.showTeacherNote && Boolean(viewModel.teacherNote));

  return (
    <div className="sd-main">
      <section className="sd-section">
        <div className="sd-section-head">
          <h3>
            <span className="sd-ic sd-ic-blue">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
            </span>
            Mô tả buổi học
          </h3>
          {isTeacher && (
            <Tooltip title="Sửa thông tin buổi học">
              <button
                type="button"
                className="sd-edit-desc-btn"
                aria-label="Sửa thông tin buổi học"
                onClick={() => setIsEditOpen(true)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
              </button>
            </Tooltip>
          )}
        </div>
        <div className="sd-desc-box">
          {hasContent ? (
            <>
              {viewModel.description && (
                <AssignmentRichContent className="sd-rich-text" content={viewModel.description} />
              )}
              {viewModel.showTeacherNote && viewModel.teacherNote && (
                <div className={`sd-teacher-note${viewModel.description ? '' : ' sd-teacher-note--alone'}`}>
                  <strong>Ghi chú giáo viên:</strong>
                  <AssignmentRichContent className="sd-rich-text" content={viewModel.teacherNote} />
                </div>
              )}
            </>
          ) : (
            <p className="sd-desc-empty">
              {isTeacher ? 'Chưa có nội dung — bấm nút sửa để thêm tên và nội dung buổi học.' : 'Chưa có nội dung.'}
            </p>
          )}
        </div>
      </section>

      <section className="sd-section">
        <div className="sd-section-head">
          <h3>
            <span className="sd-ic sd-ic-violet">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </span>
            Trao đổi
          </h3>
        </div>
        <div className="sd-comments">
          <SessionComments sessionId={sessionId} />
        </div>
      </section>

      {isTeacher && (
        <SessionLessonEditModal
          open={isEditOpen}
          sessionId={sessionId}
          initialValues={formValues}
          onClose={() => setIsEditOpen(false)}
        />
      )}
    </div>
  );
}
