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
  /**
   * The figure shown was drawn for an earlier version of the question: 'wording' = the edits since then do not
   * touch the figure, 'figure' = it no longer matches (reasons say why).
   */
  figureEdit?: {
    level: 'wording' | 'figure'
    reasons: string[]
    drawnForQuestionVersion: number
  } | null
  rawQuestion?: {
    stem?: string | null
    figureSource?: string | null
    /** The item written without its figure, prepared by the AI generator. */
    textFallbackStem?: string | null
  } | null
}
