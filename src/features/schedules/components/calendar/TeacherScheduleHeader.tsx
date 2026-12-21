import { LeftOutlined, PlusOutlined, RightOutlined } from '@ant-design/icons';
import { ScheduleClassSwitcher } from './ScheduleClassSwitcher';
import type { MyScheduleClassDto, ScheduleViewMode } from '../../types/schedule.types';

interface TeacherScheduleHeaderProps {
  heading?: string;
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
  isTeacher: boolean;
  onOpenCreateModal?: () => void;
}


export function TeacherScheduleHeader({
  heading = 'Lịch dạy',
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
  isTeacher,
  onOpenCreateModal,
}: TeacherScheduleHeaderProps) {
  return (
    <header className="teacher-schedule-header">
      <div className="teacher-schedule-header__top tc-page-header">
        <div className="teacher-schedule-header__brand">
          <ScheduleClassSwitcher
            role="teacher"
            heading={heading}
            subtitle="Theo dõi và quản lý thời khóa biểu giảng dạy"
            allDescription="Hiển thị lịch dạy của toàn bộ các lớp"
            emptyMessage="Không có lớp nào phù hợp với bộ lọc."
            selectedClassId={selectedClassId}
            classes={classes}
            isLoading={isLoadingClasses}
            error={classesError}
            isOpen={isOpenDrawer}
            onOpen={onOpenDrawer}
            onClose={onCloseDrawer}
            onSelect={onSelectClass}
            action={
              isTeacher
                ? { label: 'Thêm lớp', icon: <PlusOutlined />, to: '/classes/new' }
                : { label: 'Đóng', onClick: onCloseDrawer }
            }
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

          {isTeacher && (
            <button
              type="button"
              className="teacher-schedule-btn teacher-schedule-btn--primary tc-page-header__btn tc-page-header__btn--primary"
              onClick={onOpenCreateModal}
            >
              <PlusOutlined /> Cài đặt lịch
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
