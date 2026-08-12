import { describe, expect, it } from 'vitest';
import {
  normalizeEmail,
  normalizeFullName,
  validateEmail,
  validateFullName,
} from '../../../src/features/auth/utils/authValidation';

describe('manual registration identity validation', () => {
  it('normalizes full names to NFC and collapses repeated spaces', () => {
    expect(normalizeFullName('  Nguye\u0302̃n   Văn   An  ')).toBe('Nguyễn Văn An');
  });

  it.each([
    'An',
    'Nguyễn Văn An',
    'Anne-Marie Smith',
    '李 明',
    'A'.repeat(50),
  ])('accepts a valid Unicode full name: %s', (value) => {
    expect(validateFullName(value)).toBeNull();
  });

  it.each([
    ['', 'bắt buộc'],
    ['A', '2 đến 50'],
    ['A'.repeat(51), '2 đến 50'],
    ['-Nguyễn An', 'chỉ được gồm chữ'],
    ['Nguyễn An-', 'chỉ được gồm chữ'],
    ['Nguyễn--An', 'chỉ được gồm chữ'],
    ["O'Connor", 'chỉ được gồm chữ'],
    ['Nguyễn "An"', 'chỉ được gồm chữ'],
    ['Nguyễn An2', 'chỉ được gồm chữ'],
    ['Nguyễn 😊', 'chỉ được gồm chữ'],
    ['<script>alert</script>', 'chỉ được gồm chữ'],
    ['Nguyễn\nAn', 'không được chứa xuống dòng'],
    ['Nguyễn\tAn', 'không được chứa xuống dòng'],
  ])('rejects invalid full name %j', (value, message) => {
    expect(validateFullName(value)).toContain(message);
  });

  it('normalizes email before validation', () => {
    expect(normalizeEmail('  Student+Class@Sub.Example.COM  ')).toBe('student+class@sub.example.com');
    expect(validateEmail('  Student+Class@Sub.Example.COM  ')).toBeNull();
  });

  it.each([
    '',
    'missing-at.example.com',
    'two@@example.com',
    '.student@example.com',
    'student.@example.com',
    'student..name@example.com',
    'student@-example.com',
    'student@example-.com',
    'student@example',
    'student@example.c',
    'student @example.com',
  ])('rejects malformed email %j', (value) => {
    expect(validateEmail(value)).not.toBeNull();
  });

  it('rejects email longer than 254 characters', () => {
    expect(validateEmail(`${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(61)}.com`))
      .toContain('254');
  });
});
