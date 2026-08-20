import { CheckOutlined, LeftOutlined, PlusOutlined, RightOutlined, SettingOutlined } from '@ant-design/icons';
import { ClassSwitcher } from '@/shared/components/ClassSwitcher/ClassSwitcher';
import type { TeacherClassTone } from '@/features/classes/types/class.types';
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
  viewMode: ScheduleViewMode;
  onChangeViewMode: (mode: ScheduleViewMode) => void;
  dateRangeText: string;
  onPrevDateRange: () => void;
  onNextDateRange: () => void;
  onToday: () => void;
  isTeacher: boolean;
  onOpenCreateModal?: () => void;
  isEditMode?: boolean;
  isSidePanelOpen?: boolean;
  onToggleEditMode?: () => void;
}

const defaultTones: TeacherClassTone[] = ['violet', 'amber', 'blue', 'rose'];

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
  viewMode,
  onChangeViewMode,
  dateRangeText,
  onPrevDateRange,
  onNextDateRange,
  onToday,
  isTeacher,
  onOpenCreateModal,
  isEditMode = false,
  isSidePanelOpen = false,
  onToggleEditMode,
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
            Quản lý lịch dạy và các buổi học của bạn
          </p>
        </div>

        <div className="teacher-schedule-header__actions">
          {isTeacher && (
            <button
              type="button"
              className="teacher-schedule-btn teacher-schedule-btn--primary"
              onClick={onOpenCreateModal}
            >
              <PlusOutlined /> Tạo lịch học
            </button>
          )}
          <button
            type="button"
            className={`teacher-schedule-btn ${isEditMode ? 'teacher-schedule-btn--primary' : 'teacher-schedule-btn--outline'}`}
            aria-label="Cài đặt lịch"
            onClick={onToggleEditMode}
          >
            {isEditMode ? <CheckOutlined /> : <SettingOutlined />}
            {isEditMode ? ' Xong' : ' Cài đặt lịch'}
          </button>
        </div>
      </div>

      {isEditMode && !isSidePanelOpen && (
        <div className="teacher-schedule-edit-banner" role="status" aria-live="polite">
          <SettingOutlined />
          <span>Đang ở chế độ chỉnh sửa lịch — Bấm <strong>⋮</strong> trên buổi học để sửa. Bấm <strong>Xong</strong> khi hoàn tất.</span>
        </div>
      )}

      <div className="teacher-schedule-toolbar">
        <div className="teacher-schedule-segmented" role="tablist" aria-label="Chế độ xem lịch">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'week'}
            className={`teacher-schedule-segmented__item${viewMode === 'week' ? ' is-active' : ''}`}
            onClick={() => onChangeViewMode('week')}
          >
            Tuần
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'month'}
            className={`teacher-schedule-segmented__item${viewMode === 'month' ? ' is-active' : ''}`}
            onClick={() => onChangeViewMode('month')}
          >
            Tháng
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'today'}
            className={`teacher-schedule-segmented__item${viewMode === 'today' ? ' is-active' : ''}`}
            onClick={onToday}
          >
            Hôm nay
          </button>
        </div>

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
        <div className="teacher-schedule-header__actions teacher-schedule-header__actions--toolbar">
          {isTeacher && (
            <button
              type="button"
              className="teacher-schedule-btn teacher-schedule-btn--primary"
              onClick={onOpenCreateModal}
            >
              <PlusOutlined /> Tạo lịch học
            </button>
          )}
          <button
            type="button"
            className={`teacher-schedule-btn ${isEditMode ? 'teacher-schedule-btn--primary' : 'teacher-schedule-btn--outline'}`}
            aria-label="Cài đặt lịch"
            onClick={onToggleEditMode}
          >
            {isEditMode ? <CheckOutlined /> : <SettingOutlined />}
            {isEditMode ? ' Xong' : ' Cài đặt lịch'}
          </button>
        </div>
      </div>
    </header>
  );
}
