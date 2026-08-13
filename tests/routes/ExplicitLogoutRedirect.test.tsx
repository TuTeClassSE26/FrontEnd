import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthProvider } from '../../src/contexts/AuthContext';
import { RequireRole } from '../../src/routes/RouteGuards';
import { clearExplicitLogoutMarker, markExplicitLogout } from '../../src/services/authTokenStorage';
import { renderWithProviders } from '../test-utils/render';

function renderWorkspace(role: 'teacher' | 'student') {
  return renderWithProviders(
    <AuthProvider>
      <Routes>
        <Route path="/" element={<div>Landing page</div>} />
        <Route path={`/${role}/overview`} element={<RequireRole role={role}><div>Workspace</div></RequireRole>} />
        <Route path="/login" element={<div>Login page</div>} />
      </Routes>
    </AuthProvider>,
    { route: `/${role}/overview?classId=old-class` },
  );
}

afterEach(() => clearExplicitLogoutMarker());

describe('explicit logout redirect', () => {
  it.each(['teacher', 'student'] as const)('returns a logged-out %s workspace to clean home without its old classId', async (role) => {
    markExplicitLogout();
    renderWorkspace(role);

    expect(await screen.findByText('Landing page')).toBeInTheDocument();
  });

  it('keeps returnTo behavior for a guest who did not explicitly logout', async () => {
    renderWorkspace('teacher');

    expect(await screen.findByText('Login page')).toBeInTheDocument();
  });
});
