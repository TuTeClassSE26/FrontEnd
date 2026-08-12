import { describe, expect, it } from 'vitest';
import {
  mockSubjects,
  normalizeClassName,
  normalizeCreateClassInput,
  validateCreateClassInput,
} from '../../../src/features/classes/utils/classValidation';

const validInput = {
  className: 'Toán 9A',
  subjectId: mockSubjects[0].id,
  description: 'Ôn tập kiến thức.',
};

describe('Create Class validation', () => {
  it('chuẩn hóa Unicode NFC, khoảng trắng của tên và trim mô tả', () => {
    expect(normalizeClassName('  Toa\u0301n   9A  ')).toBe('Toán 9A');
    expect(normalizeCreateClassInput({ ...validInput, description: '  Dòng một\nDòng hai  ' }))
      .toMatchObject({ className: 'Toán 9A', description: 'Dòng một\nDòng hai' });
  });

  it.each([
    ['', 'Vui lòng nhập tên lớp.'],
    ['A', 'Tên lớp phải có ít nhất 2 ký tự.'],
    ['A'.repeat(256), 'Tên lớp không được vượt quá 255 ký tự.'],
    ['Toán\n9A', 'Tên lớp không được chứa xuống dòng hoặc ký tự điều khiển.'],
    ['Toán\u00009A', 'Tên lớp không được chứa xuống dòng hoặc ký tự điều khiển.'],
  ])('chặn tên lớp không hợp lệ: %j', (className, expected) => {
    expect(validateCreateClassInput({ ...validInput, className }).className).toBe(expected);
  });

  it('chấp nhận đúng boundary 2/255 và chữ, số, dấu câu thông dụng', () => {
    expect(validateCreateClassInput({ ...validInput, className: '9A' }).className).toBeUndefined();
    expect(validateCreateClassInput({ ...validInput, className: 'A'.repeat(255) }).className).toBeUndefined();
    expect(validateCreateClassInput({ ...validInput, className: 'Toán 9A - Nâng cao (2026)' }).className).toBeUndefined();
  });

  it('chặn môn bị sửa ngoài danh sách mock', () => {
    expect(validateCreateClassInput({ ...validInput, subjectId: '' }).subjectId).toBe('Vui lòng chọn môn học.');
    expect(validateCreateClassInput({ ...validInput, subjectId: 'forged-id' }).subjectId)
      .toBe('Môn học không hợp lệ. Vui lòng chọn lại.');
  });

  it('chấp nhận mô tả 1.000 ký tự và chặn 1.001 ký tự', () => {
    expect(validateCreateClassInput({ ...validInput, description: 'A'.repeat(1000) }).description).toBeUndefined();
    expect(validateCreateClassInput({ ...validInput, description: 'A'.repeat(1001) }).description)
      .toBe('Mô tả không được vượt quá 1.000 ký tự.');
  });
});
