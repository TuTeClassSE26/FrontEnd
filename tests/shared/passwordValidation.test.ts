import { describe, expect, it } from 'vitest';
import { validateConfirmPassword, validatePassword } from '../../src/utils/passwordValidation';

describe('shared password validation', () => {
  it.each([
    "Abcdef1'",
    'Abcde1"x',
    'Mậtkhẩu1!',
    `${'A'.repeat(97)}a1!`,
  ])('accepts strong password including quotes: %j', (value) => {
    expect(validatePassword(value)).toBeNull();
  });

  it.each([
    ['', 'bắt buộc'],
    ['Ab1!', '8 đến 100'],
    [`${'A'.repeat(98)}a1!`, '8 đến 100'],
    ['abcdef1!', 'chữ hoa'],
    ['ABCDEF1!', 'chữ thường'],
    ['Abcdefg!', 'chữ số'],
    ['Abcdefg1', 'ký tự đặc biệt'],
    ['Abc def1!', 'khoảng trắng'],
    ['Abc\ndef1!', 'khoảng trắng'],
  ])('rejects invalid password without transforming it', (value, message) => {
    expect(validatePassword(value)).toContain(message);
  });

  it('accepts a matching confirmation', () => {
    expect(validateConfirmPassword('Abcdef1!', 'Abcdef1!')).toBeNull();
  });

  it.each([
    ['', 'xác nhận mật khẩu'],
    ['Different1!', 'không khớp'],
  ])('rejects invalid confirmation %j', (confirmation, message) => {
    expect(validateConfirmPassword('Abcdef1!', confirmation)).toContain(message);
  });
});
