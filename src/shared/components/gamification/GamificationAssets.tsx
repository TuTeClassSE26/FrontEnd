import './gamification.css'

export const GAMIFICATION_ASSETS = {
  islandMap: '/assets/gamification/island-map.jpg',
  nodeFix: '/assets/gamification/node_can_sua.png',
  nodeDone: '/assets/gamification/node_xong.png',
  stageTrailMap: '/assets/gamification/stage-trail-map.jpg',
  studentHeroBoy: '/assets/gamification/student-hero-boy.png',
  flashcardLakeBg: '/assets/gamification/flashcard-lake-bg.jpg',
  flashcardMascot: '/assets/gamification/flashcard-mascot.png',
  flashcardPillFrame: '/assets/gamification/flashcard-pill-frame.png',
  flashcardBalconyBg: '/assets/gamification/flashcard-balcony-bg.jpg?v=4',
  flashcardBoyTablet: '/assets/gamification/flashcard-boy-tablet.png',
  flashcardBooksCorner: '/assets/gamification/flashcard-books-corner.png',
  matchingTitleBanner: '/assets/gamification/matching-title-banner.png',
  matchingLeafCluster: '/assets/gamification/matching-leaf-cluster.png',
  matchingWoodTab: '/assets/gamification/matching-wood-tab.png',
  matchingPillLeft: '/assets/gamification/matching-pill-left.png',
  matchingPillRight: '/assets/gamification/matching-pill-right.png',
  matchingBoyBook: '/assets/gamification/matching-boy-book.png?v=5',
  fillWoodBanner: '/assets/gamification/fill-wood-banner.png?v=5',
  fillBulbIcon: '/assets/gamification/fill-bulb-icon.png?v=5',
  bingoBalconyBg: '/assets/gamification/bingo-balcony-bg.jpg?v=2',
  bingoStarTile: '/assets/gamification/bingo-star-tile.png?v=1',
  bingoTitle: '/assets/gamification/bingo-title.png?v=1',
  bingoCrown: '/assets/gamification/bingo-crown.png?v=1',
  bingoBoyCheer: '/assets/gamification/bingo-boy-cheer.png?v=1',
  bingoSunburst: '/assets/gamification/bingo-sunburst.png?v=1',
  bingoStar: '/assets/gamification/bingo-star.png?v=1',
  bingoConfettiA: '/assets/gamification/bingo-confetti-a.png?v=1',
  bingoConfettiB: '/assets/gamification/bingo-confetti-b.png?v=1',
  bingoSparkle: '/assets/gamification/bingo-sparkle.png?v=1',
  rewardChest: '/assets/gamification/reward-chest.png',
  rewardChestGlow: '/assets/gamification/reward-chest-glow.png',
  rewardChestGray: '/assets/gamification/reward-chest-gray.png',
  chestSlotPlus: '/assets/gamification/chest-slot-plus.svg',
  streakFire: '/assets/gamification/streak-fire.png',
  achievementMedal: '/assets/gamification/achievement-medal.png',
  taskLessonDone: '/assets/gamification/task-lesson-done.png',
  taskLessonLocked: '/assets/gamification/task-lesson-locked.png',
  taskExamDone: '/assets/gamification/task-exam-done.png',
  taskExamLocked: '/assets/gamification/task-exam-locked.png',
  taskVideoActive: '/assets/gamification/task-video-active.png',
  taskVideoLocked: '/assets/gamification/task-video-locked.png',
  taskPracticeActive: '/assets/gamification/task-practice-active.png',
  taskPracticeLocked: '/assets/gamification/task-practice-locked.png',
  badgeFirstWeek: '/assets/gamification/badge-first-week.png',
  badgePerfectScore: '/assets/gamification/badge-perfect-score.png',
  badgeStreak3d: '/assets/gamification/badge-streak-3d.png',
  badgeTopicCrown: '/assets/gamification/badge-topic-crown.png',
} as const

export type GamificationAssetType =
  | 'chest'
  | 'streak'
  | 'medal'
  | 'badge-first-week'
  | 'badge-perfect-score'
  | 'badge-streak-3d'
  | 'badge-topic-crown'

export type GamificationAssetSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
export type GamificationItemStatus = 'locked' | 'active' | 'completed'
export type LearningTaskKind = 'lesson' | 'exam' | 'video' | 'practice'

const ASSET_MAP: Record<GamificationAssetType, { src: string; defaultAlt: string }> = {
  chest: {
    src: GAMIFICATION_ASSETS.rewardChest,
    defaultAlt: 'Hộp quà phần thưởng',
  },
  streak: {
    src: GAMIFICATION_ASSETS.streakFire,
    defaultAlt: 'Chuỗi ngày học liên tiếp',
  },
  medal: {
    src: GAMIFICATION_ASSETS.achievementMedal,
    defaultAlt: 'Huân chương đạt được',
  },
  'badge-first-week': {
    src: GAMIFICATION_ASSETS.badgeFirstWeek,
    defaultAlt: 'Hoàn thành tuần đầu',
  },
  'badge-perfect-score': {
    src: GAMIFICATION_ASSETS.badgePerfectScore,
    defaultAlt: 'Làm bài đúng 100%',
  },
  'badge-streak-3d': {
    src: GAMIFICATION_ASSETS.badgeStreak3d,
    defaultAlt: 'Học liên tục 3 ngày',
  },
  'badge-topic-crown': {
    src: GAMIFICATION_ASSETS.badgeTopicCrown,
    defaultAlt: 'Hoàn thành 1 chủ đề',
  },
}

