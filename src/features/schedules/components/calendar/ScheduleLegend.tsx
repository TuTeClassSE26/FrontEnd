import type { ClassSwitcherTone } from '@/shared/components/ClassSwitcher/ClassSwitcher';
import type { MyScheduleClassDto } from '../../types/schedule.types';

interface ScheduleLegendProps {
  classes: MyScheduleClassDto[];
  selectedClassId?: string;
  onSelectClass: (classId: string) => void;
}

const defaultTones: ClassSwitcherTone[] = ['violet', 'amber', 'blue', 'rose'];

export function ScheduleLegend({
  classes,
  selectedClassId,
  onSelectClass,
}: ScheduleLegendProps) {
  if (!classes || classes.length === 0) return null;

  return (
    <footer className="teacher-schedule-legend" aria-label="Chú thích lớp học">
      <div className="teacher-schedule-legend__list">
        {classes.map((cls, index) => {
          const tone = cls.tone || defaultTones[index % defaultTones.length];
          const isSelected = selectedClassId === cls.classId;

          return (
            <button
              key={cls.classId}
              type="button"
              className={`teacher-schedule-legend__item teacher-schedule-legend__item--${tone}${
                isSelected ? ' is-selected' : ''
              }`}
              onClick={() => onSelectClass(isSelected ? '' : cls.classId)}
            >
              <span className="teacher-schedule-legend__dot" aria-hidden="true" />
              <span className="teacher-schedule-legend__name">{cls.className}</span>
            </button>
          );
        })}
      </div>
    </footer>
  );
}
