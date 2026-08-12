import { BookOutlined } from '@ant-design/icons';
import { mockSubjects } from '../utils/classValidation';
import type { CreateClassInput } from '../types/create-class.types';

interface ClassPreviewCardProps {
  values: CreateClassInput;
}

export function ClassPreviewCard({ values }: ClassPreviewCardProps) {
  const subjectName = mockSubjects.find((subject) => subject.id === values.subjectId)?.name;
  const className = values.className.trim() || 'Tên lớp học';
  const description = values.description.trim() || 'Mô tả ngắn về mục tiêu và nội dung của lớp sẽ hiển thị tại đây.';

  return (
    <aside className="create-class-preview" aria-label="Xem trước thẻ lớp">
      <div className="create-class-preview__heading">
        <span>Xem trước</span>
        <span className="create-class-preview__status">Dữ liệu giả lập</span>
      </div>
      <div className="class-note-card">
        <div className="class-note-card__tab" aria-hidden="true" />
        <div className="class-note-card__icon" aria-hidden="true"><BookOutlined /></div>
        <span className="class-note-card__subject">{subjectName || 'Chưa chọn môn học'}</span>
        <h2>{className}</h2>
        <p>{description}</p>
        <div className="class-note-card__footer">
          <span>Giáo viên</span>
          <strong>Lớp mới</strong>
        </div>
      </div>
      <p className="create-class-preview__note">
        Thẻ này chỉ giúp kiểm tra giao diện. Nội dung chưa được gửi tới Backend.
      </p>
    </aside>
  );
}
