import { useEffect } from 'react';
import { Form, Input, Modal, message } from 'antd';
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
      className="sd-lesson-edit-modal"
    >
      <Form form={form} layout="vertical" initialValues={initialValues} requiredMark={false}>
        <Form.Item
          name="title"
          label="Tên buổi học"
          rules={[{ max: SESSION_LESSON_LIMITS.title, message: `Tối đa ${SESSION_LESSON_LIMITS.title} ký tự.` }]}
        >
          <Input
            placeholder="Ví dụ: Phương trình bậc hai"
            maxLength={SESSION_LESSON_LIMITS.title}
            showCount
          />
        </Form.Item>
        <Form.Item
          name="contentSummary"
          label="Nội dung buổi học"
          extra="Học sinh của lớp sẽ thấy nội dung này."
        >
          <Input.TextArea
            placeholder="Nội dung, mục tiêu hoặc chuẩn bị cho buổi học"
            maxLength={SESSION_LESSON_LIMITS.contentSummary}
            showCount
            autoSize={{ minRows: 4, maxRows: 10 }}
          />
        </Form.Item>
        <Form.Item
          name="teacherNote"
          label="Ghi chú giáo viên"
          extra="Chỉ giáo viên thấy, học sinh không thấy."
        >
          <Input.TextArea
            placeholder="Ghi chú riêng cho buổi học"
            maxLength={SESSION_LESSON_LIMITS.teacherNote}
            showCount
            autoSize={{ minRows: 2, maxRows: 6 }}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
