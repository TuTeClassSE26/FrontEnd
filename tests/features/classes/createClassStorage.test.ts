import { describe, expect, it } from 'vitest';
import {
  clearCreateClassDraft,
  clearLastCreatedClass,
  createClassDraftStorageKey,
  lastCreatedClassStorageKey,
  readCreateClassDraft,
  readLastCreatedClass,
  saveCreateClassDraft,
  saveLastCreatedClass,
} from '../../../src/features/classes/utils/classStorage';

describe('Create Class sessionStorage', () => {
  it('lưu, khôi phục và xóa draft', () => {
    const draft = { className: 'Toán 9A', subjectId: 'mock-subject-math', description: 'Ôn tập' };
    saveCreateClassDraft(draft);
    expect(readCreateClassDraft()).toEqual(draft);
    clearCreateClassDraft();
    expect(readCreateClassDraft()).toBeNull();
  });

  it.each(['not-json', '{"className":1}', 'null'])('xóa draft hỏng thay vì làm lỗi trang: %s', (raw) => {
    window.sessionStorage.setItem(createClassDraftStorageKey, raw);
    expect(readCreateClassDraft()).toBeNull();
    expect(window.sessionStorage.getItem(createClassDraftStorageKey)).toBeNull();
  });

  it('lưu và xóa kết quả mock gần nhất', () => {
    const result = {
      classId: 'mock-1',
      className: 'Toán 9A',
      subjectId: 'mock-subject-math',
      subjectName: 'Toán',
      description: '',
      createdAt: '2026-08-11T00:00:00.000Z',
      status: 'mock' as const,
    };
    saveLastCreatedClass(result);
    expect(readLastCreatedClass()).toEqual(result);
    clearLastCreatedClass();
    expect(window.sessionStorage.getItem(lastCreatedClassStorageKey)).toBeNull();
  });
});
