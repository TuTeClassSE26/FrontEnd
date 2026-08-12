function characterCount(value: string) {
  return Array.from(value).length;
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

export function validateConfirmPassword(password: string, confirmPassword: string): string | null {
  if (!confirmPassword) {
    return 'Vui lòng xác nhận mật khẩu.';
  }
  if (password !== confirmPassword) {
    return 'Mật khẩu xác nhận không khớp.';
  }
  return null;
}
