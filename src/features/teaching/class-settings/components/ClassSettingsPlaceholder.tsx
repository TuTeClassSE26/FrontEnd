import { SettingOutlined } from '@ant-design/icons';
import './classSettingsPlaceholder.css';

export function ClassSettingsPlaceholder({ classId }: { classId: string | undefined }) {
  return (
    <main className="teacher-class-settings">
      <section className="teacher-class-settings__hero">
        <span><SettingOutlined /></span>
        <div><p>Cài đặt lớp</p><h1>Quản lý lớp học</h1><small>{classId ? `Lớp: ${classId}` : 'Không tìm thấy mã lớp'}</small></div>
      </section>
      <section id="invite-settings" className="teacher-class-settings__section">
        <h2>Cài đặt mã mời</h2>
        <p>Chức năng xem, tạo và thay đổi mã mời sẽ được tích hợp sau khi Backend hoàn tất contract Invitation.</p>
      </section>
    </main>
  );
}
