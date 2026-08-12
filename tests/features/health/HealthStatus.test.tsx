import { http, HttpResponse } from 'msw';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HealthPage } from '../../../src/pages/public/HealthPage';
import { server } from '../../mocks/server';
import { renderWithProviders } from '../../test-utils/render';

describe('HealthStatus', () => {
  it('renders the health response returned by the service', async () => {
    server.use(http.get('http://localhost:8080/api/Health/ping', () => HttpResponse.json({
      message: 'API is healthy', timestampUtc: '2026-08-11T00:00:00Z',
    })));
    renderWithProviders(<HealthPage />);
    expect(await screen.findByText('API is healthy')).toBeInTheDocument();
  });
});
