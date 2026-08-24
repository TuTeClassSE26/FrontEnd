import { InfoCircleOutlined } from '@ant-design/icons';
import { Alert, Modal, Radio } from 'antd';
import { useEffect, useState } from 'react';

type EditScopeValue = 'single' | 'recurring';

interface EditScopeModalProps {
  open: boolean;
  patternId?: string | null;
  onClose: () => void;
  onSelectSingle: () => void;
  onSelectRecurring: () => void;
}

export function EditScopeModal({
  open,
  patternId,
  onClose,
  onSelectSingle,
  onSelectRecurring,
}: EditScopeModalProps) {
  const [value, setValue] = useState<EditScopeValue>('single');
  const hasRecurringPattern = Boolean(patternId);

  useEffect(() => {
    if (open) {
      setValue(hasRecurringPattern ? 'recurring' : 'single');
    }
  }, [hasRecurringPattern, open]);

  function handleOk() {
    if (value === 'recurring') {
      onSelectRecurring();
      return;
    }
    onSelectSingle();
  }

  return (
    <Modal
      open={open}
      title="Chọn phạm vi chỉnh sửa"
      onCancel={onClose}
      onOk={handleOk}
      okText="Tiếp tục"
      cancelText="Đóng"
      destroyOnClose
      centered
      className="confirm-dialog-modal"
    >
      {hasRecurringPattern ? (
        <>
          <Alert
            type="info"
            showIcon
            className="edit-scope-modal__alert"
            message="Buổi này thuộc lịch lặp. Bạn chỉ sửa buổi đang chọn trên lịch; các buổi khác không đổi."
          />
          <Radio.Group
            value={value}
            onChange={(event) => setValue(event.target.value as EditScopeValue)}
            className="edit-scope-modal__group"
          >
            <Radio value="recurring">Sửa lịch lặp</Radio>
            <Radio value="single">Sửa một buổi</Radio>
          </Radio.Group>
        </>
      ) : (
        <div className="edit-scope-modal__single">
          <InfoCircleOutlined />
          <span>Buổi học này không thuộc lịch lặp. Bạn sẽ chỉnh sửa trực tiếp buổi hiện tại.</span>
        </div>
      )}
    </Modal>
  );
}
