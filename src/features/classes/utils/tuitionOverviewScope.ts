import dayjs from 'dayjs'
import type { TuitionOverviewScope } from '@/features/tuition'

type Session = { classId: string; status?: string | null; startDateTime: string }

function billableSessions(sessions: Session[] | undefined, classId: string) {
  return (sessions ?? []).filter(session => session.classId === classId && session.status !== 'Cancelled')
}

export function buildTuitionOverviewScope(
  feeType: string | undefined,
  classId: string,
  periodStart: string,
  periodEnd: string,
  cycleSessions: number,
  monthlySessions: Session[] | undefined,
  perSessionSessions: Session[] | undefined,
  monthlyReady: boolean,
  perSessionReady: boolean,
): TuitionOverviewScope | undefined {
  if (feeType === 'Monthly') {
    return {
      periodStart: periodStart || null,
      periodEnd: periodEnd || null,
      scheduledSessions: monthlyReady ? billableSessions(monthlySessions, classId).length : undefined,
    }
  }
  if (feeType !== 'PerSession' || !periodStart) return undefined
  const start = dayjs(periodStart)
  const ordered = billableSessions(perSessionSessions, classId)
    .filter(session => start.isValid() && !dayjs(session.startDateTime).isBefore(start, 'day'))
    .sort((left, right) => left.startDateTime.localeCompare(right.startDateTime))
  const endSession = perSessionReady ? ordered[Math.max(cycleSessions, 1) - 1] : undefined
  return {
    periodStart,
    periodEnd: endSession ? dayjs(endSession.startDateTime).format('YYYY-MM-DD') : null,
  }
}
