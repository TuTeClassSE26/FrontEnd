import type { ReactNode } from 'react'
import { PlusOutlined, TeamOutlined } from '@ant-design/icons'
import { ClassSwitcher } from '@/shared/components/ClassSwitcher/ClassSwitcher'
import type {
  TeacherClassFilterController,
  TeacherOwnedClass,
} from '@/features/classes/types/class.types'

interface TeacherClassSelectorProps {
  heading: string;
  subtitle?: ReactNode;
  selectedClass?: TeacherOwnedClass | null;
  classes: TeacherOwnedClass[];
  filter?: TeacherClassFilterController;
  variant?: 'overlay' | 'push';
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSelect: (classId: string) => void;
}

const filterLabels = {
  All: "Tất cả lớp",
  Active: "Đang hoạt động",
  Completed: "Đã hoàn thành",
} as const;

export function TeacherClassSelector({
  heading,
  subtitle,
  selectedClass,
  classes,
  filter,
  variant = 'push',
  isOpen,
  onOpen,
  onClose,
  onSelect,
}: TeacherClassSelectorProps) {
  const displayedClasses = filter?.classes ?? classes
  const emptyMessages = {
    All: 'Bạn chưa có lớp nào.',
    Active: 'Không có lớp nào đang hoạt động.',
    Completed: 'Chưa có lớp nào đã hoàn thành.',
  } as const
  return (
    <ClassSwitcher
      heading={heading}
      subtitle={subtitle}
      selectedName={selectedClass?.className ?? 'Chọn lớp'}
      selectedId={selectedClass?.classId ?? ''}
      items={displayedClasses.map((item) => ({
        id: item.classId,
        name: item.className,
        meta: <><TeamOutlined /> {item.studentCount} học sinh</>,
        imageUrl: item.imageUrl,
        status: item.status === 'Active' ? 'active' : 'completed',
        statusLabel: item.status === 'Active' ? 'Đang hoạt động' : 'Đã hoàn thành',
        tone: item.tone,
      }))}
      isOpen={isOpen}
      isLoading={filter?.isLoading}
      error={filter?.error}
      emptyMessage={emptyMessages[filter?.status ?? 'All']}
      filter={filter ? { label: filterLabels[filter.status], onCycle: filter.cycleStatus } : undefined}
      action={{ label: 'Thêm lớp', icon: <PlusOutlined />, to: '/classes/new' }}
      variant={variant}
      onOpen={onOpen}
      onClose={onClose}
      onRetry={filter?.retry}
      onSelect={onSelect}
    />
  )
}
