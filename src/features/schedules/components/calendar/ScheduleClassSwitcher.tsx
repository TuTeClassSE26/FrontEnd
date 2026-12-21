import { useState, type ReactNode } from 'react';
import { ClassSwitcher, ClassSwitcherCard, type ClassSwitcherItem } from '@/shared/components/ClassSwitcher/ClassSwitcher';
import { ClassGradeTree } from '@/shared/components/ClassSwitcher/ClassGradeTree';
import { getScheduleClassTone } from '../../utils/scheduleClassTone';
import type { MyScheduleClassDto } from '../../types/schedule.types';

type ScheduleClassStatus = 'Active' | 'Completed' | 'Cancelled';
type ScheduleClassFilter = 'All' | ScheduleClassStatus;

interface ScheduleClassSwitcherProps {
  role: 'teacher' | 'student';
  heading: string;
  subtitle: ReactNode;
  allDescription: string;
  emptyMessage: string;
  selectedClassId?: string;
  classes: MyScheduleClassDto[];
  isLoading?: boolean;
  error?: Error | null;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSelect: (classId: string) => void;
  action?: { label: string; icon?: ReactNode; to?: string; onClick?: () => void };
  triggerPosition?: 'left' | 'right';
}

// Cùng nhãn, thứ tự xoay vòng và mặc định ('Active') với bộ lọc lớp ở trang chủ / bài tập
// (giáo viên: useTeacherClassFilter; học sinh: useStudentClassSelection).
const TEACHER_CYCLE: ScheduleClassFilter[] = ['All', 'Active', 'Completed', 'Cancelled'];
const STUDENT_CYCLE: ScheduleClassFilter[] = ['All', 'Active', 'Completed'];
const TEACHER_LABELS: Record<ScheduleClassFilter, string> = { All: 'Tất cả lớp', Active: 'Đang hoạt động', Completed: 'Đã hoàn thành', Cancelled: 'Đã huỷ' };
const STUDENT_LABELS: Record<ScheduleClassFilter, string> = { All: 'Tất cả', Active: 'Đang học', Completed: 'Hoàn thành', Cancelled: 'Đã huỷ' };

function statusOf(item: MyScheduleClassDto, role: 'teacher' | 'student'): ScheduleClassStatus {
  const status = item.classStatus?.toLowerCase();
  if (status === 'cancelled') return role === 'teacher' ? 'Cancelled' : 'Completed';
  if (status === 'completed') return 'Completed';
  return 'Active';
}

export function ScheduleClassSwitcher({
  role,
  heading,
  subtitle,
  allDescription,
  emptyMessage,
  selectedClassId,
  classes,
  isLoading,
  error,
  isOpen,
  onOpen,
  onClose,
  onSelect,
  action,
  triggerPosition,
}: ScheduleClassSwitcherProps) {
  const [filter, setFilter] = useState<ScheduleClassFilter>('Active');
  const cycle = role === 'teacher' ? TEACHER_CYCLE : STUDENT_CYCLE;
  const labels = role === 'teacher' ? TEACHER_LABELS : STUDENT_LABELS;
  const activeLabel = role === 'teacher' ? 'Đang hoạt động' : 'Đang học';
  const doneLabel = role === 'teacher' ? 'Đã hoàn thành' : 'Hoàn thành';

  const selectedClass = classes.find((item) => item.classId === selectedClassId);
  const visibleClasses = filter === 'All' ? classes : classes.filter((item) => statusOf(item, role) === filter);

  const toItem = (item: MyScheduleClassDto): ClassSwitcherItem => {
    const status = statusOf(item, role);
    return {
      id: item.classId,
      name: item.className,
      meta: item.subjectName || undefined,
      imageUrl: item.imageUrl || undefined,
      tone: getScheduleClassTone(item.classId),
      status: status === 'Active' ? 'active' : 'completed',
      statusLabel: status === 'Active' ? activeLabel : status === 'Cancelled' ? 'Đã huỷ' : doneLabel,
    };
  };

  const allItem: ClassSwitcherItem = {
    id: 'all',
    name: 'Tất cả lớp',
    description: allDescription,
    tone: 'blue',
    status: 'active',
    statusLabel: 'Chung',
  };
  const items = visibleClasses.map(toItem);
  const itemById = new Map(items.map((item) => [item.id, item]));
  const nextFilter = () => setFilter((current) => cycle[(cycle.indexOf(current) + 1) % cycle.length]);

  return (
    <ClassSwitcher
      heading={heading}
      drawerTitle="Lớp của tôi"
      selectedName={selectedClass ? selectedClass.className : 'Tất cả lớp'}
      selectedId={selectedClassId || 'all'}
      items={[allItem, ...items]}
      listContent={
        <>
          <ClassSwitcherCard item={allItem} selected={!selectedClassId} onSelect={() => onSelect('')} />
          {visibleClasses.length === 0 && !isLoading && !error && <p className="class-switcher__state">{emptyMessage}</p>}
          <ClassGradeTree
            classes={visibleClasses}
            selectedId={selectedClassId ?? ''}
            toItem={(item) => itemById.get(item.classId)!}
            onSelect={onSelect}
          />
        </>
      }
      isOpen={isOpen}
      isLoading={isLoading}
      error={error}
      emptyMessage={emptyMessage}
      triggerPosition={triggerPosition}
      subtitle={subtitle}
      filter={{ label: labels[filter], onCycle: nextFilter }}
      action={action}
      onOpen={onOpen}
      onClose={onClose}
      onSelect={(id) => onSelect(id === 'all' ? '' : id)}
    />
  );
}
