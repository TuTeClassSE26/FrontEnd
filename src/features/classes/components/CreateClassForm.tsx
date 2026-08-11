import { Alert, Button, Input, Select } from 'antd';
import { ExperimentOutlined } from '@ant-design/icons';
import type { CreateClassInput, MockCreateClassScenario } from '../types';
import type { CreateClassValidationErrors } from '../utils/classValidation';
import { mockSubjects } from '../utils/classValidation';

const { TextArea } = Input;

interface CreateClassFormProps {
  values: CreateClassInput;
  errors: CreateClassValidationErrors;
  generalError: string | null;
  isSubmitting: boolean;
  isApiMode: boolean;
  showMockTools: boolean;
  scenario: MockCreateClassScenario;
  onScenarioChange: (scenario: MockCreateClassScenario) => void;
  onFieldChange: <K extends keyof CreateClassInput>(field: K, value: CreateClassInput[K]) => void;
  onSubmit: () => void;
  onCancel: () => void;
}

export function CreateClassForm({
  values,
  errors,
  generalError,
  isSubmitting,
  isApiMode,
  showMockTools,
  scenario,
  onScenarioChange,
  onFieldChange,
  onSubmit,
  onCancel,
}: CreateClassFormProps) {
  return (
    <section className="create-class-form-card" aria-labelledby="create-class-form-title">
      <div className="create-class-form-card__intro">
        <span className="create-class-form-card__step">Thông tin cơ bản</span>
        <h2 id="create-class-form-title">Thông tin lớp học</h2>
        <p>Lịch học và lời mời học sinh sẽ được thiết lập ở bước sau.</p>
      </div>

      {generalError && (
        <Alert
          className="create-class-form-card__alert"
          type="error"
          showIcon
          title="Chưa thể tạo lớp"
          description={generalError}
        />
      )}

      <form onSubmit={(event) => { event.preventDefault(); onSubmit(); }} noValidate>
        <div className="create-class-field">
          <label htmlFor="create-class-name">Tên lớp <span aria-hidden="true">*</span></label>
          <Input
            id="create-class-name"
            value={values.className}
            status={errors.className ? 'error' : undefined}
            aria-invalid={Boolean(errors.className)}
            aria-describedby={errors.className ? 'create-class-name-error' : undefined}
            maxLength={300}
            placeholder="Ví dụ: Toán 9A"
            disabled={isSubmitting}
            onChange={(event) => onFieldChange('className', event.target.value)}
          />
          {errors.className && <p id="create-class-name-error" className="create-class-field__error">{errors.className}</p>}
          <span className="create-class-field__hint">2–255 ký tự</span>
        </div>

        <div className="create-class-field">
          <label htmlFor="create-class-subject">Môn học <span aria-hidden="true">*</span></label>
          <Select
            id="create-class-subject"
            value={values.subjectId || undefined}
            status={errors.subjectId ? 'error' : undefined}
            aria-invalid={Boolean(errors.subjectId)}
            aria-describedby={errors.subjectId ? 'create-class-subject-error' : undefined}
            placeholder="Chọn môn học"
            disabled={isSubmitting}
            options={mockSubjects.map((subject) => ({ value: subject.id, label: subject.name }))}
            onChange={(value) => onFieldChange('subjectId', value)}
          />
          {errors.subjectId && <p id="create-class-subject-error" className="create-class-field__error">{errors.subjectId}</p>}
        </div>

        <div className="create-class-field">
          <div className="create-class-field__label-row">
            <label htmlFor="create-class-description">Mô tả</label>
            <span>{Array.from(values.description).length}/1.000</span>
          </div>
          <TextArea
            id="create-class-description"
            value={values.description}
            status={errors.description ? 'error' : undefined}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? 'create-class-description-error' : undefined}
            rows={5}
            maxLength={1100}
            placeholder="Mục tiêu, nội dung chính hoặc ghi chú cho lớp học…"
            disabled={isSubmitting}
            onChange={(event) => onFieldChange('description', event.target.value)}
          />
          {errors.description && <p id="create-class-description-error" className="create-class-field__error">{errors.description}</p>}
        </div>

        {showMockTools && (
          <details className="create-class-mock-tools">
            <summary><ExperimentOutlined /> Công cụ mock – Development only</summary>
            <p>Chọn kết quả giả lập cho lần gửi kế tiếp.</p>
            <div className="create-class-mock-tools__options" role="group" aria-label="Kịch bản mock">
              {([
                ['success', 'Thành công'],
                ['duplicate', 'Tên lớp trùng'],
                ['network', 'Lỗi mạng'],
              ] as const).map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={scenario === value ? 'is-active' : ''}
                  aria-pressed={scenario === value}
                  onClick={() => onScenarioChange(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </details>
        )}

        <div className="create-class-form-card__actions">
          <Button size="large" disabled={isSubmitting} onClick={onCancel}>Hủy</Button>
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            loading={isSubmitting}
            disabled={isSubmitting || isApiMode}
            aria-label={isSubmitting ? 'Đang tạo lớp…' : 'Tạo lớp học'}
          >
            {isSubmitting ? 'Đang tạo lớp…' : 'Tạo lớp học'}
          </Button>
        </div>
      </form>
    </section>
  );
}
