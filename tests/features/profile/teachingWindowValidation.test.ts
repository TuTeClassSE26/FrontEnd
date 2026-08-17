import { describe, expect, it } from 'vitest';
import { validateTeachingWindow } from '../../../src/features/profile/utils/teachingWindowValidation';

describe('teachingWindowValidation', () => {
  it('chấp nhận khung giờ cùng ngày hợp lệ', () => {
    expect(validateTeachingWindow({ start: '07:00', end: '21:00' })).toBeNull();
  });

  it('chặn khung giờ kết thúc không sau giờ bắt đầu', () => {
    expect(validateTeachingWindow({ start: '09:00', end: '09:00' })).toMatch(/kết thúc/i);
    expect(validateTeachingWindow({ start: '20:00', end: '08:00' })).toMatch(/kết thúc/i);
  });
});
