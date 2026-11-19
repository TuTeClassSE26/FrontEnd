export interface VisualSelectionInput {
  questionVersion: number
  snapshotHash: string
  visualId: string
  visualVersion: number
  expectedOutputHash?: string | null
}
export interface VisualCandidate extends VisualSelectionInput {
  operationId: string
  status: string
  necessity: 'optional' | 'required' | null
  outputUrl: string | null
  outputHash?: string | null
  approvedByUserId: string | null
  approvedAt: string | null
  terminalOutcome?: unknown
}
export interface VisualReview {
  visual: {
    activeOperationId?: string | null
    generationStatus?: string
    canApprove: boolean
    canRegenerate: boolean
    canRemove: boolean
    canConfirmQuestion: boolean
    cannotRegenerateReason?: string | null
    approvedCandidate?: VisualCandidate | null
  }
  questionId: string
  questionVersion: number
  snapshotHash: string
  verificationStatus: string
  candidates: VisualCandidate[]
  snapshot?: {
    visualRole?: string | null
    figureSource?: string | null
  } | null
}
