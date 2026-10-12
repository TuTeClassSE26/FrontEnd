export function parseTrueFalseAnswer(answerText?: string | null): Record<string, boolean> {
  if (!answerText?.trim()) return {}
  try {
    const parsed = JSON.parse(answerText) as unknown
    if (!Array.isArray(parsed)) return {}
    const verdicts: Record<string, boolean> = {}
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue
      const row = item as { optionId?: unknown; value?: unknown }
      if (typeof row.optionId === 'string' && typeof row.value === 'boolean') {
        verdicts[row.optionId] = row.value
      }
    }
    return verdicts
  } catch {
    return {}
  }
}

export function serializeTrueFalseAnswer(verdicts: Record<string, boolean>): string {
  return JSON.stringify(Object.entries(verdicts).map(([optionId, value]) => ({ optionId, value })))
}
