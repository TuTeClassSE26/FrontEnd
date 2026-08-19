import { useState } from 'react';
import { DatePicker, Form, Input, InputNumber, Modal, Radio, Select, Switch, TimePicker, message } from 'antd';
import dayjs from 'dayjs';
import { useCreateScheduleMutation } from '../hooks/useTeacherSchedules';
import type { CreateScheduleInputDto, MyScheduleClassDto } from '../types/schedule.types';

interface CreateScheduleModalProps {
  open: boolean;
  onClose: () => void;
  classes: MyScheduleClassDto[];
  defaultClassId?: string;
}

const dayOfWeekOptions = [
  { label: 'Thứ 2', value: 1 },
  { label: 'Thứ 3', value: 2 },
  { label: 'Thứ 4', value: 3 },
  { label: 'Thứ 5', value: 4 },
  { label: 'Thứ 6', value: 5 },
  { label: 'Thứ 7', value: 6 },
  { label: 'Chủ Nhật', value: 0 },
];

export function CreateScheduleModal({
  open,
  onClose,
  classes,
  defaultClassId,
}: CreateScheduleModalProps) {
  const [form] = Form.useForm();
  const [isRecurring, setIsRecurring] = useState(false);
  const [repeatType, setRepeatType] = useState<'Occurrences' | 'UntilDate'>('Occurrences');
  const createMutation = useCreateScheduleMutation();

  const handleFinish = async (values: any) => {
    try {
      const selectedDays: number[] = values.daysOfWeek || [dayjs(values.startDate).day()];
      const startTimeStr = dayjs(values.timeRange[0]).format('HH:mm');
      const endTimeStr = dayjs(values.timeRange[1]).format('HH:mm');

      const dailySchedules = selectedDays.map((day) => ({
        dayOfWeek: day,
        timeSlots: [
          {
            startTime: startTimeStr,
            endTime: endTimeStr,
          },
        ],
      }));

      const payload: CreateScheduleInputDto = {
        classId: values.classId,
        isRecurring,
        startDate: dayjs(values.startDate).startOf('day').toISOString(),
        location: values.location || null,
        meetingLink: values.meetingLink || null,
        dailySchedules,
      };

      if (isRecurring) {
        payload.repeatType = repeatType;
        if (repeatType === 'Occurrences') {
          payload.occurrences = values.occurrences || 10;
        } else if (values.endDate) {
          payload.endDate = dayjs(values.endDate).endOf('day').toISOString();
        }
      }

      await createMutation.mutateAsync(payload);
      message.success('Tạo lịch học thành công!');
      form.resetFields();
      onClose();
    } catch (err: any) {
      const errorMsg = err?.response?.data?.message || 'Không thể tạo lịch học. Vui lòng kiểm tra lại.';
      message.error(errorMsg);
    }
  };

  return (
    <Modal
      title="Tạo lịch học mới"
      open={open}
      onCancel={onClose}
      onOk={() => form.submit()}
      confirmLoading={createMutation.isPending}
      okText="Tạo lịch"
      cancelText="Hủy"
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        initialValues={{
          classId: defaultClassId || classes[0]?.classId,
          startDate: dayjs(),
          timeRange: [dayjs('08:00', 'HH:mm'), dayjs('09:30', 'HH:mm')],
          occurrences: 10,
        }}
      >
        <Form.Item
          name="classId"
          label="Chọn lớp học"
          rules={[{ required: true, message: 'Vui lòng chọn lớp học' }]}
        >
          <Select placeholder="Chọn lớp">
            {classes.map((cls) => (
              <Select.Option key={cls.classId} value={cls.classId}>
                {cls.className}
              </Select.Option>
            ))}
          </Select>
        </Form.Item>

        <Form.Item
          name="startDate"
          label="Ngày bắt đầu"
          rules={[{ required: true, message: 'Vui lòng chọn ngày bắt đầu' }]}
        >
          <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
        </Form.Item>

        <Form.Item
          name="timeRange"
          label="Khung giờ học (Giờ bắt đầu - Kết thúc)"
          rules={[{ required: true, message: 'Vui lòng chọn khung giờ học' }]}
        >
          <TimePicker.RangePicker format="HH:mm" style={{ width: '100%' }} minuteStep={15} />
        </Form.Item>

        <Form.Item label="Lịch lặp lại định kỳ">
          <Switch checked={isRecurring} onChange={setIsRecurring} />
        </Form.Item>

        {isRecurring && (
          <>
            <Form.Item
              name="daysOfWeek"
              label="Các ngày học trong tuần"
              rules={[{ required: true, message: 'Vui lòng chọn ít nhất 1 ngày trong tuần' }]}
            >
              <Select mode="multiple" placeholder="Chọn các thứ trong tuần" options={dayOfWeekOptions} />
            </Form.Item>

            <Form.Item label="Kiểu lặp lại">
              <Radio.Group
                value={repeatType}
                onChange={(e) => setRepeatType(e.target.value)}
              >
                <Radio value="Occurrences">Theo số buổi học</Radio>
                <Radio value="UntilDate">Đến ngày cụ thể</Radio>
              </Radio.Group>
            </Form.Item>

            {repeatType === 'Occurrences' ? (
              <Form.Item
                name="occurrences"
                label="Tổng số buổi học"
                rules={[{ required: true, message: 'Vui lòng nhập số buổi học (1 - 50)' }]}
              >
                <InputNumber min={1} max={50} style={{ width: '100%' }} />
              </Form.Item>
            ) : (
              <Form.Item
                name="endDate"
                label="Ngày kết thúc"
                rules={[{ required: true, message: 'Vui lòng chọn ngày kết thúc' }]}
              >
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
            )}
          </>
        )}

        <Form.Item name="location" label="Địa điểm học / Phòng học">
          <Input placeholder="Ví dụ: Phòng A101 hoặc Online" />
        </Form.Item>

        <Form.Item name="meetingLink" label="Link Google Meet / Zoom (nếu học Online)">
          <Input placeholder="https://meet.google.com/..." />
        </Form.Item>
      </Form>
    </Modal>
  );
}
