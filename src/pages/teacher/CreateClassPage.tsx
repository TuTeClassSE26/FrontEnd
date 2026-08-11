import { useEffect, useRef, useState } from 'react';
import { ArrowLeftOutlined, CheckCircleFilled, PlusOutlined } from '@ant-design/icons';
import { Alert, Button, Modal } from 'antd';
import { useNavigate } from 'react-router-dom';
import { ClassPreviewCard } from '../../features/classes/components/ClassPreviewCard';
import { CreateClassForm } from '../../features/classes/components/CreateClassForm';
import { useCreateClass } from '../../features/classes/hooks/useCreateClass';
import { isMockClassMode } from '../../features/classes/services/classesApi';
import {
  clearCreateClassDraft,
  clearLastCreatedClass,
  readCreateClassDraft,
  readLastCreatedClass,
  saveCreateClassDraft,
  saveLastCreatedClass,
} from '../../features/classes/storage';
import { CreateClassError, type CreateClassInput, type MockCreateClassScenario } from '../../features/classes/types';
import {
  hasCreateClassValidationErrors,
  normalizeCreateClassInput,
  validateCreateClassInput,
  type CreateClassValidationErrors,
} from '../../features/classes/validation';
import './CreateClassPage.css';

const emptyInput: CreateClassInput = { className: '', subjectId: '', description: '' };

function hasFormData(values: CreateClassInput) {
  return Boolean(values.className.trim() || values.subjectId || values.description.trim());
}

export function CreateClassPage() {
  const navigate = useNavigate();
  const [modal, modalContextHolder] = Modal.useModal();
  const mutation = useCreateClass();
  const submittingRef = useRef(false);
  const [values, setValues] = useState<CreateClassInput>(() => readCreateClassDraft() ?? emptyInput);
  const [createdClass, setCreatedClass] = useState(() => readLastCreatedClass());
  const [errors, setErrors] = useState<CreateClassValidationErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [scenario, setScenario] = useState<MockCreateClassScenario>('success');
  const mockMode = isMockClassMode();
  const showMockTools = import.meta.env.DEV && mockMode;

  useEffect(() => {
    if (createdClass) return undefined;
    const timeoutId = window.setTimeout(() => {
      if (hasFormData(values)) saveCreateClassDraft(values);
      else clearCreateClassDraft();
    }, 300);
    return () => window.clearTimeout(timeoutId);
  }, [createdClass, values]);

  const handleFieldChange = <K extends keyof CreateClassInput>(field: K, value: CreateClassInput[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setGeneralError(null);
  };

  const handleSubmit = async () => {
    if (!mockMode || mutation.isPending || submittingRef.current) return;

    const normalized = normalizeCreateClassInput(values);
    const validationErrors = validateCreateClassInput(normalized);
    setValues(normalized);
    setErrors(validationErrors);
    setGeneralError(null);
    if (hasCreateClassValidationErrors(validationErrors)) return;

    submittingRef.current = true;
    try {
      const result = await mutation.mutateAsync({ input: normalized, scenario });
      clearCreateClassDraft();
      saveLastCreatedClass(result);
      setCreatedClass(result);
    } catch (error) {
      if (error instanceof CreateClassError && error.code === 'DUPLICATE_CLASS_NAME') {
        setErrors((current) => ({ ...current, className: 'Tên lớp này đã tồn tại. Vui lòng chọn tên khác.' }));
      } else {
        setGeneralError(error instanceof Error ? error.message : 'Đã có lỗi xảy ra. Vui lòng thử lại.');
      }
    } finally {
      submittingRef.current = false;
    }
  };

  const leaveCreateFlow = () => {
    clearCreateClassDraft();
    clearLastCreatedClass();
    navigate('/teacher/profile');
  };

  const handleCancel = () => {
    if (!hasFormData(values)) {
      leaveCreateFlow();
      return;
    }
    modal.confirm({
      title: 'Hủy tạo lớp?',
      content: 'Thông tin đang nhập và bản nháp của bạn sẽ bị xóa.',
      okText: 'Hủy tạo lớp',
      cancelText: 'Tiếp tục chỉnh sửa',
      okButtonProps: { danger: true },
      onOk: leaveCreateFlow,
    });
  };

  const handleCreateAnother = () => {
    clearLastCreatedClass();
    clearCreateClassDraft();
    mutation.reset();
    setCreatedClass(null);
    setValues(emptyInput);
    setErrors({});
    setGeneralError(null);
    setScenario('success');
  };

  if (createdClass) {
    return (
      <main className="create-class-page">
        {modalContextHolder}
        <section className="create-class-success" aria-labelledby="create-class-success-title">
          <CheckCircleFilled className="create-class-success__icon" aria-hidden="true" />
          <span className="create-class-success__eyebrow">Dữ liệu giả lập</span>
          <h1 id="create-class-success-title">Tạo lớp thành công!</h1>
          <p>Lớp vừa tạo chỉ được lưu trong phiên trình duyệt và chưa gửi tới Backend.</p>
          <div className="create-class-success__class">
            <span>{createdClass.subjectName}</span>
            <strong>{createdClass.className}</strong>
            {createdClass.description && <p>{createdClass.description}</p>}
            <small>Tạo lúc {new Date(createdClass.createdAt).toLocaleString('vi-VN')}</small>
          </div>
          <div className="create-class-success__actions">
            <Button size="large" onClick={leaveCreateFlow}>Về tổng quan</Button>
            <Button type="primary" size="large" icon={<PlusOutlined />} onClick={handleCreateAnother}>
              Tạo lớp khác
            </Button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="create-class-page">
      {modalContextHolder}
      <div className="create-class-page__container">
        <button type="button" className="create-class-page__back" onClick={() => navigate(-1)}>
          <ArrowLeftOutlined /> Quay lại
        </button>
        <header className="create-class-page__header">
          <span>Tổ chức lớp học của bạn</span>
          <h1>Tạo lớp học mới</h1>
          <p>Thêm thông tin cơ bản để xem trước lớp học trước khi Backend có contract chính thức.</p>
        </header>

        {mockMode ? (
          <Alert
            className="create-class-page__banner"
            type="warning"
            showIcon
            title="Dữ liệu giả lập – chưa gửi Backend"
            description="Các môn học, trạng thái lỗi và kết quả tạo lớp trên trang này chỉ phục vụ kiểm thử Frontend."
          />
        ) : (
          <Alert
            className="create-class-page__banner"
            type="info"
            showIcon
            title="Backend chưa có contract Create Class"
            description="Nút tạo lớp được khóa để tránh gửi một request chưa được Backend thống nhất."
          />
        )}

        <div className="create-class-page__grid">
          <CreateClassForm
            values={values}
            errors={errors}
            generalError={generalError}
            isSubmitting={mutation.isPending}
            isApiMode={!mockMode}
            showMockTools={showMockTools}
            scenario={scenario}
            onScenarioChange={setScenario}
            onFieldChange={handleFieldChange}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
          />
          <ClassPreviewCard values={values} />
        </div>
      </div>
    </main>
  );
}
