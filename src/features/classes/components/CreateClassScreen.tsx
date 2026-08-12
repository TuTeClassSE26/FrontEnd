import { ArrowLeftOutlined, CheckCircleFilled, PlusOutlined } from '@ant-design/icons';
import { Alert, Button } from 'antd';
import { ClassPreviewCard } from './ClassPreviewCard';
import { CreateClassForm } from './CreateClassForm';
import type { CreateClassFlowController } from '../types/create-class.types';
import './CreateClassScreen.css';

export function CreateClassScreen({ flow }: { flow: CreateClassFlowController }) {
  const {
    values, createdClass, errors, generalError, scenario, mockMode, showMockTools,
    isSubmitting, modalContextHolder, setScenario, handleFieldChange, handleSubmit,
    handleCancel, handleCreateAnother, leaveCreateFlow, goBack,
  } = flow;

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
        <button type="button" className="create-class-page__back" onClick={goBack}>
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
            isSubmitting={isSubmitting}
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
