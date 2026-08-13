import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CreateClassFormValues, CreateClassOptions } from '../../../src/features/classes/types/create-class.types';
import {
  createEmptyClassForm,
  mapBackendValidationErrors,
  normalizeClassName,
  normalizeCreateClassForm,
  toGradeOptionValue,
  validateClassImage,
  validateClassImageContent,
  validateCreateClassForm,
} from '../../../src/features/classes/utils/classValidation';

function mockImageResult({ width = 800, height = 600, fails = false } = {}) {
  class MockImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    naturalWidth = width;
    naturalHeight = height;

    set src(_: string) {
      queueMicrotask(() => {
        if (fails) this.onerror?.();
        else this.onload?.();
      });
    }
  }
  vi.stubGlobal('Image', MockImage);
}

afterEach(() => vi.unstubAllGlobals());

const options: CreateClassOptions = {
  subjects: [{ subjectId: 'subject-1', subjectName: 'Toán' }],
  gradeLevels: [
    { value: 'Grade12', label: '12', displayLabel: 'Lớp 12' },
    { value: 'Other', label: 'Khác', displayLabel: 'Khác' },
  ],
};

const validForm: CreateClassFormValues = {
  ...createEmptyClassForm(),
  className: 'Toán 12A1',
  subjectId: 'subject-1',
  gradeLevel: 'Grade12',
  description: 'Ôn tập kiến thức.',
};

describe('Create Class validation', () => {
  it('chuẩn hóa Unicode NFC, khoảng trắng của tên và trim mô tả', () => {
    expect(normalizeClassName('  Toa\u0301n   12A1  ')).toBe('Toán 12A1');
    expect(normalizeCreateClassForm({ ...validForm, description: '  Dòng một\nDòng hai  ' }))
      .toMatchObject({ className: 'Toán 12A1', description: 'Dòng một\nDòng hai' });
  });

  it('bắt buộc tên và chặn quá 255 ký tự', () => {
    expect(validateCreateClassForm({ ...validForm, className: '' }, options).className)
      .toBe('Vui lòng nhập tên lớp.');
    expect(validateCreateClassForm({ ...validForm, className: 'A'.repeat(255) }, options).className)
      .toBeUndefined();
    expect(validateCreateClassForm({ ...validForm, className: 'A'.repeat(256) }, options).className)
      .toContain('255');
  });

  it('kiểm tra subject và grade hoàn toàn theo create-options', () => {
    expect(validateCreateClassForm({ ...validForm, subjectId: 'forged' }, options).subjectId).toContain('không hợp lệ');
    expect(validateCreateClassForm({ ...validForm, gradeLevel: '12' }, options).gradeLevel).toContain('không hợp lệ');
    expect(validateCreateClassForm({ ...validForm, gradeLevel: 'Other' }, options).gradeLevel).toBeUndefined();
    expect(toGradeOptionValue('12', options)).toBe('Grade12');
  });

  it('chấp nhận mô tả 2.000 ký tự và chặn 2.001 ký tự', () => {
    expect(validateCreateClassForm({ ...validForm, description: 'A'.repeat(2000) }, options).description).toBeUndefined();
    expect(validateCreateClassForm({ ...validForm, description: 'A'.repeat(2001) }, options).description).toContain('2.000');
  });

  it('chỉ nhận JPEG/PNG/WebP từ 10 KB đến 5 MB', () => {
    expect(validateClassImage(new File(['x'], 'class.gif', { type: 'image/gif' }))).toContain('JPG');
    expect(validateClassImage(new File(['x'], 'class.webp', { type: 'image/webp' }))).toContain('10 KB');
    expect(validateClassImage(new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'class.png', { type: 'image/png' })))
      .toContain('5 MB');
    expect(validateClassImage(new File([new Uint8Array(10 * 1024)], 'class.webp', { type: 'image/webp' }))).toBeUndefined();
  });

  it('chỉ nhận ảnh mà trình duyệt giải mã được', async () => {
    const validFile = new File([new Uint8Array(10 * 1024)], 'class.webp', { type: 'image/webp' });
    mockImageResult();
    await expect(validateClassImageContent(validFile)).resolves.toBeUndefined();

    mockImageResult({ fails: true });
    await expect(validateClassImageContent(validFile)).resolves.toContain('bị hỏng');
  });

  it('map field error không phân biệt PascalCase/camelCase', () => {
    expect(mapBackendValidationErrors({
      ClassName: ['Tên trùng'],
      subjectId: ['Môn sai'],
      'request.GradeLevel': ['Khối sai'],
    })).toEqual({ className: 'Tên trùng', subjectId: 'Môn sai', gradeLevel: 'Khối sai' });
  });
});
