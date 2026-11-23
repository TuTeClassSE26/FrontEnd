import type { PublishedStemVisual } from '@/shared/types/publishedStemVisual.types'
import './assignment-question-player.css'

export function StemVisualFigure({ visual }: { visual?: PublishedStemVisual | null }) {
  if (visual?.mimeType !== 'image/svg+xml' || visual.placement !== 'afterStemBeforeChoices') return null
  return (
    <figure className="stem-visual-figure" aria-label="Hình minh họa câu hỏi">
      <img src={visual.url} alt="Hình minh họa câu hỏi" />
    </figure>
  )
}
