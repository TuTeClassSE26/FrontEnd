import type { CreateClassInput, MockSubject } from '../types';

export const mockSubjects: readonly MockSubject[] = [
  { id: 'mock-subject-math', name: 'Toán' },
  { id: 'mock-subject-literature', name: 'Ngữ văn' },
  { id: 'mock-subject-english', name: 'Tiếng Anh' },
  { id: 'mock-subject-physics', name: 'Vật lý' },
  { id: 'mock-subject-chemistry', name: 'Hóa học' },
  { id: 'mock-subject-biology', name: 'Sinh học' },
] as const;

const classNameControlPattern = /[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}]/u;

export interface CreateClassValidationErrors {
  className?: string;
  subjectId?: string;
  description?: string;
}

export function normalizeClassName(value: string) {
  return value.normalize('NFC').trim().replace(/[\t ]+/g, ' ');
}

export function normalizeDescription(value: string) {
  return value.normalize('NFC').trim();
}

export function normalizeCreateClassInput(input: CreateClassInput): CreateClassInput {
  return {
    className: normalizeClassName(input.className),
    subjectId: input.subjectId.trim(),
    description: normalizeDescription(input.description),
  };
}

export function validateCreateClassInput(
  input: CreateClassInput,
  subjects: readonly MockSubject[] = mockSubjects,
): CreateClassValidationErrors {
  const normalized = normalizeCreateClassInput(input);
  const errors: CreateClassValidationErrors = {};

  if (!normalized.className) {
    errors.className = 'Vui lòng nhập tên lớp.';
  } else if (/[\r\n]/.test(input.className) || classNameControlPattern.test(input.className)) {
    errors.className = 'Tên lớp không được chứa xuống dòng hoặc ký tự điều khiển.';
  } else if (Array.from(normalized.className).length < 2) {
    errors.className = 'Tên lớp phải có ít nhất 2 ký tự.';
  } else if (Array.from(normalized.className).length > 255) {
    errors.className = 'Tên lớp không được vượt quá 255 ký tự.';
  }

  if (!normalized.subjectId) {
    errors.subjectId = 'Vui lòng chọn môn học.';
  } else if (!subjects.some((subject) => subject.id === normalized.subjectId)) {
    errors.subjectId = 'Môn học không hợp lệ. Vui lòng chọn lại.';
  }

  if (Array.from(normalized.description).length > 1000) {
    errors.description = 'Mô tả không được vượt quá 1.000 ký tự.';
  }

  return errors;
}

export function hasCreateClassValidationErrors(errors: CreateClassValidationErrors) {
  return Object.values(errors).some(Boolean);
}
