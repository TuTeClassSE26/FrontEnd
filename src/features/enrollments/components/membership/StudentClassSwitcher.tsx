import type { ReactNode } from 'react'
import { PlusOutlined } from '@ant-design/icons'
import { ClassSwitcher } from '@/shared/components/ClassSwitcher/ClassSwitcher'
import type { EnrolledClass } from '../../types/studentOverview.types'
import type { StudentClassFilter } from '../../types/studentClass.types'

interface Props {
  heading?: string
  subtitle?: ReactNode
  selectedName?: string
  classes: EnrolledClass[]
  selected: EnrolledClass
  selectedId: string
  filter: StudentClassFilter
  isOpen: boolean
  onOpen: () => void
  onClose: () => void
  onSelect: (id: string) => void
  onCycleFilter: () => void
  onJoin?: () => void
}

const filterLabels = { All: 'Tất cả', Active: 'Đang học', Pending: 'Chờ duyệt' } as const
const tones = ['amber', 'blue', 'rose', 'violet'] as const

export function StudentClassSwitcher({ heading = 'Tổng quan lớp', subtitle, selectedName, classes, selected, selectedId, filter, isOpen, onOpen, onClose, onSelect, onCycleFilter, onJoin }: Props) {
  return (
    <ClassSwitcher
      heading={heading}
      subtitle={subtitle}
      selectedName={selectedName ?? selected.className}
      selectedId={selectedId}
      items={classes.map((item, index) => ({
        id: item.classId,
        name: item.className,
        description: item.subjectName,
        meta: item.teacherDisplayName,
        imageUrl: item.imageUrl,
        status: item.enrollmentStatus?.toLowerCase() === 'pending' ? 'pending' : 'active',
        statusLabel: item.enrollmentStatus?.toLowerCase() === 'pending' ? 'Chờ duyệt' : 'Đang học',
        tone: tones[index % tones.length],
      }))}
      isOpen={isOpen}
      emptyMessage="Không có lớp phù hợp với bộ lọc."
      filter={{ label: filterLabels[filter], onCycle: onCycleFilter }}
      action={onJoin ? { label: 'Tham gia lớp', icon: <PlusOutlined />, onClick: () => { onClose(); onJoin() } } : undefined}
      onOpen={onOpen}
      onClose={onClose}
      onSelect={onSelect}
    />
  )
}
