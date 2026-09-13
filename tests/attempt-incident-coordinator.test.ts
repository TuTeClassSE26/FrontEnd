import { describe, expect, it } from 'vitest'
import { AttemptIncidentCoordinator } from '@/features/submissions/services/attemptIncidentCoordinator'

describe('AttemptIncidentCoordinator', () => {
  it('groups focus loss events (WINDOW_BLUR, TAB_SWITCH, FULLSCREEN_EXIT) within 2s under same incidentId', () => {
    const coordinator = new AttemptIncidentCoordinator(2000)
    const baseTime = 100000

    const e1 = coordinator.registerSignal('WINDOW_BLUR', baseTime)
    const e2 = coordinator.registerSignal('TAB_SWITCH', baseTime + 500)
    const e3 = coordinator.registerSignal('FULLSCREEN_EXIT', baseTime + 1500)

    expect(e1.incidentId).toBeTruthy()
    expect(e2.incidentId).toBe(e1.incidentId)
    expect(e3.incidentId).toBe(e1.incidentId)
  })

  it('creates new incidentId for focus loss after 2s window expires', () => {
    const coordinator = new AttemptIncidentCoordinator(2000)
    const baseTime = 100000

    const e1 = coordinator.registerSignal('TAB_SWITCH', baseTime)
    const e2 = coordinator.registerSignal('TAB_SWITCH', baseTime + 2500)

    expect(e1.incidentId).not.toBe(e2.incidentId)
  })

  it('assigns unique incidentId for clipboard events regardless of focus window', () => {
    const coordinator = new AttemptIncidentCoordinator(2000)
    const baseTime = 100000

    const e1 = coordinator.registerSignal('TAB_SWITCH', baseTime)
    const e2 = coordinator.registerSignal('COPY_ATTEMPT', baseTime + 100)
    const e3 = coordinator.registerSignal('PASTE_ATTEMPT', baseTime + 200)

    expect(e2.incidentId).not.toBe(e1.incidentId)
    expect(e3.incidentId).not.toBe(e2.incidentId)
  })
})

it('counts a second tab action separately after returning, even inside two seconds', () => {
  const coordinator = new AttemptIncidentCoordinator()
  const first = coordinator.registerSignal('TAB_SWITCH', 1000)
  coordinator.resetFocusGroup()
  const second = coordinator.registerSignal('TAB_SWITCH', 1500)
  expect(first.incidentId).not.toBe(second.incidentId)
})
