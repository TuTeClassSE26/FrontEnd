import { BookOutlined } from '@ant-design/icons';
import type { CreateClassFormValues, CreateClassOptions } from '../types/create-class.types';

interface ClassPreviewCardProps {
  values: CreateClassFormValues;
  options: CreateClassOptions | null;
  imagePreviewUrl: string | null;
}

export function ClassPreviewCard({ values, options, imagePreviewUrl }: ClassPreviewCardProps) {
  const subjectName = options?.subjects.find((subject) => subject.subjectId === values.subjectId)?.subjectName;
  const gradeName = options?.gradeLevels.find((grade) => grade.value === values.gradeLevel)?.displayLabel;
  const className = values.className.trim() || 'Tên lớp học';
  const description = values.description.trim() || 'Mô tả ngắn về mục tiêu và nội dung của lớp sẽ hiển thị tại đây.';

  return (
    <aside className="create-class-preview" aria-label="Xem trước thẻ lớp">
      <div className="create-class-preview__heading">
        <span>Xem trước</span>
        <span className="create-class-preview__status">Lớp mới</span>
      </div>
      <div className="class-note-card">
        <div className="class-note-card__tab" aria-hidden="true" />
        {imagePreviewUrl ? (
          <img className="class-note-card__image" src={imagePreviewUrl} alt="Ảnh lớp" />
        ) : (
          <div className="class-note-card__icon" aria-hidden="true"><BookOutlined /></div>
        )}
        <span className="class-note-card__subject">{subjectName || 'Chưa chọn môn học'}</span>
        <h2>{className}</h2>
        {gradeName && <span className="class-note-card__grade">{gradeName}</span>}
        <p>{description}</p>
        <div className="class-note-card__footer">
          <span>Giáo viên</span>
          <strong>Lớp mới</strong>
        </div>
      </div>
      <p className="create-class-preview__note">Thông tin xem trước sẽ cập nhật theo dữ liệu bạn nhập.</p>
    </aside>
  );
}
