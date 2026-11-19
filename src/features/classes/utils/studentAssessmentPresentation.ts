import dayjs from 'dayjs';
import type {
  AcademicLevel,
  AttentionReason,
  ScoreTrend,
  ThinkingLevel,
} from '@/features/classes/types/studentAssessment.types';
import { getScheduleLocalDateIso } from '@/features/schedules/utils/scheduleDateTime.utils';

const ACADEMIC_LEVEL_LABEL: Record<AcademicLevel, string> = {
  Excellent: 'Xuất sắc',
  Good: 'Giỏi',
  Fair: 'Khá',
  Average: 'Trung bình',
  Weak: 'Kém',
};

const TREND_LABEL: Record<ScoreTrend, string> = {
  Up: 'Tăng',
  Down: 'Giảm',
  Stable: 'Ổn định',
  Insufficient: 'Chưa đủ dữ liệu',
};

const ATTENTION_LABEL: Record<AttentionReason, string> = {
  LowAcademic: 'Học lực thấp',
  FrequentAbsence: 'Nghỉ học nhiều',
};

const THINKING_LEVEL_LABEL: Record<ThinkingLevel, string> = {
  Remember: 'Nhận biết',
  Understand: 'Thông hiểu',
  Apply: 'Vận dụng',
};

export function formatAssessmentScore(score?: number | null): string {
  if (score == null || Number.isNaN(score)) return '—';
  return score.toLocaleString('vi-VN', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

export function formatCorrectRate(rate?: number | null): string {
  if (rate == null || Number.isNaN(rate)) return '—';
  const percent = rate * 100;
  return `${percent.toLocaleString('vi-VN', { maximumFractionDigits: 0 })}%`;
}

export function formatAssessmentDate(iso: string): string {
  return dayjs(iso).format('DD/MM/YYYY');
}

export function formatAssessmentDateShort(iso: string): string {
  return dayjs(iso).format('DD/MM');
}

export function labelAcademicLevel(level: AcademicLevel | null | undefined): string {
  if (!level) return '—';
  return ACADEMIC_LEVEL_LABEL[level] ?? level;
}

export function labelScoreTrend(trend: ScoreTrend): string {
  return TREND_LABEL[trend] ?? trend;
}

export function labelAttentionReason(reason: AttentionReason): string {
  return ATTENTION_LABEL[reason] ?? reason;
}

export function labelThinkingLevel(level: ThinkingLevel): string {
  return THINKING_LEVEL_LABEL[level] ?? level;
}

export function academicLevelCssModifier(level: AcademicLevel | null | undefined): string {
  if (!level) return '';
  return level.toLowerCase();
}

/** Date range for overview API: joinedAt → today in Vietnam civil calendar. */
export function buildStudentOverviewDateRange(joinedAt: string): { from: string; to: string } {
  const from = getScheduleLocalDateIso(joinedAt) ?? dayjs(joinedAt).format('YYYY-MM-DD');
  const to = getScheduleLocalDateIso(new Date().toISOString()) ?? dayjs().format('YYYY-MM-DD');
  return { from, to };
}

export function formatScoreDelta(delta: number | null | undefined): string | null {
  if (delta == null || Number.isNaN(delta)) return null;
  const formatted = formatAssessmentScore(Math.abs(delta));
  if (delta > 0) return `+${formatted}`;
  if (delta < 0) return `-${formatted}`;
  return formatted;
}
