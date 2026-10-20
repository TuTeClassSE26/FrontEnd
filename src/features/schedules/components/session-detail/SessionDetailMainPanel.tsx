import { useMemo, useState } from 'react';
import { MoreOutlined } from '@ant-design/icons';
import { Dropdown, message } from 'antd';
import dayjs from 'dayjs';
import { useProfileDetails } from '@/features/profile/hooks/useProfileDetails';
import { confirmDialog } from '@/shared/components/ConfirmDialog';
import type { SessionDetailViewModel } from '../../types/sessionDetail.types';
import type { LessonCommentDto } from '../../types/schedule.types';
import {
  useCreateLessonCommentMutation,
  useDeleteLessonCommentMutation,
  useLessonComments,
  useUpdateLessonCommentMutation,
  useUpdateLessonContentMutation,
} from '../../hooks/useSchedules';
import { getScheduleApiErrorMessage } from '../../utils/scheduleError.utils';

interface SessionDetailMainPanelProps {
  sessionId: string;
  viewModel: SessionDetailViewModel;
  isTeacher: boolean;
  lessonTitle: string;
  description: string;
  teacherNote: string;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts.slice(-2).map((part) => part[0]?.toUpperCase() ?? '').join('');
}

function formatCommentTime(iso: string) {
  const time = dayjs(iso);
  const clock = time.format('HH:mm');
  const today = dayjs();
  if (time.isSame(today, 'day')) return `${clock}, hôm nay`;
  if (time.isSame(today.subtract(1, 'day'), 'day')) return `${clock}, hôm qua`;
  return `${clock} ${time.format('DD/MM')}`;
}

