import { afterEach, describe, expect, it, vi } from 'vitest';
import { createClass } from '../../../src/features/classes/services/classesApi';

const input = {
  className: '  Toán   9A ',
  subjectId: 'mock-subject-math',
  description: '  Ôn tập  ',
};

describe('Create Class mock service', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.stubEnv('VITE_CLASS_MODE', 'mock');
  });

  it('chờ 800 ms và trả kết quả chuẩn hóa mà không gọi fetch', async () => {
    vi.useFakeTimers();
    const fetchSpy = vi.spyOn(window, 'fetch');
    const promise = createClass(input);
    await vi.advanceTimersByTimeAsync(799);
    let settled = false;
    void promise.finally(() => { settled = true; });
    await Promise.resolve();
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await expect(promise).resolves.toMatchObject({
      className: 'Toán 9A',
      subjectName: 'Toán',
      description: 'Ôn tập',
      status: 'mock',
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it.each([
    ['duplicate', 'DUPLICATE_CLASS_NAME'],
    ['network', 'NETWORK_ERROR'],
  ] as const)('mô phỏng kịch bản %s', async (scenario, code) => {
    vi.useFakeTimers();
    const promise = createClass(input, scenario);
    const assertion = expect(promise).rejects.toMatchObject({ code });
    await vi.advanceTimersByTimeAsync(800);
    await assertion;
  });

  it('validate lại dữ liệu bị sửa bằng DevTools trước khi mock', async () => {
    await expect(createClass({ ...input, subjectId: 'forged' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
  });

  it('không gửi request giả định khi bật API mode', async () => {
    vi.stubEnv('VITE_CLASS_MODE', 'api');
    const fetchSpy = vi.spyOn(window, 'fetch');
    await expect(createClass(input)).rejects.toMatchObject({ code: 'CLASS_API_UNAVAILABLE' });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
