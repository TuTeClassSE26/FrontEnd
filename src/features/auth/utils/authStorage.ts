import type { PendingPasswordResetContext } from '../types/models/password-recovery.models';
import type { PendingVerificationContext } from '../types/models/verification.models';
import { normalizeEmail, validateEmail } from './authValidation';

const pendingVerificationKey = 'tuteclass.email.pending.current';
const pendingPasswordResetKey = 'tuteclass.password-reset.pending.current';

function writeSessionValue(key: string, value: unknown | null) {
  try {
    if (value === null) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in hardened/private browser contexts.
  }
}

export function setPendingVerificationContext(context: PendingVerificationContext | null) {
  writeSessionValue(pendingVerificationKey, context);
}

export function getPendingVerificationContext(): PendingVerificationContext | null {
  try {
    const value = window.sessionStorage.getItem(pendingVerificationKey);
    if (!value) return null;
    const parsed = JSON.parse(value) as Partial<PendingVerificationContext>;
    if (typeof parsed.email !== 'string' || validateEmail(parsed.email)) return null;
    if (typeof parsed.resendAvailableAt !== 'string' || Number.isNaN(Date.parse(parsed.resendAvailableAt))) return null;
    return {
      email: normalizeEmail(parsed.email),
      resendAvailableAt: parsed.resendAvailableAt,
      emailVerificationExpiresAt: typeof parsed.emailVerificationExpiresAt === 'string'
        && !Number.isNaN(Date.parse(parsed.emailVerificationExpiresAt))
        ? parsed.emailVerificationExpiresAt
        : undefined,
      deliveryWarning: typeof parsed.deliveryWarning === 'string' ? parsed.deliveryWarning : undefined,
    };
  } catch {
    return null;
  }
}

export function clearPendingVerificationContext() {
  setPendingVerificationContext(null);
}

export function setPendingPasswordResetContext(context: PendingPasswordResetContext | null) {
  writeSessionValue(pendingPasswordResetKey, context);
}

export function getPendingPasswordResetContext(): PendingPasswordResetContext | null {
  try {
    const value = window.sessionStorage.getItem(pendingPasswordResetKey);
    if (!value) return null;
    const parsed = JSON.parse(value) as Partial<PendingPasswordResetContext>;
    if (typeof parsed.email !== 'string' || validateEmail(parsed.email)) return null;
    if (typeof parsed.otpExpiresAt !== 'string' || Number.isNaN(Date.parse(parsed.otpExpiresAt))) return null;
    if (typeof parsed.resendAvailableAt !== 'string' || Number.isNaN(Date.parse(parsed.resendAvailableAt))) return null;
    return {
      email: normalizeEmail(parsed.email),
      otpExpiresAt: parsed.otpExpiresAt,
      resendAvailableAt: parsed.resendAvailableAt,
    };
  } catch {
    return null;
  }
}

export function clearPendingPasswordResetContext() {
  setPendingPasswordResetContext(null);
}
