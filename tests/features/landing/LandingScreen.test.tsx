import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LandingPage } from '../../../src/pages/public/LandingPage';
import { renderWithProviders } from '../../test-utils/render';

class IntersectionObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

describe('LandingScreen', () => {
  it('delegates section navigation to the landing flow hook', () => {
    vi.stubGlobal('IntersectionObserver', IntersectionObserverMock);
    const showcase = document.createElement('div');
    showcase.id = 's-showcase';
    document.body.appendChild(showcase);
    const scrollIntoView = vi.fn();
    showcase.scrollIntoView = scrollIntoView;

    renderWithProviders(<LandingPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Xem demo' }));
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    showcase.remove();
  });
});
