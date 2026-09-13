export type ViolationType =
  | 'TAB_SWITCH'
  | 'WINDOW_BLUR'
  | 'FULLSCREEN_EXIT'
  | 'COPY_ATTEMPT'
  | 'PASTE_ATTEMPT'
  | 'CUT_ATTEMPT'
  | 'SCREENSHOT_ATTEMPT'
  | 'SCREEN_RECORD_ATTEMPT'

export type SessionStatus = 'ACTIVE' | 'SUBMITTED' | 'AUTO_SUBMITTED'

export type SubmitReason = 'STUDENT_SUBMIT' | 'TIME_EXPIRED' | 'ANTI_CHEAT_VIOLATION'

export type ViolationAction = 'WARNING' | 'SUBMITTED' | 'AUTO_SUBMITTED' | 'IGNORED'

export interface ViolationReportBody {
  type: ViolationType
  incidentId: string
  clientOccurredAt?: string
}

export interface ViolationResponse {
  violationCount: number
  limit: number | null
  counted: boolean
  countedViolationId: string | null
  action: ViolationAction
  sessionStatus: SessionStatus
  submitReason: SubmitReason | null
}

export interface ViolationEnvelope {
  version: number
  userId: string
  attemptId: string
  idempotencyKey: string
  body: ViolationReportBody
  createdAt: string
}
