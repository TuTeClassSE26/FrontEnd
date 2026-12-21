import type { ReactNode } from 'react'
import { PlusOutlined, TeamOutlined } from '@ant-design/icons'
import { ClassSwitcher } from '@/shared/components/ClassSwitcher/ClassSwitcher'
import { ClassGradeTree } from '@/shared/components/ClassSwitcher/ClassGradeTree'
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
  unreadByClass?: Record<string, number>;
}

const filterLabels = {
  All: "Tất cả lớp",
  Active: "Đang hoạt động",
  Completed: "Đã hoàn thành",
  Cancelled: "Đã huỷ",
} as const;

function otherClassUnread(unreadByClass: Record<string, number> | undefined, selectedId: string | undefined) {
  if (!unreadByClass) return 0
  return Object.entries(unreadByClass).reduce((sum, [classId, count]) => (classId === selectedId ? sum : sum + count), 0)
}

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
  unreadByClass,
}: TeacherClassSelectorProps) {
  const displayedClasses = filter?.classes ?? classes
  const toItem = (item: TeacherOwnedClass) => ({
    id: item.classId,
    name: item.className,
    meta: <><TeamOutlined /> {item.studentCount} học sinh</>,
    imageUrl: item.imageUrl,
    status: item.status === 'Active' ? 'active' as const : 'completed' as const,
    statusLabel: item.status === 'Active' ? 'Đang hoạt động' : item.status === 'Cancelled' ? 'Đã huỷ' : 'Đã hoàn thành',
    tone: item.tone,
    unreadCount: unreadByClass?.[item.classId],
  })
  const emptyMessages = {
    All: 'Bạn chưa có lớp nào.',
    Active: 'Không có lớp nào đang hoạt động.',
    Completed: 'Chưa có lớp nào đã hoàn thành.',
    Cancelled: 'Không có lớp nào bị huỷ.',
  } as const
  return (
    <ClassSwitcher
      heading={heading}
      subtitle={subtitle}
      selectedName={selectedClass?.className ?? 'Chọn lớp'}
      selectedId={selectedClass?.classId ?? ''}
      items={displayedClasses.map(toItem)}
      listContent={
        <ClassGradeTree
          classes={displayedClasses}
          selectedId={selectedClass?.classId ?? ''}
          toItem={toItem}
          onSelect={onSelect}
        />
      }
      triggerBadge={otherClassUnread(unreadByClass, selectedClass?.classId)}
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
