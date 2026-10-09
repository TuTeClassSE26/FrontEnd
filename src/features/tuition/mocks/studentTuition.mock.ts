export type StudentTuitionStatus = 'paid' | 'unpaid' | 'overdue'

export interface StudentTuitionInvoice {
  id: string
  classId: string
  className: string
  month: number
  year: number
  amount: number
  dueDate: string
  status: StudentTuitionStatus
}

export const studentTuitionClasses = [
  { classId: 'toan-9a', className: 'Toán 9A' },
  { classId: 'anh-dh', className: 'Anh giao tiếp ĐH' },
]

export const studentTuitionInvoices: StudentTuitionInvoice[] = [
  { id: 'inv-1', classId: 'toan-9a', className: 'Toán 9A', month: 7, year: 2026, amount: 800000, dueDate: '2026-07-10', status: 'paid' },
  { id: 'inv-2', classId: 'anh-dh', className: 'Anh giao tiếp ĐH', month: 7, year: 2026, amount: 600000, dueDate: '2026-07-10', status: 'paid' },
  { id: 'inv-3', classId: 'toan-9a', className: 'Toán 9A', month: 8, year: 2026, amount: 800000, dueDate: '2026-08-10', status: 'paid' },
  { id: 'inv-4', classId: 'anh-dh', className: 'Anh giao tiếp ĐH', month: 8, year: 2026, amount: 600000, dueDate: '2026-08-10', status: 'overdue' },
  { id: 'inv-5', classId: 'toan-9a', className: 'Toán 9A', month: 9, year: 2026, amount: 800000, dueDate: '2026-09-10', status: 'paid' },
  { id: 'inv-6', classId: 'anh-dh', className: 'Anh giao tiếp ĐH', month: 9, year: 2026, amount: 600000, dueDate: '2026-09-10', status: 'unpaid' },
  { id: 'inv-7', classId: 'toan-9a', className: 'Toán 9A', month: 10, year: 2026, amount: 800000, dueDate: '2026-10-10', status: 'unpaid' },
  { id: 'inv-8', classId: 'anh-dh', className: 'Anh giao tiếp ĐH', month: 10, year: 2026, amount: 600000, dueDate: '2026-10-10', status: 'overdue' },
]
