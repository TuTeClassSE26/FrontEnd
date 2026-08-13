import { describe, expect, it } from 'vitest';
import { APP_ROUTES, postLoginNavigation, postLoginPath } from '../../src/shared/constants/routes';

describe('postLoginPath', () => {
  it('giữ returnTo thuộc đúng Teacher role', () => {
    expect(postLoginPath('teacher', '/teacher/profile')).toBe('/teacher/profile');
  });

  it('loại returnTo Student khi Teacher vừa đăng nhập', () => {
    expect(postLoginPath('teacher', '/student/overview?classId=class-1')).toBe(APP_ROUTES.teacherOverview);
  });

  it('loại returnTo Teacher khi Student vừa đăng nhập', () => {
    expect(postLoginPath('student', '/teacher/profile')).toBe(APP_ROUTES.studentOverview);
  });

  it('cho phép Student quay lại join-class và chặn URL không an toàn', () => {
    expect(postLoginPath('student', '/join-class')).toBe('/join-class');
    expect(postLoginPath('student', '//external.example')).toBe(APP_ROUTES.studentOverview);
  });
});

describe('first-login navigation', () => {
  it('prioritizes profile on a first Teacher or Student login', () => {
    expect(postLoginNavigation('teacher', '/teacher/students', true)).toEqual({ path: APP_ROUTES.teacherProfile, kind: 'profile' });
    expect(postLoginNavigation('student', '/student/overview?classId=class-1', true)).toEqual({ path: APP_ROUTES.studentProfile, kind: 'profile' });
  });

  it('uses a valid returnTo after the first login, otherwise the role dashboard', () => {
    expect(postLoginNavigation('teacher', '/teacher/students?classId=class-1', false)).toEqual({ path: '/teacher/students?classId=class-1', kind: 'returnTo' });
    expect(postLoginNavigation('teacher', null, false)).toEqual({ path: APP_ROUTES.teacherOverview, kind: 'dashboard' });
  });

  it('always sends Admin to the Admin dashboard', () => {
    expect(postLoginNavigation('admin', '/admin/users', true)).toEqual({ path: APP_ROUTES.adminDashboard, kind: 'dashboard' });
  });
});
