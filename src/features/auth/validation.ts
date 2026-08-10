import type { RegisterInput, RegistrationRole } from './types';

const fullNamePattern = /^\p{L}[\p{L}\p{M}]*(?:[ -]\p{L}[\p{L}\p{M}]*)*$/u;
const emailLocalPattern = /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?$/;
const emailDomainLabelPattern = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

function characterCount(value: string) {
  return Array.from(value).length;
}

export function normalizeFullName(value: string) {
  return value.normalize('NFC').trim().replace(/\s+/gu, ' ');
}

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function validateFullName(value: unknown): string | null {
  if (typeof value !== 'string' || normalizeFullName(value).length === 0) {
    return 'Họ và tên là bắt buộc.';
  }
  if (/[\p{Cc}\p{Cf}]|[^\S ]/u.test(value)) {
    return 'Họ và tên không được chứa xuống dòng, tab hoặc ký tự điều khiển.';
  }

  const normalized = normalizeFullName(value);
  const length = characterCount(normalized);
  if (length < 2 || length > 50) {
    return 'Họ và tên phải có từ 2 đến 50 ký tự.';
  }
  if (!fullNamePattern.test(normalized)) {
    return 'Họ và tên chỉ được gồm chữ, khoảng trắng và dấu gạch nối nằm giữa các phần tên.';
  }
  return null;
}

export function validateEmail(value: unknown): string | null {
  if (typeof value !== 'string' || normalizeEmail(value).length === 0) {
    return 'Email là bắt buộc.';
  }

  const normalized = normalizeEmail(value);
  if (characterCount(normalized) > 254) {
    return 'Email không được vượt quá 254 ký tự.';
  }
  if (/\s/u.test(normalized) || normalized.split('@').length !== 2) {
    return 'Email không đúng định dạng.';
  }

  const [local, domain] = normalized.split('@');
  if (!local || !domain || local.length > 64 || domain.length > 253) {
    return 'Email không đúng định dạng.';
  }
  if (local.includes('..') || !emailLocalPattern.test(local)) {
    return 'Email không đúng định dạng.';
  }

  const labels = domain.split('.');
  if (labels.length < 2 || labels.some((label) => !emailDomainLabelPattern.test(label))) {
    return 'Email không đúng định dạng.';
  }
  const topLevelDomain = labels.at(-1) ?? '';
  if (!/^[a-z]{2,63}$/i.test(topLevelDomain)) {
    return 'Email không đúng định dạng.';
  }
  return null;
}

export function validatePassword(value: unknown): string | null {
  if (typeof value !== 'string' || value.length === 0) {
    return 'Mật khẩu là bắt buộc.';
  }

  const length = characterCount(value);
  if (length < 8 || length > 100) {
    return 'Mật khẩu phải có từ 8 đến 100 ký tự.';
  }
  if (/[\s\p{Cc}\p{Cf}]/u.test(value)) {
    return 'Mật khẩu không được chứa khoảng trắng hoặc ký tự điều khiển.';
  }
  if (!/\p{Lu}/u.test(value)) {
    return 'Mật khẩu cần có ít nhất một chữ hoa.';
  }
  if (!/\p{Ll}/u.test(value)) {
    return 'Mật khẩu cần có ít nhất một chữ thường.';
  }
  if (!/\p{N}/u.test(value)) {
    return 'Mật khẩu cần có ít nhất một chữ số.';
  }
  if (!/[^\p{L}\p{N}\s]/u.test(value)) {
    return 'Mật khẩu cần có ít nhất một ký tự đặc biệt.';
  }
  return null;
}

export function validateOtp(otp: string): string | null {
  if (!otp || otp.trim().length === 0) {
    return 'Mã OTP là bắt buộc.';
  }
  const cleanOtp = otp.trim();
  if (!/^\d{6}$/.test(cleanOtp)) {
    return 'Mã OTP phải gồm đúng 6 chữ số.';
  }
  return null;
}

export function validateConfirmPassword(password: string, confirmPassword: string): string | null {
  if (!confirmPassword || confirmPassword.length === 0) {
    return 'Vui lòng xác nhận mật khẩu.';
  }
  if (password !== confirmPassword) {
    return 'Mật khẩu xác nhận không khớp.';
  }
  return null;
}

export function isRegistrationRole(value: unknown): value is RegistrationRole {
  return value === 'teacher' || value === 'student';
}

export function normalizeRegisterInput(input: RegisterInput): RegisterInput {
  return {
    ...input,
    fullName: normalizeFullName(input.fullName),
    email: normalizeEmail(input.email),
  };
}

export function validateRegisterInput(input: RegisterInput): string | null {
  return validateFullName(input.fullName)
    ?? validateEmail(input.email)
    ?? validatePassword(input.password)
    ?? (!isRegistrationRole(input.role) ? 'Vai trò đăng ký không hợp lệ.' : null)
    ?? (input.termsAccepted !== true ? 'Bạn cần đồng ý Điều khoản sử dụng và Chính sách bảo mật.' : null);
}
