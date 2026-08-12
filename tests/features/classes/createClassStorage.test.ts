import { describe, expect, it } from 'vitest';
import type { CreateClassFormValues, CreatedClass } from '../../../src/features/classes/types/create-class.types';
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
import { createEmptyClassForm } from '../../../src/features/classes/utils/classValidation';

const form: CreateClassFormValues = {
  ...createEmptyClassForm(),
  className: 'Toán 12A1',
  imageFile: new File(['image'], 'class.webp', { type: 'image/webp' }),
  uploadedImageUrl: '/uploads/classes/class.webp',
  subjectId: 'subject-1',
  gradeLevel: 'Grade12',
  description: 'Ôn tập',
};

const created: CreatedClass = {
  classId: 'class-1',
  className: 'Toán 12A1',
  imageUrl: '/uploads/classes/class.webp',
  subject: { subjectId: 'subject-1', subjectName: 'Toán' },
  gradeLevel: '12',
  description: 'Ôn tập',
  status: 'Active',
  settings: {
    requireStudentApproval: false,
    allowStudentLeave: true,
    allowStudentViewGrades: false,
    allowFeedActivity: true,
  },
  createdAt: '2026-08-12T07:00:00.000Z',
};

describe('Create Class session storage', () => {
  it('lưu step, form và uploaded URL nhưng không lưu File', () => {
    saveCreateClassDraft(form, 2);
    expect(readCreateClassDraft()).toEqual({
      step: 2,
      values: expect.objectContaining({
        className: 'Toán 12A1',
        uploadedImageUrl: '/uploads/classes/class.webp',
      }),
    });
    expect(window.sessionStorage.getItem(createClassDraftStorageKey)).not.toContain('imageFile');
    clearCreateClassDraft();
    expect(readCreateClassDraft()).toBeNull();
  });

  it.each(['not-json', '{"step":2}', 'null'])('xóa draft hỏng thay vì làm lỗi trang: %s', (raw) => {
    window.sessionStorage.setItem(createClassDraftStorageKey, raw);
    expect(readCreateClassDraft()).toBeNull();
    expect(window.sessionStorage.getItem(createClassDraftStorageKey)).toBeNull();
  });

  it('lưu, khôi phục và xóa kết quả Backend gần nhất', () => {
    saveLastCreatedClass(created);
    expect(readLastCreatedClass()).toEqual(created);
    clearLastCreatedClass();
    expect(window.sessionStorage.getItem(lastCreatedClassStorageKey)).toBeNull();
  });

  it('xóa success bị thiếu runtime field bắt buộc', () => {
    window.sessionStorage.setItem(lastCreatedClassStorageKey, JSON.stringify({ ...created, settings: null }));
    expect(readLastCreatedClass()).toBeNull();
  });
});
