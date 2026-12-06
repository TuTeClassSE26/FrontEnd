import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'
import type { StudentSharedMaterial } from '@/features/materials/api/studentMaterials.api'
import { tuitionRange } from '@/features/tuition'
import {
  filterStudentMaterials,
  studentMaterialClasses,
  studentMaterialFormat,
  type StudentMaterialFilters,
} from '@/features/materials/utils/studentMaterialFilter'

const material = (id: string, over: Partial<StudentSharedMaterial> = {}): StudentSharedMaterial => ({
  materialId: id,
  title: `Tài liệu ${id}`,
  fileName: `${id}.pdf`,
  kind: 'docs',
  createdAt: '2026-11-20T10:00:00',
  classId: 'c1',
  className: 'Toán 9A',
  link: null,
  fileSize: 2048,
  ...over,
})

const none: StudentMaterialFilters = { search: '', classId: '', kind: '', format: '', start: null, end: null }

const items = [
  material('a', { createdAt: '2026-11-17T00:30:00' }), // Tuesday, just after midnight
  material('b', { classId: 'c2', className: 'Toán 10', kind: 'media', fileName: 'hinh.png', createdAt: '2026-11-25T09:00:00' }),
  material('c', { kind: 'links', fileName: null, link: 'https://example.com', title: 'Đề ôn Căn bậc hai', createdAt: '2026-10-05T09:00:00' }),
  material('d', { fileName: 'bai.docx', createdAt: '2026-11-16T23:30:00' }), // Monday, just before midnight
]

const ids = (filters: Partial<StudentMaterialFilters>) => filterStudentMaterials(items, { ...none, ...filters }).map(item => item.materialId)

describe('student material filter', () => {
  it('lists everything newest first without filters', () => {
    expect(ids({})).toEqual(['b', 'a', 'd', 'c'])
  })

  it('filters by class, kind, format and name', () => {
    expect(ids({ classId: 'c2' })).toEqual(['b'])
    expect(ids({ kind: 'links' })).toEqual(['c'])
    expect(ids({ format: 'word' })).toEqual(['d'])
    expect(ids({ search: 'căn BẬC' })).toEqual(['c'])
  })

  it('filters by week, month and custom range on the local day', () => {
    const week = tuitionRange('week', dayjs('2026-11-18'), [dayjs(), dayjs()])
    expect(ids({ start: week.start, end: week.end })).toEqual(['a', 'd'])

    const month = tuitionRange('month', dayjs('2026-10-10'), [dayjs(), dayjs()])
    expect(ids({ start: month.start, end: month.end })).toEqual(['c'])

    const custom = tuitionRange('custom', dayjs(), [dayjs('2026-11-17'), dayjs('2026-11-25')])
    expect(ids({ start: custom.start, end: custom.end })).toEqual(['b', 'a'])
  })

  it('derives format and class options', () => {
    expect(studentMaterialFormat({ kind: 'docs', fileName: 'x.PPTX' })).toBe('ppt')
    expect(studentMaterialFormat({ kind: 'docs', fileName: 'x.zip' })).toBe('other')
    expect(studentMaterialClasses(items)).toEqual([{ value: 'c1', label: 'Toán 9A' }, { value: 'c2', label: 'Toán 10' }])
  })
})
