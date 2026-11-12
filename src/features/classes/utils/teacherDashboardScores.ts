export const SCORE_BANDS = [
  { label: '0–2', min: 0 },
  { label: '2–4', min: 2 },
  { label: '4–6', min: 4 },
  { label: '6–8', min: 6 },
  { label: '8–10', min: 8 },
] as const

export function scoreOn10(finalScore: number, totalScore: number): number | null {
  if (!(totalScore > 0) || !Number.isFinite(finalScore)) return null
  return (finalScore / totalScore) * 10
}

export function averageScoreOn10(totalScore: number, finalScores: Array<number | null | undefined>): number | null {
  const scores = finalScores
    .map(score => (score == null ? null : scoreOn10(score, totalScore)))
    .filter((score): score is number => score != null)
  if (scores.length === 0) return null
  return scores.reduce((sum, score) => sum + score, 0) / scores.length
}

export function scoreBandCounts(scoresOn10: number[]) {
  const counts = SCORE_BANDS.map(band => ({ label: band.label, count: 0 }))
  for (const score of scoresOn10) {
    if (!Number.isFinite(score)) continue
    const index = score < 2 ? 0 : score < 4 ? 1 : score < 6 ? 2 : score < 8 ? 3 : 4
    counts[index].count += 1
  }
  return counts
}
