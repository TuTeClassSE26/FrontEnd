import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import { ScheduleClassSwitcher } from './ScheduleClassSwitcher';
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
  return (
    <header className="teacher-schedule-header">
      <div className="teacher-schedule-header__top tc-page-header">
        <div className="teacher-schedule-header__brand">
          <ScheduleClassSwitcher
            role="student"
            heading="Lịch học"
            subtitle="Theo dõi thời khóa biểu các lớp học của bạn"
            allDescription="Lịch học của toàn bộ các lớp bạn tham gia"
            emptyMessage="Không có lớp phù hợp với bộ lọc."
            selectedClassId={selectedClassId}
            classes={classes}
            isLoading={isLoadingClasses}
            error={classesError}
            isOpen={isOpenDrawer}
            onOpen={onOpenDrawer}
            onClose={onCloseDrawer}
            onSelect={onSelectClass}
            action={{ label: 'Đóng', onClick: onCloseDrawer }}
            triggerPosition="left"
          />
        </div>

        <div className="teacher-schedule-header__actions tc-page-header__actions">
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
