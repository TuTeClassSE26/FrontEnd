import { useState } from 'react'
import { Alert, Segmented } from 'antd'
import type { LearningActivity } from '../../types/learningPathApi.types'
import { matchingFromActivity } from '../../utils/matchingGame'
import { ExamPlayer, isTestKind } from '../shared/ExamPlayer'
import { MatchingBoard } from '../shared/MatchingBoard'
import { StudentActivityPlayer } from '../student/live/StudentActivityPlayers'

type PreviewGame = 'exam' | 'quiz' | 'matching' | 'flashcard'

const LABEL: Record<PreviewGame, string> = {
  exam: 'Bài kiểm tra',
  quiz: 'Trắc nghiệm',
  matching: 'Nối câu',
  flashcard: 'Thẻ ghi nhớ',
}

/** Games the student can open for this activity, default first. Exported for tests. */
export function previewGames(activity: LearningActivity): PreviewGame[] {
  if (activity.kind === 'FLASHCARD') return ['flashcard']
  if (activity.kind === 'MATCHING') return ['matching']
  if (isTestKind(activity.kind)) return ['exam']
  return matchingFromActivity(activity) ? ['matching', 'quiz'] : ['quiz']
}

/** Plays the activity the way the student will see it, with the teacher's content; nothing is recorded. */
export function ActivityGamePreview({ activity, onClose }: { activity: LearningActivity; onClose: () => void }) {
  const games = previewGames(activity)
  const [game, setGame] = useState<PreviewGame>(games[0])
  const matching = game === 'matching' ? matchingFromActivity(activity) : null

  return (
    <div className="lp-gp">
      <div className="lp-gp-bar">
        {games.length > 1 ? (
          <Segmented<PreviewGame> value={game} onChange={setGame} options={games.map((g) => ({ value: g, label: LABEL[g] }))} />
        ) : (
          <b>{LABEL[game]}</b>
        )}
        {activity.kind === 'QUIZ' && (
          <span className="lp-live-muted">Học sinh chơi nhiệm vụ này bằng một trò (Nối câu, Quiz hoặc Bingo), chia đều theo lộ trình.</span>
        )}
      </div>
      <div className="lp-gp-stage">
        {game === 'matching' && matching ? (
          <MatchingBoard
            key={`m:${activity.activityId}`}
            preview
            title={activity.title}
            instructions={activity.kind === 'MATCHING' ? activity.instructions : 'Nối mỗi câu hỏi với đáp án đúng.'}
            left={matching.left}
            right={matching.right}
            rounds={matching.rounds}
            check={async (l, r) => matching.key?.[l] === r}
            onExit={onClose}
          />
        ) : game === 'flashcard' ? (
          <div className="lp-live">
            <Alert type="info" showIcon message="Bản xem trước: bấm thẻ để lật, nút Hoàn thành không ghi kết quả." />
            <StudentActivityPlayer activity={activity} submitting={false} onSubmit={() => undefined} />
          </div>
        ) : (
          <ExamPlayer key={`e:${activity.activityId}`} preview activity={activity} onExit={onClose} />
        )}
      </div>
    </div>
  )
}
