import type { TeacherClassMineDto as GeneratedTeacherClassMineDto } from '../../../../shared/api/generated/classes.schema';

export type TeacherClassMineDto = GeneratedTeacherClassMineDto;
export type TeacherClassTone = 'amber' | 'blue' | 'rose' | 'violet';

export interface TeacherOwnedClass {
  classId: string;
  className: string;
  studentCount: number;
  imageUrl: string | null;
  tone: TeacherClassTone;
}
