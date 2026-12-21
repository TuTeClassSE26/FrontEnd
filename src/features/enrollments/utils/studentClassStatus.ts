export type StudentClassStatus = 'Active' | 'Completed'

/** Lớp Hoàn thành hoặc bị quản trị viên huỷ thì không còn học nữa ('Completed'); còn lại coi là đang học. */
export function getStudentClassStatus(item: { classStatus?: string | null }): StudentClassStatus {
  const status = item.classStatus?.toLowerCase()
  return status === 'completed' || status === 'cancelled' ? 'Completed' : 'Active'
}
