import { CreateClassError } from '../types/errors';
import type { CreateClassInput, MockCreatedClass, MockCreateClassScenario } from '../types/create-class.types';
import {
  hasCreateClassValidationErrors,
  mockSubjects,
  normalizeCreateClassInput,
  validateCreateClassInput,
} from '../utils/classValidation';

const mockDelayMs = 800;

export function isMockClassMode() {
  return (import.meta.env.VITE_CLASS_MODE ?? 'mock').toLowerCase() === 'mock';
}

function createMockId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `mock-class-${Date.now()}`;
}

export async function createClass(
  input: CreateClassInput,
  scenario: MockCreateClassScenario = 'success',
): Promise<MockCreatedClass> {
  if (!isMockClassMode()) {
    throw new CreateClassError(
      'CLASS_API_UNAVAILABLE',
      'Backend chưa cung cấp contract Create Class nên FE chưa gửi request.',
    );
  }

  const normalized = normalizeCreateClassInput(input);
  const errors = validateCreateClassInput(normalized);
  if (hasCreateClassValidationErrors(errors)) {
    throw new CreateClassError('VALIDATION_ERROR', 'Dữ liệu tạo lớp không hợp lệ.');
  }

  await new Promise((resolve) => window.setTimeout(resolve, mockDelayMs));

  if (scenario === 'duplicate') {
    throw new CreateClassError('DUPLICATE_CLASS_NAME', 'Tên lớp đã tồn tại.');
  }
  if (scenario === 'network') {
    throw new CreateClassError('NETWORK_ERROR', 'Không thể kết nối dịch vụ. Vui lòng thử lại.');
  }

  const subject = mockSubjects.find((item) => item.id === normalized.subjectId);
  if (!subject) {
    throw new CreateClassError('VALIDATION_ERROR', 'Môn học không hợp lệ.');
  }

  return {
    ...normalized,
    classId: createMockId(),
    subjectName: subject.name,
    createdAt: new Date().toISOString(),
    status: 'mock',
  };
}
