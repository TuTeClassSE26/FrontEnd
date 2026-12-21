/** Nhãn khối lớp từ giá trị lưu (Grade9 → "Lớp 9"). */
export function gradeLabel(gradeLevel: string | undefined | null): string {
  const match = /^Grade(\d{1,2})$/.exec(gradeLevel ?? '')
  if (match) return `Lớp ${match[1]}`
  switch (gradeLevel) {
    case 'University': return 'Đại học'
    case 'College': return 'Cao đẳng'
    default: return 'Khác'
  }
}

/** Thứ tự hiển thị: Lớp 6 → 12, rồi Cao đẳng, Đại học, cuối cùng là Khác. */
export function gradeOrder(gradeLevel: string | undefined | null): number {
  const match = /^Grade(\d{1,2})$/.exec(gradeLevel ?? '')
  if (match) return Number(match[1])
  return gradeLevel === 'College' ? 100 : gradeLevel === 'University' ? 101 : 200
}

export interface GradedClass {
  readonly classId: string
  readonly className: string
  readonly gradeLevel?: string | null
}

export interface GradeGroup<T extends GradedClass> {
  readonly key: string
  readonly label: string
  readonly classes: T[]
}

/** Nhóm lớp theo khối (tăng dần), trong mỗi khối xếp theo tên lớp. */
export function groupClassesByGrade<T extends GradedClass>(classes: readonly T[]): GradeGroup<T>[] {
  const byGrade = new Map<string, T[]>()
  for (const item of classes) {
    const key = item.gradeLevel || 'Other'
    byGrade.set(key, [...(byGrade.get(key) ?? []), item])
  }
  return [...byGrade.entries()]
    .sort(([a], [b]) => gradeOrder(a) - gradeOrder(b))
    .map(([gradeLevel, items]) => ({
      key: gradeLevel,
      label: gradeLabel(gradeLevel),
      classes: [...items].sort((a, b) => a.className.localeCompare(b.className, 'vi')),
    }))
}
