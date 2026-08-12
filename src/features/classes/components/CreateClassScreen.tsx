import { ArrowLeftOutlined, CheckCircleFilled, PlusOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import type { CreateClassFlowController } from '../types/create-class.types';
import { ClassPreviewCard } from './ClassPreviewCard';
import { CreateClassForm } from './CreateClassForm';
import './CreateClassScreen.css';

export function CreateClassScreen({ flow }: { flow: CreateClassFlowController }) {
  const {
    step,
    values,
    options,
    createdClass,
    errors,
    generalError,
    traceId,
    imagePreviewUrl,
    isOptionsLoading,
    isOptionsError,
    isSubmitting,
    isUploading,
    modalContextHolder,
    handleFieldChange,
    handleImageChange,
    nextStep,
    previousStep,
    handleSubmit,
    handleCancel,
    handleCreateAnother,
    leaveCreateFlow,
    goBack,
    refetchOptions,
  } = flow;

  if (createdClass) {
    return (
      <main className="create-class-page">
        {modalContextHolder}
        <section className="create-class-success" aria-labelledby="create-class-success-title">
          <CheckCircleFilled className="create-class-success__icon" aria-hidden="true" />
          <span className="create-class-success__eyebrow">Lớp học đã được lưu</span>
          <h1 id="create-class-success-title">Tạo lớp thành công!</h1>
          <p>Bạn có thể tiếp tục tạo lớp khác hoặc quay về khu vực tổng quan.</p>
          <div className="create-class-success__class">
            <span>{createdClass.subject.subjectName}</span>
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
        <button type="button" className="create-class-page__back" onClick={goBack}>
          <ArrowLeftOutlined /> Quay lại
        </button>
        <header className="create-class-page__header">
          <span>Tổ chức lớp học của bạn</span>
          <h1>Tạo lớp học mới</h1>
          <p>Hoàn thành hai bước để thiết lập lớp học và bắt đầu mời học sinh.</p>
        </header>

        <div className="create-class-page__grid">
          <CreateClassForm
            step={step}
            values={values}
            options={options}
            errors={errors}
            generalError={generalError}
            traceId={traceId}
            imagePreviewUrl={imagePreviewUrl}
            isOptionsLoading={isOptionsLoading}
            isOptionsError={isOptionsError}
            isSubmitting={isSubmitting}
            isUploading={isUploading}
            onFieldChange={handleFieldChange}
            onImageChange={handleImageChange}
            onNext={nextStep}
            onBack={previousStep}
            onRetryOptions={refetchOptions}
            onSubmit={() => void handleSubmit()}
            onCancel={handleCancel}
          />
          <ClassPreviewCard values={values} options={options} imagePreviewUrl={imagePreviewUrl} />
        </div>
      </div>
    </main>
  );
}
