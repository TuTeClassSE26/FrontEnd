import { describe, expect, it } from 'vitest';
import { validateSessionDurationMinutes } from '../../../src/features/teaching/class-settings/utils/sessionDurationValidation';

describe('sessionDurationValidation', () => {
  it('chấp nhận thời lượng từ 15 đến 240 phút', () => {
    expect(validateSessionDurationMinutes(15)).toBeNull();
    expect(validateSessionDurationMinutes(90)).toBeNull();
    expect(validateSessionDurationMinutes(240)).toBeNull();
  });

  it('chặn thời lượng ngoài phạm vi trước khi gọi API', () => {
    expect(validateSessionDurationMinutes(10)).toMatch(/15.*240/);
    expect(validateSessionDurationMinutes(241)).toMatch(/15.*240/);
  });
});
