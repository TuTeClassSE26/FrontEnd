import { LeftOutlined, PlusOutlined, RightOutlined } from '@ant-design/icons';
import { ClassSwitcher } from '@/shared/components/ClassSwitcher/ClassSwitcher';
import type { ClassSwitcherTone } from '@/shared/components/ClassSwitcher/ClassSwitcher';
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

const defaultTones: ClassSwitcherTone[] = ['violet', 'amber', 'blue', 'rose'];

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
  const selectedClass = classes.find((c) => c.classId === selectedClassId);
  const selectedName = selectedClass ? selectedClass.className : 'Chung';

  const switcherItems = [
    {
      id: 'all',
      name: 'Tất cả lớp',
      description: 'Hiển thị lịch dạy của toàn bộ các lớp',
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
      statusLabel: 'Đang hoạt động',
    })),
  ];

  return (
    <header className="teacher-schedule-header">
      <div className="teacher-schedule-header__top">
        <div className="teacher-schedule-header__brand">
          <ClassSwitcher
            heading={heading}
            drawerTitle="Lớp của tôi"
            selectedName={selectedName}
            selectedId={selectedClassId || 'all'}
            items={switcherItems}
            isOpen={isOpenDrawer}
            isLoading={isLoadingClasses}
            error={classesError}
            emptyMessage="Bạn chưa có lớp học nào."
            variant="push"
            action={
              isTeacher
                ? { label: 'Thêm lớp', icon: <PlusOutlined />, to: '/classes/new' }
                : { label: 'Đóng', onClick: onCloseDrawer }
            }
            onOpen={onOpenDrawer}
            onClose={onCloseDrawer}
            onSelect={(id) => onSelectClass(id === 'all' ? '' : id)}
          />
          <p className="teacher-schedule-header__subtitle">
            Theo dõi và quản lý thời khóa biểu giảng dạy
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

          {isTeacher && (
            <button
              type="button"
              className="teacher-schedule-btn teacher-schedule-btn--primary"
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
