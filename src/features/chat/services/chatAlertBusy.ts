type BusyKind = 'recording' | 'audio'

const counts: Record<BusyKind, number> = {
  recording: 0,
  audio: 0,
}

export function setChatAlertBusy(kind: BusyKind, active: boolean) {
  counts[kind] = Math.max(0, counts[kind] + (active ? 1 : -1))
}

export function isChatRecording() {
  return counts.recording > 0
}

export function isChatAudioPlaying() {
  return counts.audio > 0
}

export function resetChatAlertBusy() {
  counts.recording = 0
  counts.audio = 0
}
