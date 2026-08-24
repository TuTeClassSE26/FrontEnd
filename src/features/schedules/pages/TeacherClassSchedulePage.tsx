import { useNavigate, useParams } from 'react-router-dom';
import { TeacherScheduleScreen } from '../components/calendar/TeacherScheduleContainer';

export default function TeacherClassSchedulePage() {
  const { classId } = useParams<{ classId: string }>();
  const navigate = useNavigate();

  return (
    <TeacherScheduleScreen
      selectedClassId={classId}
      ariaLabel="Giao diện Lịch dạy theo lớp"
      onSelectClass={(selectedId) => {
        navigate(
          selectedId
            ? `/classes/${encodeURIComponent(selectedId)}/schedules`
            : '/teacher/schedules',
        );
      }}
    />
  );
}
