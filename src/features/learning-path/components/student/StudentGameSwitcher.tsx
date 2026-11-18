import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  AimOutlined,
  AppstoreOutlined,
  CheckOutlined,
  CheckSquareOutlined,
  DownOutlined,
  EditOutlined,
  LinkOutlined,
  ReadOutlined,
} from '@ant-design/icons'
import type { StudentLearningPathFlow } from '../../hooks/useStudentLearningPath'

export type StudentGameKey = 'flashcard' | 'matching' | 'fill-blank' | 'true-false' | 'quiz' | 'bingo'

interface GameItem {
  key: StudentGameKey
  icon: ReactNode
  title: string
}

/** The games of a topic, in the order a student normally goes through them. */
const GAMES: GameItem[] = [
  { key: 'flashcard', icon: <ReadOutlined />, title: 'Flashcard' },
  { key: 'matching', icon: <LinkOutlined />, title: 'Nối câu' },
  { key: 'fill-blank', icon: <EditOutlined />, title: 'Điền ô trống' },
  { key: 'true-false', icon: <CheckSquareOutlined />, title: 'Đúng / Sai' },
  { key: 'quiz', icon: <AimOutlined />, title: 'Quiz' },
  { key: 'bingo', icon: <AppstoreOutlined />, title: 'Bingo' },
]

interface StudentGameSwitcherProps {
  flow: StudentLearningPathFlow
  current: StudentGameKey
  /** Lets a game handle its own entries (e.g. fill-blank switches to true/false without leaving). Return true when handled. */
  onSelectOverride?: (key: StudentGameKey) => boolean
}

/** Topic pill in the header with a dropdown to jump between the games of the topic. */
export function StudentGameSwitcher({
  flow,
  current,
  onSelectOverride,
}: StudentGameSwitcherProps) {
  const [open, setOpen] = useState(false)
  // The pill names the task being done (main) and its week (subtitle); the games sit in the dropdown.
  const weekLabel = flow.selectedStage.weekLabel
  const taskTitle = flow.currentTask.title
  const rootRef = useRef<HTMLDivElement>(null)
  const liveGames = flow.live?.gamesFor(flow.currentTask.id)
  const games = liveGames ? GAMES.filter((game) => liveGames.includes(game.key)) : GAMES

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  function select(key: StudentGameKey) {
    setOpen(false)
    if (key === current) return
    if (onSelectOverride?.(key)) return
    if (key === 'flashcard') flow.openFlashcardLesson()
    else if (key === 'matching') flow.openMatchingExercise()
    else if (key === 'fill-blank') flow.openFillBlankExercise(undefined, 'fill-blank')
    else if (key === 'true-false') flow.openFillBlankExercise(undefined, 'true-false')
    else if (key === 'bingo') flow.openBingoExercise()
    else flow.openQuizExercise()
  }

  return (
    <div className="slp-gs" ref={rootRef}>
      <button
        type="button"
        className="slp-fb-topic-pill"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        title="Chuyển nhanh giữa các nhiệm vụ"
      >
        <span className="slp-fb-topic-pill__icon" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
          </svg>
        </span>
        <span className="slp-fb-topic-pill__text">
          <small>{weekLabel}</small>
          <strong title={taskTitle}>{taskTitle}</strong>
        </span>
        <DownOutlined className={`slp-gs__chevron ${open ? 'is-open' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div className="slp-gs__menu" role="listbox" aria-label="Các nhiệm vụ của chủ đề">
          {games.map((game) => (
            <button
              key={game.key}
              type="button"
              role="option"
              aria-selected={game.key === current}
              className={`slp-gs__item ${game.key === current ? 'is-active' : ''}`}
              onClick={() => select(game.key)}
            >
              <span className="slp-gs__icon" aria-hidden="true">
                {game.icon}
              </span>
              <span className="slp-gs__title">{game.title}</span>
              {game.key === current && <CheckOutlined className="slp-gs__check" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
