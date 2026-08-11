import axios from 'axios';
import { API_BASE_URL } from '../../../shared/services/apiClient';
import type { BackendProblemDetails, UserProblemDetailsDto, UserProfile, UserProfileDto, UserSession, UserSessionDto } from '../types';
import { ProfileApiError } from '../types';

export function toProfileError(error: unknown, fallback = 'Không thể hoàn tất yêu cầu hồ sơ.'): ProfileApiError {
  if (error instanceof ProfileApiError) return error;
  if (error instanceof Error && !axios.isAxiosError(error)) return new ProfileApiError(error.message);
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data as (UserProblemDetailsDto & BackendProblemDetails) | undefined;
    const validationMessage = data?.errors ? Object.values(data.errors).flat().find(Boolean) : undefined;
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

export function normalizeProfile(profile: UserProfileDto): UserProfile {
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
