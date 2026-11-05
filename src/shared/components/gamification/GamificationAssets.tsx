import './gamification.css'

export const GAMIFICATION_ASSETS = {
  islandMap: '/assets/gamification/island-map.jpg',
  rewardChest: '/assets/gamification/reward-chest.png',
  streakFire: '/assets/gamification/streak-fire.png',
  achievementMedal: '/assets/gamification/achievement-medal.png',
} as const

export type GamificationAssetType = 'chest' | 'streak' | 'medal'
export type GamificationAssetSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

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
}

export interface GamificationIconProps {
  type: GamificationAssetType
  size?: GamificationAssetSize
  glow?: boolean
  interactive?: boolean
  grayscale?: boolean
  alt?: string
  className?: string
}

export function GamificationIcon({
  type,
  size = 'md',
  glow = false,
  interactive = false,
  grayscale = false,
  alt,
  className = '',
}: GamificationIconProps) {
  const asset = ASSET_MAP[type]
  const classes = [
    'gamification-icon',
    `gamification-icon--${size}`,
    glow ? 'gamification-icon--glow' : '',
    interactive ? 'gamification-icon--interactive' : '',
    grayscale ? 'gamification-icon--grayscale' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span className={classes}>
      <img src={asset.src} alt={alt ?? asset.defaultAlt} className="gamification-icon__img" loading="lazy" />
    </span>
  )
}

export interface RewardChestVisualProps {
  locked?: boolean
  onClick?: () => void
  className?: string
}

export function RewardChestVisual({ locked = true, onClick, className = '' }: RewardChestVisualProps) {
  return (
    <div
      className={`reward-chest-visual ${className}`.trim()}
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
      <span
        className={`reward-chest-visual__lock ${!locked ? 'reward-chest-visual__lock--unlocked' : ''}`.trim()}
        aria-label={locked ? 'Đang khóa' : 'Đã mở khóa'}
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
    </div>
  )
}

export interface StreakFireBadgeProps {
  days: number
  label?: string
  onClick?: () => void
  size?: 'xs' | 'sm'
}

export function StreakFireBadge({ days, label = 'ngày chuỗi', onClick, size = 'xs' }: StreakFireBadgeProps) {
  return (
    <span
      className={`gamification-pill gamification-pill--streak ${onClick ? 'gamification-pill--clickable' : ''}`.trim()}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      title={`Chuỗi học tập liên tiếp: ${days} ngày`}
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