export function SessionDetailMainPanel({
  sessionId,
  viewModel,
  isTeacher,
  lessonTitle,
  description,
  teacherNote,
}: SessionDetailMainPanelProps) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(lessonTitle);
  const [summary, setSummary] = useState(description);
  const [note, setNote] = useState(teacherNote);
  const [draft, setDraft] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [replyingCommentId, setReplyingCommentId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const profile = useProfileDetails();
  const currentUserId = profile.data?.userId;
  const updateContent = useUpdateLessonContentMutation(sessionId);
  const commentsQuery = useLessonComments(sessionId);
  const createComment = useCreateLessonCommentMutation(sessionId);
  const updateComment = useUpdateLessonCommentMutation(sessionId);
  const deleteComment = useDeleteLessonCommentMutation(sessionId);
  const threads = useMemo(() => {
    const comments = commentsQuery.data ?? [];
    const replies = new Map<string, LessonCommentDto[]>();
    for (const comment of comments) {
      if (!comment.parentCommentId) continue;
      const list = replies.get(comment.parentCommentId) ?? [];
      list.push(comment);
      replies.set(comment.parentCommentId, list);
    }
    for (const list of replies.values()) {
      list.sort((left, right) => dayjs(left.createdAt).valueOf() - dayjs(right.createdAt).valueOf());
    }
    return comments
      .filter((comment) => !comment.parentCommentId)
      .map((comment) => ({ comment, replies: replies.get(comment.commentId) ?? [] }));
  }, [commentsQuery.data]);

  function openEditor() {
    setTitle(lessonTitle);
    setSummary(description);
    setNote(teacherNote);
    setEditing(true);
  }

  async function saveContent() {
    try {
      await updateContent.mutateAsync({
        title: title.trim(),
        contentSummary: summary.trim() || null,
        teacherNote: note.trim() || null,
      });
      setEditing(false);
      message.success('Đã lưu nội dung buổi học.');
    } catch (error) {
      message.error(getScheduleApiErrorMessage(error, 'Không lưu được nội dung buổi học.'));
    }
  }

  async function sendComment() {
    const content = draft.trim();
    if (!content) return;
    try {
      await createComment.mutateAsync({ content });
      setDraft('');
    } catch (error) {
      message.error(getScheduleApiErrorMessage(error, 'Không gửi được bình luận.'));
    }
  }

  async function sendReply(parentCommentId: string) {
    const content = replyDraft.trim();
    if (!content) return;
    try {
      await createComment.mutateAsync({ content, parentCommentId });
      setReplyDraft('');
      setReplyingCommentId(null);
    } catch (error) {
      message.error(getScheduleApiErrorMessage(error, 'Không gửi được bình luận.'));
    }
  }

  async function saveCommentEdit(commentId: string) {
    const content = editDraft.trim();
    if (!content) return;
    try {
      await updateComment.mutateAsync({ commentId, content });
      setEditingCommentId(null);
      setEditDraft('');
    } catch (error) {
      message.error(getScheduleApiErrorMessage(error, 'Không sửa được bình luận.'));
    }
  }

  async function removeComment(commentId: string) {
    const confirmed = await confirmDialog({
      type: 'danger',
      title: 'Xóa bình luận',
      content: 'Bình luận này sẽ bị xóa khỏi buổi học.',
      confirmText: 'Xóa',
    });
    if (!confirmed) return;
    try {
      await deleteComment.mutateAsync(commentId);
    } catch (error) {
      message.error(getScheduleApiErrorMessage(error, 'Không xóa được bình luận.'));
    }
  }

  function renderComment(comment: LessonCommentDto, canReply: boolean) {
    const isMine = Boolean(currentUserId) && comment.authorUserId === currentUserId;
    const isEditing = editingCommentId === comment.commentId;
    return (
      <article className="sd-comment-item">
        <span className="sd-comment-avatar" aria-hidden="true">{initials(comment.authorName)}</span>
        <div className="sd-comment-body">
          <div className="sd-comment-head">
            <div className="sd-comment-meta">
              <strong>{comment.authorName || 'Thành viên'}</strong>
              <time dateTime={comment.createdAt}>{formatCommentTime(comment.createdAt)}</time>
              {comment.updatedAt && <span>đã sửa</span>}
            </div>
            {isMine && !isEditing && (
              <Dropdown
                menu={{
                  items: [
                    {
                      key: 'edit',
                      label: 'Sửa',
                      onClick: () => {
                        setEditingCommentId(comment.commentId);
                        setEditDraft(comment.content);
                      },
                    },
                    {
                      key: 'delete',
                      danger: true,
                      label: 'Xóa',
                      onClick: () => void removeComment(comment.commentId),
                    },
                  ],
                }}
                trigger={['click']}
                placement="bottomRight"
              >
                <button type="button" className="sd-comment-more" aria-label="Thao tác bình luận">
                  <MoreOutlined />
                </button>
              </Dropdown>
            )}
          </div>
          {isEditing ? (
            <form
              className="sd-comment-edit"
              onSubmit={(event) => {
                event.preventDefault();
                void saveCommentEdit(comment.commentId);
              }}
            >
              <textarea
                value={editDraft}
                maxLength={2000}
                rows={3}
                aria-label="Sửa bình luận"
                onChange={(event) => setEditDraft(event.target.value)}
              />
              <div className="sd-comment-actions">
                <button type="button" onClick={() => setEditingCommentId(null)}>Hủy</button>
                <button type="submit" disabled={updateComment.isPending || editDraft.trim().length === 0}>Lưu</button>
              </div>
            </form>
          ) : (
            <p>{comment.content}</p>
          )}
          {!isEditing && canReply && (
            <div className="sd-comment-actions">
              <button
                type="button"
                onClick={() => {
                  setReplyingCommentId(comment.commentId);
                  setReplyDraft('');
                }}
              >
                Trả lời
              </button>
            </div>
          )}
        </div>
      </article>
    );
  }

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
          {isTeacher && !editing && (
            <button type="button" className="sd-edit-desc-btn" aria-label="Sửa nội dung buổi học" onClick={openEditor}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </button>
          )}
        </div>
        <div className="sd-desc-box">
          {editing ? (
            <div className="sd-lesson-form">
              <label>
                Tên buổi học
                <input value={title} maxLength={255} onChange={(event) => setTitle(event.target.value)} />
              </label>
              <label>
                Mô tả buổi học
                <textarea value={summary} maxLength={4000} rows={4} onChange={(event) => setSummary(event.target.value)} />
              </label>
              <label>
                Ghi chú riêng của giáo viên
                <textarea value={note} maxLength={4000} rows={3} onChange={(event) => setNote(event.target.value)} />
              </label>
              <div className="sd-lesson-form-actions">
                <button type="button" onClick={() => setEditing(false)} disabled={updateContent.isPending}>Hủy</button>
                <button type="button" onClick={saveContent} disabled={updateContent.isPending}>Lưu</button>
              </div>
            </div>
          ) : (
            <>
              {viewModel.description ? <p>{viewModel.description}</p> : <p className="sd-empty-copy">Chưa có mô tả.</p>}
              {viewModel.showTeacherNote && viewModel.teacherNote && (
                <div className="sd-teacher-note">
                  <strong>Ghi chú giáo viên:</strong>
                  <p>{viewModel.teacherNote}</p>
                </div>
              )}
            </>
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
          <div className="sd-comment-list">
            {commentsQuery.isLoading && <p className="sd-empty-copy">Đang tải bình luận...</p>}
            {!commentsQuery.isLoading && threads.length === 0 && (
              <p className="sd-empty-copy">Chưa có bình luận.</p>
            )}
            {threads.map(({ comment, replies }) => (
              <div key={comment.commentId} className="sd-comment-thread">
                {renderComment(comment, true)}
                {replies.length > 0 && (
                  <div className="sd-comment-replies">
                    {replies.map((reply) => renderComment(reply, false))}
                  </div>
                )}
                {replyingCommentId === comment.commentId && (
                  <form
                    className="sd-comment-input sd-comment-reply-input"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void sendReply(comment.commentId);
                    }}
                  >
                    <input
                      type="text"
                      placeholder="Viết trả lời..."
                      aria-label="Viết trả lời"
                      value={replyDraft}
                      maxLength={2000}
                      onChange={(event) => setReplyDraft(event.target.value)}
                    />
                    <button type="button" onClick={() => setReplyingCommentId(null)}>Hủy</button>
                    <button type="submit" disabled={createComment.isPending || replyDraft.trim().length === 0}>Gửi</button>
                  </form>
                )}
              </div>
            ))}
          </div>
          <form
            className="sd-comment-input"
            onSubmit={(event) => {
              event.preventDefault();
              void sendComment();
            }}
          >
            <span className="sd-comment-avatar" aria-hidden="true">Bạn</span>
            <input
              type="text"
              placeholder="Viết bình luận..."
              aria-label="Viết bình luận"
              value={draft}
              maxLength={2000}
              onChange={(event) => setDraft(event.target.value)}
            />
            <button type="submit" disabled={createComment.isPending || draft.trim().length === 0}>Gửi</button>
          </form>
        </div>
      </section>
    </div>
  );
}
