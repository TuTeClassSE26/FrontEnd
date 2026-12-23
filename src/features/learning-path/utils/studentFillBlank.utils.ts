import type { FillBlankRowTheme } from '../types/studentLearningPath.types'

export interface RowThemeStyle {
  rowBg: string
  rowBorder: string
  badgeBg: string
}

export const ROW_THEME_STYLES: Record<FillBlankRowTheme, RowThemeStyle> = {
  orange: {
    rowBg: '#fff3e2',
    rowBorder: '#fde2c4',
    badgeBg: '#f97316',
  },
  blue: {
    rowBg: '#e8f3ff',
    rowBorder: '#cfe4ff',
    badgeBg: '#2563eb',
  },
  green: {
    rowBg: '#e8f8ef',
    rowBorder: '#c6f0d8',
    badgeBg: '#10b981',
  },
  purple: {
    rowBg: '#f2ecff',
    rowBorder: '#dfd3ff',
    badgeBg: '#8b5cf6',
  },
  red: {
    rowBg: '#ffebeb',
    rowBorder: '#ffd4d4',
    badgeBg: '#ef4444',
  },
}

export function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

/**
 * Normalize math formula input so typing "a2", "a^2", "a - b" matches "a²", "a – b"
 */
export function normalizeMathInput(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[-−–—]/g, '-')
    .replace(/\^2/g, '²')
    .replace(/\^3/g, '³')
    .replace(/a2/g, 'a²')
    .replace(/b2/g, 'b²')
    .replace(/a3/g, 'a³')
    .replace(/b3/g, 'b³')
}

/**
 * Pretty-format typed math input in real time (e.g. a^2 -> a², a^3 -> a³)
 */
export function prettyFormatTypedMath(raw: string): string {
  return raw
    .replace(/\^2/g, '²')
    .replace(/\^3/g, '³')
    .replace(/([ab])2\b/gi, '$1²')
    .replace(/([ab])3\b/gi, '$1³')
    .replace(/3a2b/gi, '3a²b')
    .replace(/3ab2/gi, '3ab²')
}

export function isBlankAnswerCorrect(
  value: string,
  expected: string,
  accepted: string[],
): boolean {
  const normVal = normalizeMathInput(value)
  if (!normVal) return false
  const candidates = [expected, ...accepted].map(normalizeMathInput)
  return candidates.includes(normVal)
}

