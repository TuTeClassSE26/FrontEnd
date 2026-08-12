export function validateClassId(classId?: string | null): boolean {
  if (!classId) return false;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(classId.trim());
}

export function sanitizeClassId(classId?: string | null): string | undefined {
  if (!classId) return undefined;
  const trimmed = classId.trim();
  return validateClassId(trimmed) ? trimmed : undefined;
}
