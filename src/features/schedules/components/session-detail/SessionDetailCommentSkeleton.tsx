import { SessionDetailUnavailable } from './SessionDetailUnavailable';

export function SessionDetailCommentSkeleton() {
  return (
    <>
      <SessionDetailUnavailable compact />
      <div className="sd-comment-input">
        <span className="sd-comment-avatar" aria-hidden="true">
          ?
        </span>
        <input type="text" placeholder="Viết bình luận..." disabled aria-label="Viết bình luận" />
      </div>
    </>
  );
}
