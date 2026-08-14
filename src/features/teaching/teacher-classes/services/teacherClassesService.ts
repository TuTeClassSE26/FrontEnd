import axios from 'axios';
import { apiClient } from '../../../../services/apiClient';
import { createLogger, createOperationId } from '../../../../services/logger';
import { CLASS_ENDPOINTS } from '../../../../shared/constants/endpoints';
import type { ClassStatusFilter, TeacherClassMineDto, TeacherClassStatus, TeacherClassTone, TeacherOwnedClass } from '../types/teacher-classes.types';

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

function requiredStatus(value: unknown, field = 'status'): TeacherClassStatus {
  if (value === 'Active' || value === 'Completed') return value;
  throw new Error(`Invalid ${field} in class list response.`);
}

export function normalizeTeacherClasses(responseDto: readonly TeacherClassMineDto[]): TeacherOwnedClass[] {
  return responseDto.map((item, index) => ({
    classId: requiredString(item.classId, `items[${index}].classId`),
    className: requiredString(item.className, `items[${index}].className`),
    studentCount: requiredCount(item.studentCount, `items[${index}].studentCount`),
    imageUrl: typeof item.imageUrl === 'string' && item.imageUrl.trim() ? item.imageUrl : null,
    status: requiredStatus(item.status, `items[${index}].status`),
    tone: tones[index % tones.length],
  }));
}

export const teacherClassesService = {
  async getMine(filter: ClassStatusFilter = 'All'): Promise<TeacherOwnedClass[]> {
    const operationId = createOperationId('teacher-classes');
    const classStatus = filter === 'All' ? undefined : filter;
    logger.info('mine.started', { filter }, operationId);
    try {
      const response = await apiClient.get<readonly TeacherClassMineDto[]>(CLASS_ENDPOINTS.mine, {
        params: classStatus ? { status: classStatus } : undefined,
      });
      if (!Array.isArray(response.data)) throw new Error('Phản hồi danh sách lớp không hợp lệ.');
      const classes = normalizeTeacherClasses(response.data);
      logger.info('mine.succeeded', { filter, count: classes.length }, operationId);
      return classes;
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      logger.error('mine.failed', { filter, status }, operationId);
      throw error;
    }
  },
};
