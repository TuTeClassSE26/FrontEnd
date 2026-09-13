import { useQuery } from '@tanstack/react-query'
import { getTeacherAntiCheatReport, getTeacherAttemptViolations } from '../../api/teacherAntiCheat.api'
import { teacherAntiCheatKeys } from '../submissionQueryKeys'
export function useTeacherAntiCheatReport(assignmentId: string, page: number) {
  return useQuery({ queryKey: teacherAntiCheatKeys.report(assignmentId, page),
    queryFn: () => getTeacherAntiCheatReport(assignmentId, page), enabled: Boolean(assignmentId), retry: false })
}
export function useTeacherAttemptViolations(assignmentId: string, attemptId: string, page: number) {
  return useQuery({ queryKey: teacherAntiCheatKeys.history(assignmentId, attemptId, page),
    queryFn: () => getTeacherAttemptViolations(assignmentId, attemptId, page), enabled: Boolean(assignmentId && attemptId), retry: false })
}
