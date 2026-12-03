import { useState, type KeyboardEvent } from 'react';
import { Avatar, Button, Input, Popconfirm, Spin, Tag, message } from 'antd';
import dayjs from 'dayjs';
import { resolveAvatarUrl } from '@/shared/utils/avatar';
import { useSessionCommentMutations, useSessionComments } from '../../hooks/useSessionComments';
import { SESSION_LESSON_LIMITS, type SessionCommentDto } from '../../types/sessionComment.types';
import { getScheduleApiErrorMessage } from '../../utils/scheduleError.utils';

interface SessionCommentsProps {
  sessionId: string;
}

function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  return (words.length === 1 ? words[0].slice(0, 2) : `${words[0][0]}${words[words.length - 1][0]}`).toUpperCase();
}

/** Discussion thread of a session: root comments with one level of replies. */
export function SessionComments({ sessionId }: SessionCommentsProps) {
  const query = useSessionComments(sessionId);
  const { create, update, remove } = useSessionCommentMutations(sessionId);
  const [replyTo, setReplyTo] = useState<{ rootId: string; target: SessionCommentDto } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  async function submitComment(content: string, parentCommentId?: string) {
    try {
      await create.mutateAsync({ content, parentCommentId: parentCommentId ?? null });
      setReplyTo(null);
      return true;
    } catch (error) {
      message.error(getScheduleApiErrorMessage(error, 'Không thể gửi bình luận. Vui lòng thử lại.'));
      return false;
    }
  }

  async function saveEdit(commentId: string, content: string) {
    try {
      await update.mutateAsync({ commentId, content });
      setEditingId(null);
      return true;
    } catch (error) {
      message.error(getScheduleApiErrorMessage(error, 'Không thể sửa bình luận. Vui lòng thử lại.'));
      return false;
    }
  }

  async function deleteComment(commentId: string) {
    try {
      await remove.mutateAsync(commentId);
      message.success('Đã xóa bình luận.');
    } catch (error) {
      message.error(getScheduleApiErrorMessage(error, 'Không thể xóa bình luận. Vui lòng thử lại.'));
    }
  }

  if (query.isLoading) {
    return (
      <div className="sd-comments-state">
        <Spin size="small" /> Đang tải bình luận...
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="sd-comments-state">
        Không thể tải bình luận.
        <Button size="small" onClick={() => void query.refetch()}>Thử lại</Button>
      </div>
    );
  }

  const { comments, canComment, cannotCommentReason } = query.data;

  function renderComment(comment: SessionCommentDto, rootId: string, isReply: boolean) {
    const isEditing = editingId === comment.commentId;
    return (
      <div key={comment.commentId} className={`sd-comment${isReply ? ' sd-comment--reply' : ''}`}>
        <Avatar size={isReply ? 32 : 38} src={resolveAvatarUrl(comment.author.avatarUrl) ?? undefined}>
          {initials(comment.author.fullName)}
        </Avatar>
        <div className="sd-comment__body">
          <div className="sd-comment__head">
            <strong>{comment.author.fullName || 'Thành viên'}</strong>
            {comment.author.role === 'Teacher' && <Tag color="orange">Giáo viên</Tag>}
            <time dateTime={comment.createdAt}>{dayjs(comment.createdAt).format('HH:mm DD/MM/YYYY')}</time>
            {comment.isEdited && <span className="sd-comment__edited">(đã sửa)</span>}
          </div>
          {isEditing ? (
            <CommentComposer
              initialValue={comment.content}
              submitLabel="Lưu"
              busy={update.isPending}
              autoFocus
              onSubmit={(content) => saveEdit(comment.commentId, content)}
              onCancel={() => setEditingId(null)}
            />
          ) : (
            <p className="sd-comment__content">{comment.content}</p>
          )}
          {!isEditing && (
            <div className="sd-comment__actions">
              {canComment && (
                <button type="button" onClick={() => setReplyTo({ rootId, target: comment })}>Trả lời</button>
              )}
              {comment.canEdit && (
                <button type="button" onClick={() => setEditingId(comment.commentId)}>Sửa</button>
              )}
              {comment.canDelete && (
                <Popconfirm
                  title={!isReply && comment.replies.length > 0
                    ? 'Xóa bình luận này và các trả lời?'
                    : 'Xóa bình luận này?'}
                  okText="Xóa"
                  cancelText="Hủy"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => deleteComment(comment.commentId)}
                >
                  <button type="button" className="is-danger">Xóa</button>
                </Popconfirm>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="sd-comment-list">
        {comments.length === 0 ? (
          <p className="sd-comments-empty">Chưa có bình luận nào.</p>
        ) : (
          comments.map((comment) => (
            <div key={comment.commentId} className="sd-comment-thread">
              {renderComment(comment, comment.commentId, false)}
              {comment.replies.length > 0 && (
                <div className="sd-comment-replies">
                  {comment.replies.map((reply) => renderComment(reply, comment.commentId, true))}
                </div>
              )}
              {replyTo?.rootId === comment.commentId && (
                <div className="sd-comment-replies">
                  <p className="sd-comment-replying">
                    Đang trả lời <strong>{replyTo.target.author.fullName}</strong>
                  </p>
                  <CommentComposer
                    placeholder="Viết trả lời..."
                    submitLabel="Trả lời"
                    busy={create.isPending}
                    autoFocus
                    onSubmit={(content) => submitComment(content, replyTo.target.commentId)}
                    onCancel={() => setReplyTo(null)}
                  />
                </div>
              )}
            </div>
          ))
        )}
      </div>
      <div className="sd-comment-input">
        {canComment ? (
          <CommentComposer
            placeholder="Viết bình luận..."
            submitLabel="Gửi"
            busy={create.isPending && !replyTo}
            onSubmit={(content) => submitComment(content)}
          />
        ) : (
          <p className="sd-comment-disabled">{cannotCommentReason || 'Bạn không thể bình luận trong buổi học này.'}</p>
        )}
      </div>
    </>
  );
}

interface CommentComposerProps {
  initialValue?: string;
  placeholder?: string;
  submitLabel: string;
  busy: boolean;
  autoFocus?: boolean;
  onSubmit: (content: string) => Promise<boolean>;
  onCancel?: () => void;
}

function CommentComposer({
  initialValue = '',
  placeholder,
  submitLabel,
  busy,
  autoFocus,
  onSubmit,
  onCancel,
}: CommentComposerProps) {
  const [value, setValue] = useState(initialValue);
  const trimmed = value.trim();

  async function send() {
    if (!trimmed || busy) return;
    if (await onSubmit(trimmed)) setValue('');
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
    if (event.key === 'Escape') onCancel?.();
  }

  return (
    <div className="sd-comment-composer">
      <Input.TextArea
        value={value}
        placeholder={placeholder}
        aria-label={placeholder ?? 'Nội dung bình luận'}
        maxLength={SESSION_LESSON_LIMITS.comment}
        autoSize={{ minRows: 1, maxRows: 6 }}
        autoFocus={autoFocus}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      <div className="sd-comment-composer__actions">
        {onCancel && <Button size="small" onClick={onCancel}>Hủy</Button>}
        <Button size="small" type="primary" loading={busy} disabled={!trimmed} onClick={() => void send()}>
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}
