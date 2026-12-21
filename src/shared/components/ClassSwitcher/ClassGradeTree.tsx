import { useMemo, useState } from 'react'
import { groupClassesByGrade, type GradedClass } from '@/shared/utils/classGrade'
import { ClassSwitcherCard, type ClassSwitcherItem } from './ClassSwitcher'
import './classGradeTree.css'

interface ClassGradeTreeProps<T extends GradedClass> {
  classes: readonly T[]
  selectedId: string
  toItem: (item: T) => ClassSwitcherItem
  onSelect: (classId: string) => void
}

/** Danh sách lớp nhóm theo khối (Khối → Lớp), dùng chung cho giáo viên và học sinh. Mọi khối mở sẵn. */
export function ClassGradeTree<T extends GradedClass>({ classes, selectedId, toItem, onSelect }: ClassGradeTreeProps<T>) {
  const groups = useMemo(() => groupClassesByGrade(classes), [classes])
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  return (
    <div className="grade-tree">
      {groups.map((group) => {
        const open = !collapsed[group.key]
        return (
          <section key={group.key} className={`grade-tree__group${open ? ' is-open' : ''}`}>
            <button
              type="button"
              className="grade-tree__head"
              aria-expanded={open}
              onClick={() => setCollapsed((prev) => ({ ...prev, [group.key]: open }))}
            >
              <span className="grade-tree__caret" aria-hidden>▶</span>
              <span className="grade-tree__name">{group.label}</span>
              <span className="grade-tree__count">{group.classes.length}</span>
            </button>
            {open && (
              <div className="grade-tree__classes">
                {group.classes.map((item) => (
                  <ClassSwitcherCard key={item.classId} item={toItem(item)} selected={item.classId === selectedId} onSelect={onSelect} />
                ))}
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
