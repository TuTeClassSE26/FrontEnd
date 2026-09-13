import type { ViolationType } from '../types/antiCheat.types'

export interface CoordinatedIncident {
  type: ViolationType
  incidentId: string
  clientOccurredAt: string
}

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

const FOCUS_EVENTS: Set<ViolationType> = new Set(['WINDOW_BLUR', 'TAB_SWITCH', 'FULLSCREEN_EXIT'])

export class AttemptIncidentCoordinator {
  private activeFocusIncidentId: string | null = null
  private activeFocusStartTime: number | null = null
  private readonly windowDurationMs: number

  constructor(windowDurationMs = 2000) {
    this.windowDurationMs = windowDurationMs
  }

  public registerSignal(type: ViolationType, now = Date.now()): CoordinatedIncident {
    const clientOccurredAt = new Date(now).toISOString()

    // Clipboard events are always independent
    if (!FOCUS_EVENTS.has(type)) {
      return {
        type,
        incidentId: generateUUID(),
        clientOccurredAt,
      }
    }

    // Focus events: check if within existing 2-second window
    if (
      this.activeFocusIncidentId &&
      this.activeFocusStartTime !== null &&
      now - this.activeFocusStartTime <= this.windowDurationMs
    ) {
      return {
        type,
        incidentId: this.activeFocusIncidentId,
        clientOccurredAt,
      }
    }

    // Start a new focus incident group
    this.activeFocusIncidentId = generateUUID()
    this.activeFocusStartTime = now

    return {
      type,
      incidentId: this.activeFocusIncidentId,
      clientOccurredAt,
    }
  }

  public resetFocusGroup(): void {
    this.activeFocusIncidentId = null
    this.activeFocusStartTime = null
  }
}
