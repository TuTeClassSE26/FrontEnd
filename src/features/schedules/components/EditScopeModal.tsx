import { InfoCircleOutlined } from '@ant-design/icons';
import { Alert, Modal, Radio, Tooltip } from 'antd';
import { useEffect, useState } from 'react';

type EditScopeValue = 'single' | 'recurring';

interface EditScopeModalProps {
  open: boolean;
  patternId?: string | null;
  onClose: () => void;
  onSelectSingle: () => void;
}

export function EditScopeModal({
  open,
  patternId,
  onClose,
  onSelectSingle,
}: EditScopeModalProps) {
  const [value, setValue] = useState<EditScopeValue>('single');
  const hasRecurringPattern = Boolean(patternId);

  useEffect(() => {
    if (open) {
      setValue('single');
    }
  }, [open]);

  function handleOk() {
    if (value === 'single') {
      onSelectSingle();
    }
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
    >
      {hasRecurringPattern ? (
        <>
          <Alert
            type="info"
            showIcon
            className="edit-scope-modal__alert"
            message="Buổi học này thuộc lịch lặp. Hiện tại FE mới hỗ trợ sửa một buổi."
          />
          <Radio.Group
            value={value}
            onChange={(event) => setValue(event.target.value as EditScopeValue)}
            className="edit-scope-modal__group"
          >
            <Tooltip title="Chức năng sửa lịch lặp sẽ được bổ sung sau">
              <Radio value="recurring" disabled>
                Sửa lịch lặp
              </Radio>
            </Tooltip>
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
