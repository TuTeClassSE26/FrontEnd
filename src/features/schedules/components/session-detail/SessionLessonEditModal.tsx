import { useEffect } from 'react';
import { Form, Input, Modal, message } from 'antd';
import { AssignmentRichTextEditor } from '@/shared/components/question-content/rich-editor/AssignmentRichTextEditor';
import { useUpdateSessionLessonMutation } from '../../hooks/useSessionLesson';
import { SESSION_LESSON_LIMITS } from '../../types/sessionComment.types';
import { getScheduleApiErrorMessage } from '../../utils/scheduleError.utils';

export interface SessionLessonFormValues {
  title: string;
  contentSummary: string;
  teacherNote: string;
}

interface SessionLessonEditModalProps {
  open: boolean;
  sessionId: string;
  initialValues: SessionLessonFormValues;
  onClose: () => void;
}

interface LessonRichFieldProps {
  /** Injected by Form.Item. */
  value?: string;
  onChange?: (value: string) => void;
  label: string;
  hint: string;
  limit: number;
  className?: string;
}

/** Formatted text with formulas, stored as markdown (`$…$`) that AssignmentRichContent renders. */
function LessonRichField({ value = '', onChange, label, hint, limit, className }: LessonRichFieldProps) {
  return (
    <div className={`sd-lesson-rich${className ? ` ${className}` : ''}`}>
      <AssignmentRichTextEditor
        label={label}
        value={value}
        onChange={(next) => onChange?.(next)}
        enableAttachments={false}
        convertPastedMath
        formatting
      />
      <div className="sd-lesson-rich__foot">
        <span>{hint}</span>
        <span className={value.length > limit ? 'is-over' : undefined}>
          {value.length} / {limit}
        </span>
      </div>
    </div>
  );
}

export function SessionLessonEditModal({
  open,
  sessionId,
  initialValues,
  onClose,
}: SessionLessonEditModalProps) {
  const [form] = Form.useForm<SessionLessonFormValues>();
  const mutation = useUpdateSessionLessonMutation(sessionId);

  useEffect(() => {
    if (open) form.setFieldsValue(initialValues);
  }, [form, initialValues, open]);

  async function handleSave() {
    const values = await form.validateFields();
    try {
      await mutation.mutateAsync({
        title: values.title?.trim() ?? '',
        contentSummary: values.contentSummary?.trim() || null,
        teacherNote: values.teacherNote?.trim() || null,
      });
      message.success('Đã lưu thông tin buổi học.');
      onClose();
    } catch (error) {
      message.error(getScheduleApiErrorMessage(error, 'Không thể lưu thông tin buổi học. Vui lòng thử lại.'));
    }
  }

  return (
    <Modal
      open={open}
      title="Sửa thông tin buổi học"
      okText="Lưu"
      cancelText="Hủy"
      onOk={() => void handleSave()}
      onCancel={onClose}
      confirmLoading={mutation.isPending}
      destroyOnClose
      width={880}
      centered
      className="sd-lesson-edit-modal"
    >
      <Form form={form} layout="vertical" initialValues={initialValues} requiredMark={false}>
        <Form.Item
          name="title"
          label="Tên buổi học"
          rules={[{ max: SESSION_LESSON_LIMITS.title, message: `Tối đa ${SESSION_LESSON_LIMITS.title} ký tự.` }]}
        >
          <Input
            size="large"
            placeholder="Ví dụ: Phương trình bậc hai"
            maxLength={SESSION_LESSON_LIMITS.title}
            showCount
          />
        </Form.Item>
        <Form.Item
          name="contentSummary"
          label="Nội dung buổi học"
          rules={[{ max: SESSION_LESSON_LIMITS.contentSummary, message: `Tối đa ${SESSION_LESSON_LIMITS.contentSummary} ký tự.` }]}
        >
          <LessonRichField
            label="Nội dung buổi học"
            hint="Học sinh của lớp sẽ thấy nội dung này. Bôi đen chữ rồi chọn định dạng; bấm biểu tượng bàn phím để chèn công thức."
            limit={SESSION_LESSON_LIMITS.contentSummary}
            className="sd-lesson-rich--content"
          />
        </Form.Item>
        <Form.Item
          name="teacherNote"
          label="Ghi chú giáo viên"
          rules={[{ max: SESSION_LESSON_LIMITS.teacherNote, message: `Tối đa ${SESSION_LESSON_LIMITS.teacherNote} ký tự.` }]}
        >
          <LessonRichField
            label="Ghi chú giáo viên"
            hint="Chỉ giáo viên thấy, học sinh không thấy."
            limit={SESSION_LESSON_LIMITS.teacherNote}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