export interface GamificationIconProps {
  type: GamificationAssetType
  size?: GamificationAssetSize
  glow?: boolean
  interactive?: boolean
  grayscale?: boolean
  checked?: boolean
  alt?: string
  className?: string
}

export function GamificationIcon({
  type,
  size = 'md',
  glow = false,
  interactive = false,
  grayscale = false,
  checked = false,
  alt,
  className = '',
}: GamificationIconProps) {
  const asset = ASSET_MAP[type]
  const classes = [
    'gamification-icon',
    `gamification-icon--${size}`,
    glow && !grayscale ? 'gamification-icon--glow' : '',
    interactive ? 'gamification-icon--interactive' : '',
    grayscale ? 'gamification-icon--grayscale' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span className={classes}>
      <img src={asset.src} alt={alt ?? asset.defaultAlt} className="gamification-icon__img" loading="lazy" />
      {checked && !grayscale && (
        <span className="gamification-icon__check" aria-label="Đã hoàn thành">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
      )}
    </span>
  )
}

export interface TaskPedestalProps {
  kind: LearningTaskKind
  status: GamificationItemStatus
  size?: 'sm' | 'md'
  className?: string
}

export function TaskPedestal({ kind, status, size = 'md', className = '' }: TaskPedestalProps) {
  const isLocked = status === 'locked'
  const isActive = status === 'active'
  const isCompleted = status === 'completed'

  let src: string = GAMIFICATION_ASSETS.taskLessonDone
  if (kind === 'lesson') {
    src = isLocked ? GAMIFICATION_ASSETS.taskLessonLocked : GAMIFICATION_ASSETS.taskLessonDone
  } else if (kind === 'exam') {
    src = isLocked ? GAMIFICATION_ASSETS.taskExamLocked : GAMIFICATION_ASSETS.taskExamDone
  } else if (kind === 'video') {
    src = isLocked ? GAMIFICATION_ASSETS.taskVideoLocked : GAMIFICATION_ASSETS.taskVideoActive
  } else if (kind === 'practice') {
    src = isLocked ? GAMIFICATION_ASSETS.taskPracticeLocked : GAMIFICATION_ASSETS.taskPracticeActive
  }

  // Note: lesson-done & exam-done already have a built-in green checkmark at bottom center.
  // When status is 'active', we overlay an orange active badge at bottom center;
  // For 'video' & 'practice' when 'completed', we overlay the green checkmark badge at bottom center.
  const showActiveBadge = isActive
  const showCompletedOverlay = isCompleted && (kind === 'video' || kind === 'practice')

  return (
    <div
      className={[
        'task-pedestal',
        size === 'sm' ? 'task-pedestal--sm' : '',
        `task-pedestal--${status}`,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="task-pedestal__visual">
        {isActive && <span className="task-pedestal__aura" aria-hidden="true" />}
        <img src={src} alt="" className="task-pedestal__img" loading="lazy" />

        {showActiveBadge && (
          <span className="task-pedestal__status-badge task-pedestal__status-badge--active" aria-hidden="true">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 22h14" />
              <path d="M5 2h14" />
              <path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22" />
              <path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2" />
            </svg>
          </span>
        )}

        {showCompletedOverlay && (
          <span className="task-pedestal__status-badge task-pedestal__status-badge--completed" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </span>
        )}
      </div>
    </div>
  )
}

export interface RewardChestVisualProps {
  locked?: boolean
  completed?: boolean
  onClick?: () => void
  className?: string
}

export function RewardChestVisual({
  locked = true,
  completed = false,
  onClick,
  className = '',
}: RewardChestVisualProps) {
  return (
    <div
      className={`reward-chest-visual ${locked ? 'reward-chest-visual--locked' : ''} ${className}`.trim()}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <div className="reward-chest-visual__aura" aria-hidden="true" />
      <svg className="reward-chest-visual__wings" viewBox="0 0 100 60" fill="none" aria-hidden="true">
        <path
          d="M22 36C10 34 3 24 2 14C10 16 18 20 24 26C15 21 9 13 9 6C17 10 24 17 28 24C21 17 18 9 19 3C26 9 30 18 32 27"
          stroke="#F59E0B"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M78 36C90 34 97 24 98 14C90 16 82 20 76 26C85 21 91 13 91 6C83 10 76 17 72 24C79 17 82 9 81 3C74 9 70 18 68 27"
          stroke="#F59E0B"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <img
        src={GAMIFICATION_ASSETS.rewardChest}
        alt="Rương báu lộ trình"
        className="reward-chest-visual__img"
      />
      {(locked || completed) && (
        <span
          className={`reward-chest-visual__lock ${completed && !locked ? 'reward-chest-visual__lock--unlocked' : ''}`.trim()}
          aria-label={locked ? 'Đang khóa' : 'Đã hoàn thành'}
        >
          {locked ? (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-6 6.73V17a1 1 0 1 0 2 0v-1.27a2 2 0 1 0-2 0ZM10 9V7a2 2 0 1 1 4 0v2h-4Z" />
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          )}
        </span>
      )}
    </div>
  )
}

export interface StreakFireBadgeProps {
  days: number
  label?: string
  onClick?: () => void
  size?: 'xs' | 'sm'
}

interface StoredStudentLoginStreak {
  lastLoginDate: string
  streakDays: number
  loginDates: string[]
}

function formatLocalDayKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function diffCalendarDays(earlierKey: string, laterKey: string): number {
  const [y1, m1, d1] = earlierKey.split('-').map(Number)
  const [y2, m2, d2] = laterKey.split('-').map(Number)
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 0
  const utc1 = Date.UTC(y1, m1 - 1, d1)
  const utc2 = Date.UTC(y2, m2 - 1, d2)
  return Math.round((utc2 - utc1) / (1000 * 60 * 60 * 24))
}

/**
 * Calculates and persists a student's consecutive daily login streak.
 * Example: logging in 3 consecutive days => streakDays = 3.
 * Logging in on the next consecutive day increments streakDays + 1;
 * skipping a day resets streakDays to 1.
 */
export function syncStudentLoginStreak(
  studentId?: string | number | null,
  now: Date = new Date(),
): number {
  const LAST_STUDENT_KEY = 'tuteclass-active-student-id'
  let resolvedId = studentId ? String(studentId) : ''
  try {
    if (resolvedId) {
      localStorage.setItem(LAST_STUDENT_KEY, resolvedId)
    } else {
      resolvedId = localStorage.getItem(LAST_STUDENT_KEY) || 'default'
    }
  } catch {
    resolvedId = 'default'
  }
  const storageKey = `tuteclass-student-login-streak-v1:${resolvedId}`
  const todayKey = formatLocalDayKey(now)

  try {
    const raw = localStorage.getItem(storageKey)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredStudentLoginStreak>
      if (parsed.lastLoginDate && typeof parsed.streakDays === 'number' && parsed.streakDays > 0) {
        const diff = diffCalendarDays(parsed.lastLoginDate, todayKey)
        if (diff === 0) {
          return parsed.streakDays
        }
        if (diff === 1) {
          const nextStreak = parsed.streakDays + 1
          const nextHistory = Array.from(new Set([...(parsed.loginDates ?? []), todayKey])).slice(-30)
          localStorage.setItem(
            storageKey,
            JSON.stringify({
              lastLoginDate: todayKey,
              streakDays: nextStreak,
              loginDates: nextHistory,
            } satisfies StoredStudentLoginStreak),
          )
          return nextStreak
        }
        if (diff > 1) {
          localStorage.setItem(
            storageKey,
            JSON.stringify({
              lastLoginDate: todayKey,
              streakDays: 1,
              loginDates: [todayKey],
            } satisfies StoredStudentLoginStreak),
          )
          return 1
        }
      }
    }

    // Seed initial 3 consecutive login days ending today (e.g. logged in 3 days in a row -> streak = 3)
    const twoDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 2)
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
    const initialRecord: StoredStudentLoginStreak = {
      lastLoginDate: todayKey,
      streakDays: 3,
      loginDates: [
        formatLocalDayKey(twoDaysAgo),
        formatLocalDayKey(yesterday),
        todayKey,
      ],
    }
    localStorage.setItem(storageKey, JSON.stringify(initialRecord))
    return initialRecord.streakDays
  } catch {
    return 3
  }
}

export function StreakFireBadge({ days, label = '', onClick, size = 'xs' }: StreakFireBadgeProps) {
  return (
    <span
      className={`gamification-pill gamification-pill--streak ${onClick ? 'gamification-pill--clickable' : ''}`.trim()}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      title={`Chuỗi đăng nhập học tập liên tiếp: ${days} ngày`}
    >
      <GamificationIcon type="streak" size={size} glow />
      <span className="gamification-pill__count">{days}</span>
      {label && <span className="gamification-pill__label">{label}</span>}
    </span>
  )
}

export interface AchievementMedalBadgeProps {
  count: number
  label?: string
  onClick?: () => void
  size?: 'xs' | 'sm'
}

export function AchievementMedalBadge({ count, label = 'huân chương', onClick, size = 'xs' }: AchievementMedalBadgeProps) {
  return (
    <span
      className={`gamification-pill gamification-pill--medal ${onClick ? 'gamification-pill--clickable' : ''}`.trim()}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      title={`Đã đạt được ${count} huân chương`}
    >
      <GamificationIcon type="medal" size={size} glow />
      <span className="gamification-pill__count">{count}</span>
      {label && <span className="gamification-pill__label">{label}</span>}
    </span>
  )
}
