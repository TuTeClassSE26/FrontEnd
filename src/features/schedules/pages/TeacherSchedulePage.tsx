import { useSearchParams } from 'react-router-dom';
import { TeacherScheduleScreen } from '../components/calendar/TeacherScheduleContainer';

export default function TeacherSchedulePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedClassId = searchParams.get('classId') || undefined;

  return (
    <TeacherScheduleScreen
      selectedClassId={selectedClassId}
      onSelectClass={(classId) => {
        setSearchParams(
          (previous) => {
            const next = new URLSearchParams(previous);
            if (classId) next.set('classId', classId);
            else next.delete('classId');
            return next;
          },
          { replace: true },
        );
      }}
    />
  );
}
