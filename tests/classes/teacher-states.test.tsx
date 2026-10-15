import { describe, expect, it } from 'vitest'
import { mapTeacherClasses } from '@/features/classes/services/classMapper'

describe('teacher class states', () => {
  it('maps active and completed classes to stable presentation states', () => {
    const result = mapTeacherClasses([
      {
        classId: 'active-class',
        className: 'Lớp đang học',
        studentCount: 10,
        status: 'Active',
      },
      {
        classId: 'completed-class',
        className: 'Lớp đã xong',
        studentCount: 8,
        status: 'Completed',
      },
    ])

    expect(result.map(({ status, tone }) => ({ status, tone }))).toEqual([
      { status: 'Active', tone: 'amber' },
      { status: 'Completed', tone: 'blue' },
    ])
  })

  it('rejects unsupported server statuses', () => {
    expect(() => mapTeacherClasses([{
      classId: 'class-1',
      className: 'Lớp lỗi',
      studentCount: 0,
      status: 'Archived',
    }])).toThrow('items[0].status')
  })

  it('rejects negative student counts', () => {
    expect(() => mapTeacherClasses([{
      classId: 'class-1',
      className: 'Lớp lỗi',
      studentCount: -1,
      status: 'Active',
    }])).toThrow('studentCount')
  })
})
