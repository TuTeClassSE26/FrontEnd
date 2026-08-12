import { useEffect, useRef, useState } from 'react';
import { Modal } from 'antd';
import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '../../../shared/constants/routes';
import { createLogger, createOperationId } from '../../../services/logger';
import { isMockClassMode } from '../services/classesApi';
import { clearCreateClassDraft, clearLastCreatedClass, readCreateClassDraft, readLastCreatedClass, saveCreateClassDraft, saveLastCreatedClass } from '../utils/classStorage';
import type { CreateClassFlowController, CreateClassInput, CreateClassValidationErrors, MockCreateClassScenario } from '../types/create-class.types';
import { CreateClassError } from '../types/errors';
import { hasCreateClassValidationErrors, normalizeCreateClassInput, validateCreateClassInput } from '../utils/classValidation';
import { useCreateClass } from './useCreateClass';

const emptyInput: CreateClassInput = { className: '', subjectId: '', description: '' };
const logger = createLogger('classes.create');

function hasFormData(values: CreateClassInput) {
  return Boolean(values.className.trim() || values.subjectId || values.description.trim());
}

export function useCreateClassFlow(): CreateClassFlowController {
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
    const timeoutId = window.setTimeout(() => hasFormData(values) ? saveCreateClassDraft(values) : clearCreateClassDraft(), 300);
    return () => window.clearTimeout(timeoutId);
  }, [createdClass, values]);

  const handleFieldChange = <K extends keyof CreateClassInput>(field: K, value: CreateClassInput[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setGeneralError(null);
  };

  const handleSubmit = async () => {
    if (!mockMode || mutation.isPending || submittingRef.current) return;
    const operationId = createOperationId('class-create');
    const normalized = normalizeCreateClassInput(values);
    const validationErrors = validateCreateClassInput(normalized);
    setValues(normalized);
    setErrors(validationErrors);
    setGeneralError(null);
    if (hasCreateClassValidationErrors(validationErrors)) {
      logger.warn('validation.failed', { fields: Object.keys(validationErrors) }, operationId);
      return;
    }
    submittingRef.current = true;
    logger.info('submit', { mode: 'mock', scenario }, operationId);
    try {
      const result = await mutation.mutateAsync({ input: normalized, scenario });
      clearCreateClassDraft();
      saveLastCreatedClass(result);
      setCreatedClass(result);
      logger.info('success', undefined, operationId);
    } catch (error) {
      if (error instanceof CreateClassError && error.code === 'DUPLICATE_CLASS_NAME') {
        setErrors((current) => ({ ...current, className: 'Tên lớp này đã tồn tại. Vui lòng chọn tên khác.' }));
      } else {
        setGeneralError(error instanceof Error ? error.message : 'Đã có lỗi xảy ra. Vui lòng thử lại.');
      }
      logger.error('failed', { error }, operationId);
    } finally { submittingRef.current = false; }
  };

  const leaveCreateFlow = () => {
    clearCreateClassDraft();
    clearLastCreatedClass();
    logger.info('navigate', { target: APP_ROUTES.teacherProfile });
    navigate(APP_ROUTES.teacherProfile);
  };

  const handleCancel = () => {
    if (!hasFormData(values)) return leaveCreateFlow();
    modal.confirm({
      title: 'Hủy tạo lớp?', content: 'Thông tin đang nhập và bản nháp của bạn sẽ bị xóa.',
      okText: 'Hủy tạo lớp', cancelText: 'Tiếp tục chỉnh sửa', okButtonProps: { danger: true }, onOk: leaveCreateFlow,
    });
  };

  const handleCreateAnother = () => {
    clearLastCreatedClass(); clearCreateClassDraft(); mutation.reset(); setCreatedClass(null);
    setValues(emptyInput); setErrors({}); setGeneralError(null); setScenario('success');
  };

  return {
    values, createdClass, errors, generalError, scenario, mockMode, showMockTools,
    isSubmitting: mutation.isPending, modalContextHolder, setScenario, handleFieldChange,
    handleSubmit, handleCancel, handleCreateAnother, leaveCreateFlow, goBack: () => navigate(-1),
  };
}
