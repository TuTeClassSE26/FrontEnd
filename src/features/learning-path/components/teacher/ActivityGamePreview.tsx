import { useMemo, useState } from 'react'
import {
  AimOutlined,
  AppstoreOutlined,
  CheckCircleFilled,
  EditOutlined,
  FileDoneOutlined,
  InfoCircleOutlined,
  LeftOutlined,
  LinkOutlined,
  ReadOutlined,
  RightOutlined,
} from '@ant-design/icons'
import type { ReactNode } from 'react'
import { GAMIFICATION_ASSETS } from '@/shared/components/gamification'
import type { FlashcardCard, LearningActivity } from '../../types/learningPathApi.types'
import { liveGamesFor } from '../../utils/liveExtraGames'
import { matchingFromActivity } from '../../utils/matchingGame'
import { ExamPlayer, isTestKind } from '../shared/ExamPlayer'
import { LearningPathRichText } from '../shared/LearningPathRichText'
import { MatchingBoard } from '../shared/MatchingBoard'
import type { StudentGameKey } from '../student/StudentGameSwitcher'

type PreviewGame = 'exam' | 'quiz' | 'matching' | 'flashcard'

const LABEL: Record<PreviewGame, string> = {
  exam: 'Bài kiểm tra',
  quiz: 'Trắc nghiệm',
  matching: 'Nối câu',
  flashcard: 'Thẻ ghi nhớ',
}

const ICON: Record<PreviewGame, ReactNode> = {
  exam: <FileDoneOutlined />,
  quiz: <AimOutlined />,
  matching: <LinkOutlined />,
  flashcard: <ReadOutlined />,
}

/** Games the student can open for this activity, default first. Exported for tests. */
export function previewGames(activity: LearningActivity): PreviewGame[] {
  if (activity.kind === 'FLASHCARD') return ['flashcard']
  if (activity.kind === 'MATCHING') return ['matching']
  if (isTestKind(activity.kind)) return ['exam']
  return matchingFromActivity(activity) ? ['matching', 'quiz'] : ['quiz']
}

/** The student game names, and the preview that stands in for the ones the preview cannot play. */
const STUDENT_GAME: Record<StudentGameKey, { label: string; icon: ReactNode; shownAs: PreviewGame }> = {
  flashcard: { label: 'Flashcard', icon: <ReadOutlined />, shownAs: 'flashcard' },
  'fill-blank': { label: 'Điền ô trống', icon: <EditOutlined />, shownAs: 'flashcard' },
  matching: { label: 'Nối câu', icon: <LinkOutlined />, shownAs: 'matching' },
  quiz: { label: 'Quiz', icon: <AimOutlined />, shownAs: 'quiz' },
  bingo: { label: 'Bingo', icon: <AppstoreOutlined />, shownAs: 'quiz' },
}

interface Props {
  activity: LearningActivity
  /** The game the student is given for this task (see assignLiveGames); undefined for tests. */
  assignedGame?: StudentGameKey
  onClose: () => void
}

