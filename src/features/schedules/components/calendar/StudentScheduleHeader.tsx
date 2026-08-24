import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import { ClassSwitcher } from '@/shared/components/ClassSwitcher/ClassSwitcher';
import type { ClassSwitcherTone } from '@/shared/components/ClassSwitcher/ClassSwitcher';
import type { MyScheduleClassDto, ScheduleViewMode } from '../../types/schedule.types';

interface StudentScheduleHeaderProps {
  selectedClassId?: string;
  classes: MyScheduleClassDto[];
  isLoadingClasses?: boolean;
  classesError?: Error | null;
  isOpenDrawer: boolean;
  onOpenDrawer: () => void;
  onCloseDrawer: () => void;
  onSelectClass: (classId: string) => void;
  viewMode?: ScheduleViewMode;
  onChangeViewMode?: (mode: ScheduleViewMode) => void;
  dateRangeText: string;
  onPrevDateRange: () => void;
  onNextDateRange: () => void;
  onToday?: () => void;
}

const defaultTones: ClassSwitcherTone[] = ['violet', 'amber', 'blue', 'rose'];

export function StudentScheduleHeader({
  selectedClassId,
  classes,
  isLoadingClasses = false,
  classesError,
  isOpenDrawer,
  onOpenDrawer,
  onCloseDrawer,
  onSelectClass,
  viewMode: _viewMode,
  onChangeViewMode: _onChangeViewMode,
  dateRangeText,
  onPrevDateRange,
  onNextDateRange,
  onToday: _onToday,
}: StudentScheduleHeaderProps) {
  const selectedClass = classes.find((c) => c.classId === selectedClassId);
  const selectedName = selectedClass ? selectedClass.className : 'Tất cả lớp';

  const switcherItems = [
    {
      id: 'all',
      name: 'Tất cả lớp',
      description: 'Lịch học của toàn bộ các lớp bạn tham gia',
      tone: 'blue' as const,
      status: 'active' as const,
      statusLabel: 'Chung',
    },
    ...classes.map((item, index) => ({
      id: item.classId,
      name: item.className,
      meta: item.subjectName || undefined,
      imageUrl: item.imageUrl || undefined,
      tone: item.tone || defaultTones[index % defaultTones.length],
      status: 'active' as const,
      statusLabel: 'Đang học',
    })),
  ];

  return (
    <header className="teacher-schedule-header">
      <div className="teacher-schedule-header__top">
        <div className="teacher-schedule-header__brand">
          <ClassSwitcher
            heading="Lịch học"
            drawerTitle="Lớp của tôi"
            selectedName={selectedName}
            selectedId={selectedClassId || 'all'}
            items={switcherItems}
            isOpen={isOpenDrawer}
            isLoading={isLoadingClasses}
            error={classesError}
            emptyMessage="Bạn chưa đăng ký lớp học nào."
            variant="push"
            action={{ label: 'Đóng', onClick: onCloseDrawer }}
            onOpen={onOpenDrawer}
            onClose={onCloseDrawer}
            onSelect={(id) => onSelectClass(id === 'all' ? '' : id)}
          />
          <p className="teacher-schedule-header__subtitle">
            Theo dõi thời khóa biểu các lớp học của bạn
          </p>
        </div>

        <div className="teacher-schedule-header__actions">
          <div className="teacher-schedule-nav">
            <button
              type="button"
              className="teacher-schedule-nav__arrow"
              onClick={onPrevDateRange}
              aria-label="Khoảng thời gian trước"
            >
              <LeftOutlined />
            </button>
            <span className="teacher-schedule-nav__range">{dateRangeText}</span>
            <button
              type="button"
              className="teacher-schedule-nav__arrow"
              onClick={onNextDateRange}
              aria-label="Khoảng thời gian sau"
            >
              <RightOutlined />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
