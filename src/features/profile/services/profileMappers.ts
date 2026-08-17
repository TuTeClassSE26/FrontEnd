import axios from 'axios';
import { API_BASE_URL } from '../../../services/apiClient';
import { ProfileApiError, type UserProblemDetailsDto } from '../types/errors';
import type { UserProfile, UserProfileDto } from '../types/profile.types';
import type { TeachingWindow } from '../types/teaching-window.types';
import type { UserSession, UserSessionDto } from '../types/sessions.types';

function firstValidationMessage(data: UserProblemDetailsDto | undefined) {
  const errors = data?.errors;
  if (!errors || typeof errors !== 'object' || Array.isArray(errors)) return undefined;

  for (const value of Object.values(errors)) {
    if (!Array.isArray(value)) continue;
    const message = value.find((item): item is string => typeof item === 'string' && item.length > 0);
    if (message) return message;
  }
  return undefined;
}

export function toProfileError(error: unknown, fallback = 'Không thể hoàn tất yêu cầu hồ sơ.'): ProfileApiError {
  if (error instanceof ProfileApiError) return error;
  if (error instanceof Error && !axios.isAxiosError(error)) return new ProfileApiError(error.message);
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data as UserProblemDetailsDto | undefined;
    const validationMessage = firstValidationMessage(data);
    return new ProfileApiError(validationMessage ?? data?.title ?? fallback, status);
  }
  return new ProfileApiError(fallback);
}

export async function withProfileError<T>(action: () => Promise<T>, fallback: string): Promise<T> {
  try { return await action(); } catch (error) { throw toProfileError(error, fallback); }
}

export function absoluteApiUrl(value: string) {
  if (!value || /^https?:\/\//i.test(value) || value.startsWith('data:') || value.startsWith('blob:')) return value;
  return `${API_BASE_URL.replace(/\/$/, '')}/${value.replace(/^\//, '')}`;
}

export function requiredString(value: string | null | undefined, field: string) {
  if (typeof value !== 'string' || !value.trim()) throw new ProfileApiError(`Phản hồi máy chủ thiếu trường ${field}.`);
  return value;
}

function normalizeTeachingWindow(value: unknown): TeachingWindow | null | undefined {
  if (value === undefined || value === null) return value;
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw new ProfileApiError('Phản hồi máy chủ có khung giờ dạy không hợp lệ.');
  }
  const record = value as Record<string, unknown>;
  const start = record.start;
  const end = record.end;
  if (typeof start !== 'string' || typeof end !== 'string') {
    throw new ProfileApiError('Phản hồi máy chủ có khung giờ dạy không hợp lệ.');
  }
  const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;
  if (!validTime.test(start) || !validTime.test(end)) {
    throw new ProfileApiError('Phản hồi máy chủ có khung giờ dạy không hợp lệ.');
  }
  // API có thể trả HH:mm:ss; UI TimePicker chỉ cần HH:mm.
  return { start: start.slice(0, 5), end: end.slice(0, 5) };
}

export function normalizeProfile(profile: UserProfileDto): UserProfile {
  const profileWithTeachingWindow = profile as UserProfileDto & { teachingWindow?: unknown };
  return {
    userId: requiredString(profile.userId, 'userId'),
    fullName: requiredString(profile.fullName, 'fullName'),
    email: requiredString(profile.email, 'email'),
    roleName: requiredString(profile.roleName, 'roleName'),
    provider: requiredString(profile.provider, 'provider'),
    emailVerified: profile.emailVerified === true,
    phone: profile.phone,
    avatarUrl: profile.avatarUrl ? absoluteApiUrl(profile.avatarUrl) : undefined,
    teacherBank: profile.teacherBank ? {
      bankAccountNumber: profile.teacherBank.bankAccountNumber ?? null,
      bankName: profile.teacherBank.bankName ?? null,
      bankAccountHolderName: profile.teacherBank.bankAccountHolderName ?? null,
    } : profile.teacherBank,
    teachingWindow: normalizeTeachingWindow(profileWithTeachingWindow.teachingWindow),
    studentProfile: profile.studentProfile,
  };
}

export function mapSession(session: UserSessionDto): UserSession {
  return {
    sessionId: requiredString(session.sessionId, 'sessionId'),
    createdAt: requiredString(session.createdAt, 'createdAt'),
    expiresAt: requiredString(session.expiresAt, 'expiresAt'),
    createdByIp: session.createdByIp ?? null,
    isCurrent: session.isCurrent === true,
  };
}

export function toUtcDateTime(value?: string) {
  if (!value) return value;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00.000Z` : value;
}
