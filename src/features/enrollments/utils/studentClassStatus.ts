export type StudentClassStatus = 'Active' | 'Completed'

/** Lớp giáo viên đánh dấu Hoàn thành thì là 'Completed'; còn lại coi là đang học. */
export function getStudentClassStatus(item: { classStatus?: string | null }): StudentClassStatus {
  return item.classStatus?.toLowerCase() === 'completed' ? 'Completed' : 'Active'
}