/** Plays the activity the way the student will see it, with the teacher's content; nothing is recorded. */
export function ActivityGamePreview({ activity, assignedGame, onClose }: Props) {
  const games = useMemo(() => {
    const base = previewGames(activity)
    const first = assignedGame ? STUDENT_GAME[assignedGame].shownAs : undefined
    return first && base.includes(first) ? [first, ...base.filter((g) => g !== first)] : base
  }, [activity, assignedGame])
  const [game, setGame] = useState<PreviewGame>(games[0])
  const matching = game === 'matching' ? matchingFromActivity(activity) : null
  const student = assignedGame ? STUDENT_GAME[assignedGame] : null
  const possible = activity.kind === 'QUIZ' ? liveGamesFor(activity).map((g) => STUDENT_GAME[g].label) : []
  // Bingo and Điền ô trống have no teacher preview yet: say which one stands in.
  const standIn = assignedGame === 'bingo' || assignedGame === 'fill-blank'

  return (
    <div className="lp-pv">
      <div className="lp-pv-top">
        <div className="lp-pv-info">
          <InfoCircleOutlined />
          <span>
            {student ? (
              <>
                Học sinh sẽ chơi nhiệm vụ này bằng <b>{student.label}</b>
                {standIn && <> (bản xem trước hiển thị dạng {LABEL[student.shownAs]})</>}.
              </>
            ) : (
              <>Học sinh làm nhiệm vụ này như bên dưới.</>
            )}{' '}
            Kết quả xem thử không được ghi.
            {possible.length > 1 && <> Các trò có thể gặp: {possible.join(', ')}.</>}
          </span>
        </div>
        {games.length > 1 && (
          <div className="lp-pv-games" role="tablist" aria-label="Chọn trò để xem thử">
            {games.map((g) => (
              <button
                key={g}
                type="button"
                role="tab"
                aria-selected={g === game}
                className={`lp-pv-game${g === game ? ' is-active' : ''}`}
                onClick={() => setGame(g)}
              >
                {ICON[g]} {LABEL[g]}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={`lp-pv-stage lp-pv-stage--${game}`}>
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
          <PreviewFlashcards key={`f:${activity.activityId}`} cards={activity.content.cards ?? []} />
        ) : (
          <ExamPlayer key={`e:${activity.activityId}`} preview activity={activity} onExit={onClose} />
        )}
      </div>
    </div>
  )
}

/** Flashcards in the student's look: the lake balcony behind one large card, flip, rate, move on. */
function PreviewFlashcards({ cards }: { cards: FlashcardCard[] }) {
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [known, setKnown] = useState<Record<string, boolean>>({})

  if (cards.length === 0)
    return (
      <div className="lp-pv-fc lp-pv-fc--empty">
        <p>Nhiệm vụ này chưa có thẻ nào.</p>
      </div>
    )

  const card = cards[index]
  const rated = Object.keys(known).length
  const last = index === cards.length - 1
  const finished = rated === cards.length
  const go = (next: number) => {
    setIndex(next)
    setFlipped(false)
  }
  const rate = (remembered: boolean) => {
    setKnown((k) => ({ ...k, [card.id]: remembered }))
    if (!last) go(index + 1)
  }

  return (
    <div className="lp-pv-fc" style={{ backgroundImage: `url(${GAMIFICATION_ASSETS.flashcardBalconyBg})` }}>
      <div className="lp-pv-fc-progress">
        <span>Tiến độ học tập</span>
        <div className="lp-pv-fc-bar" aria-hidden="true">
          <i style={{ width: `${Math.round(((index + 1) / cards.length) * 100)}%` }} />
        </div>
        <b>
          {index + 1} / {cards.length} thẻ
        </b>
      </div>

      <button
        type="button"
        className={`lp-pv-card${flipped ? ' is-flipped' : ''}`}
        onClick={() => setFlipped((f) => !f)}
        aria-label={flipped ? 'Xem lại mặt trước' : 'Lật thẻ'}
      >
        <span className="lp-pv-card-tag">{flipped ? 'Mặt sau' : `Thẻ ${index + 1}`}</span>
        <LearningPathRichText text={flipped ? card.back : card.front} className="lp-pv-card-text" />
        {flipped && card.example && <span className="lp-pv-card-extra">Ví dụ: {card.example}</span>}
        {flipped && card.commonMistake && <span className="lp-pv-card-extra is-warn">Lỗi hay gặp: {card.commonMistake}</span>}
        {!flipped && card.hint && <span className="lp-pv-card-extra">Gợi ý: {card.hint}</span>}
        <span className="lp-pv-card-hint">{flipped ? 'Bấm để lật lại' : 'Bấm để lật thẻ'}</span>
      </button>

      <div className="lp-pv-dots" aria-hidden="true">
        {cards.slice(0, 12).map((c, i) => (
          <i key={c.id} className={i === index ? 'is-on' : known[c.id] !== undefined ? 'is-done' : ''} />
        ))}
      </div>

      <div className="lp-pv-fc-actions">
        <button type="button" className="lp-pv-btn" disabled={index === 0} onClick={() => go(index - 1)}>
          <LeftOutlined /> Thẻ trước
        </button>
        <button type="button" className="lp-pv-btn lp-pv-btn--warn" onClick={() => rate(false)}>
          Chưa nhớ
        </button>
        <button type="button" className="lp-pv-btn lp-pv-btn--ok" onClick={() => rate(true)}>
          <CheckCircleFilled /> Đã nhớ
        </button>
        <button type="button" className="lp-pv-btn" disabled={last} onClick={() => go(index + 1)}>
          Thẻ sau <RightOutlined />
        </button>
      </div>
      {finished && (
        <p className="lp-pv-fc-done">
          Xong bộ thẻ: {Object.values(known).filter(Boolean).length}/{cards.length} thẻ đã nhớ.
        </p>
      )}
    </div>
  )
}
