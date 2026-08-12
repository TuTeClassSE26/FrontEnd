import type { CreateClassInput, MockCreatedClass } from '../types/create-class.types';

export const createClassDraftStorageKey = 'tuteclass.classes.create.draft';
export const lastCreatedClassStorageKey = 'tuteclass.classes.mock.last-created';

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isCreateClassInput(value: unknown): value is CreateClassInput {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<CreateClassInput>;
  return isString(item.className) && isString(item.subjectId) && isString(item.description);
}

function isMockCreatedClass(value: unknown): value is MockCreatedClass {
  if (!isCreateClassInput(value)) return false;
  const item = value as Partial<MockCreatedClass>;
  return isString(item.classId)
    && isString(item.subjectName)
    && isString(item.createdAt)
    && item.status === 'mock';
}

function readJson<T>(key: string, guard: (value: unknown) => value is T): T | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (guard(parsed)) return parsed;
  } catch {
    // Dữ liệu hỏng không được làm trang bị lỗi.
  }
  window.sessionStorage.removeItem(key);
  return null;
}

export function readCreateClassDraft() {
  return readJson(createClassDraftStorageKey, isCreateClassInput);
}

export function saveCreateClassDraft(input: CreateClassInput) {
  window.sessionStorage.setItem(createClassDraftStorageKey, JSON.stringify(input));
}

export function clearCreateClassDraft() {
  window.sessionStorage.removeItem(createClassDraftStorageKey);
}

export function readLastCreatedClass() {
  return readJson(lastCreatedClassStorageKey, isMockCreatedClass);
}

export function saveLastCreatedClass(createdClass: MockCreatedClass) {
  window.sessionStorage.setItem(lastCreatedClassStorageKey, JSON.stringify(createdClass));
}

export function clearLastCreatedClass() {
  window.sessionStorage.removeItem(lastCreatedClassStorageKey);
}
