import axios from 'axios';
import { apiClient } from '../../../../services/apiClient';
import { createLogger, createOperationId } from '../../../../services/logger';
import { CLASS_ENDPOINTS } from '../../../../shared/constants/endpoints';
import type { TeacherClassMineDto, TeacherClassTone, TeacherOwnedClass } from '../types/teacher-classes.types';

const logger = createLogger('TeacherClasses');
const tones: TeacherClassTone[] = ['amber', 'blue', 'rose', 'violet'];

function requiredString(value: unknown, field: string) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Phản hồi máy chủ thiếu trường ${field}.`);
  return value.trim();
}

function requiredCount(value: unknown, field = 'studentCount') {
  if (!Number.isInteger(value) || typeof value !== 'number' || value < 0) throw new Error(`Phản hồi máy chủ có ${field} không hợp lệ.`);
  return value;
}

export function normalizeTeacherClasses(responseDto: readonly TeacherClassMineDto[]): TeacherOwnedClass[] {
  return responseDto.map((item, index) => ({
    classId: requiredString(item.classId, `items[${index}].classId`),
    className: requiredString(item.className, `items[${index}].className`),
    studentCount: requiredCount(item.studentCount, `items[${index}].studentCount`),
    pendingApprovalCount: requiredCount(item.pendingApprovalCount, `items[${index}].pendingApprovalCount`),
    imageUrl: typeof item.imageUrl === 'string' && item.imageUrl.trim() ? item.imageUrl : null,
    tone: tones[index % tones.length],
  }));
}

export const teacherClassesService = {
  async getMine(): Promise<TeacherOwnedClass[]> {
    const operationId = createOperationId('teacher-classes');
    logger.info('mine.started', {}, operationId);
    try {
      const response = await apiClient.get<readonly TeacherClassMineDto[]>(CLASS_ENDPOINTS.mine);
      if (!Array.isArray(response.data)) throw new Error('Phản hồi danh sách lớp không hợp lệ.');
      const classes = normalizeTeacherClasses(response.data);
      logger.info('mine.succeeded', { count: classes.length }, operationId);
      return classes;
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      logger.error('mine.failed', { status }, operationId);
      throw error;
    }
  },
};
