import { describe, expect, it } from 'vitest';
import { APP_ROUTES, postLoginPath } from '../../src/shared/constants/routes';

describe('postLoginPath', () => {
  it('giữ returnTo thuộc đúng Teacher role', () => {
    expect(postLoginPath('teacher', '/teacher/profile')).toBe('/teacher/profile');
  });

  it('loại returnTo Student khi Teacher vừa đăng nhập', () => {
    expect(postLoginPath('teacher', '/student/overview?classId=class-1')).toBe(APP_ROUTES.teacherProfile);
  });

  it('loại returnTo Teacher khi Student vừa đăng nhập', () => {
    expect(postLoginPath('student', '/teacher/profile')).toBe(APP_ROUTES.studentOverview);
  });

  it('cho phép Student quay lại join-class và chặn URL không an toàn', () => {
    expect(postLoginPath('student', '/join-class')).toBe('/join-class');
    expect(postLoginPath('student', '//external.example')).toBe(APP_ROUTES.studentOverview);
  });
});
