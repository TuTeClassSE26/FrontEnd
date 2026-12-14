import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { message, notification } from 'antd';
import { afterEach, vi } from 'vitest';

// mathpix-markdown is heavy: the tests that render math load it themselves (tests/support/mathpix.ts).

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

vi.stubGlobal('ResizeObserver', ResizeObserverMock);

Object.defineProperty(Range.prototype, 'getClientRects', { configurable: true, value: () => [new DOMRect()] });
Object.defineProperty(Range.prototype, 'getBoundingClientRect', { configurable: true, value: () => new DOMRect() });

// antd's static message/notification toasts live in their own React root, which cleanup() does not
// unmount. Their 3s auto-close would otherwise update React after the file finished; if jsdom is
// already torn down by then, React throws "window is not defined" and the whole run fails.
async function drainScheduler(rounds = 3) {
  for (let i = 0; i < rounds; i += 1) {
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    await new Promise<void>((resolve) => setImmediate(resolve));
  }
}

afterEach(async () => {
  cleanup();
  message.destroy();
  notification.destroy();
  // A file that leaves fake timers on would never resolve the drain: skip it there.
  if (!vi.isFakeTimers()) await drainScheduler();
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});
