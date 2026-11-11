import { useRef, useState } from 'react'
import { Switch } from 'antd'
import { GAMIFICATION_ASSETS } from '@/shared/components/gamification'
import { useKeepInside } from './useKeepInside'
import { Crumbs, Footer, Icon } from './LearningPathMapParts'
import type { Draft, Reward, RewardCondition, RewardJoin, RewardMetric } from '../types/learningPath.types'

const ICONS: Record<Reward['type'], string> = {
  Voucher: GAMIFICATION_ASSETS.badgeTopicCrown,
  'Huy hiệu': GAMIFICATION_ASSETS.badgeFirstWeek,
  'Giấy khen': GAMIFICATION_ASSETS.achievementMedal,
}

type MetricInfo = {
  label: string
  unit: string
  fallback: number
  max: number
  /** Range that is a reasonable ask, shown as a hint and used to rate how hard the reward is. */
  hint: [number, number]
  /** Short form for the list ("điểm TB ≥ 8"). */
  short: (value: number) => string
  /** Form used in the sentence "Học sinh nhận khi …". */
  phrase: (value: number) => string
}
const METRICS: Record<RewardMetric, MetricInfo> = {
  average: {
    label: 'Điểm trung bình bài kiểm tra',
    unit: 'điểm',
    fallback: 8,
    max: 10,
    hint: [7, 9],
    short: value => `điểm TB ≥ ${value}`,
    phrase: value => `điểm trung bình ≥ ${value}`,
  },
  completion: {
    label: 'Hoàn thành nhiệm vụ',
    unit: '% nhiệm vụ',
    fallback: 90,
    max: 100,
    hint: [80, 100],
    short: value => `nhiệm vụ ≥ ${value}%`,
    phrase: value => `hoàn thành ≥ ${value}% nhiệm vụ`,
  },
  finished: {
    label: 'Số bài hoàn thành',
    unit: 'bài',
    fallback: 5,
    max: 100,
    hint: [5, 10],
    short: value => `≥ ${value} bài`,
    phrase: value => `hoàn thành ≥ ${value} bài`,
  },
  attendance: {
    label: 'Tham gia buổi học',
    unit: '% buổi',
    fallback: 90,
    max: 100,
    hint: [80, 100],
    short: value => `tham gia ≥ ${value}%`,
    phrase: value => `tham gia ≥ ${value}% buổi học`,
  },
}
const METRIC_KEYS = Object.keys(METRICS) as RewardMetric[]

/** Quick starts offered under "Thêm phần thưởng"; the teacher only tunes the numbers. */
const TEMPLATES: { key: string; label: string; make: () => Omit<Reward, 'id'> }[] = [
  {
    key: 'excellent',
    label: 'Xuất sắc',
    make: () => ({
      title: 'Giấy khen “Xuất sắc”',
      type: 'Giấy khen',
      enabled: true,
      conditions: [
        { id: 1, metric: 'average', value: 8 },
        { id: 2, metric: 'completion', value: 90 },
      ],
    }),
  },
  {
    key: 'ontime',
    label: 'Đúng hạn',
    make: () => ({
      title: 'Huy hiệu “Chăm chỉ”',
      type: 'Huy hiệu',
      enabled: true,
      conditions: [{ id: 1, metric: 'completion', value: 100 }],
    }),
  },
  { key: 'blank', label: 'Tự tạo từ đầu', make: () => ({ title: 'Phần thưởng mới', type: 'Huy hiệu', enabled: true, conditions: [] }) },
]

const joinOf = (condition?: RewardCondition): RewardJoin => condition?.join ?? 'and'
/** "Đạt tất cả" unless every condition after the first is linked with HOẶC. */
const isAny = (conditions: RewardCondition[]) => conditions.length > 1 && conditions.slice(1).every(item => joinOf(item) === 'or')

const conditionSummary = (conditions: RewardCondition[]) =>
  ['Hoàn thành lộ trình', ...conditions.map(item => METRICS[item.metric].short(item.value))].join(' · ')

/** "Hoàn thành lộ trình, điểm trung bình ≥ 8 và hoàn thành ≥ 90% nhiệm vụ." */
function sentence(conditions: RewardCondition[]) {
  if (conditions.length === 0) return 'Hoàn thành lộ trình.'
  const parts = conditions.map(item => METRICS[item.metric].phrase(item.value))
  if (isAny(conditions)) return `Hoàn thành lộ trình và đạt một trong: ${parts.join(', ')}.`
  const last = parts[parts.length - 1]
  return `Hoàn thành lộ trình, ${parts.length > 1 ? `${parts.slice(0, -1).join(', ')} và ${last}` : last}.`
}

/** How demanding the reward is: where each value sits inside its suggested range. */
function difficulty(conditions: RewardCondition[]) {
  if (conditions.length === 0) return 'Dễ'
  const scores = conditions.map(item => {
    const [low, high] = METRICS[item.metric].hint
    return (item.value - low) / Math.max(1, high - low)
  })
  const mean = scores.reduce((sum, value) => sum + value, 0) / scores.length - (isAny(conditions) ? 0.25 : 0)
  return mean < 0.34 ? 'Dễ' : mean < 0.75 ? 'Vừa phải' : 'Khó'
}

/** The treasure is "set up" when the plan gives out at least one reward that is switched on. */
export const activeRewards = (draft: Draft) => (draft.reward ? (draft.rewards ?? []).filter(item => item.enabled !== false) : [])

/* ---------- on the map ---------- */

/** Chest at the end of the island: grey with "+" slots while empty, glowing with the rewards around it once set. */
/** The chest is grey only while it holds no reward; it keeps its look when a week is open. */
export function TreasureOverlay({ draft, active, onOpen }: { draft: Draft; active: boolean; onOpen: () => void }) {
  const pill = useRef<HTMLButtonElement>(null)
  useKeepInside(pill, [active, draft.rewards, draft.reward])
  const rewards = activeRewards(draft)
  const set = rewards.length > 0
  // Slots around the chest: left, right, top. Empty chest: three "+" slots. Set: at most two reward icons and,
  // when there are more rewards than that, a "+N" slot for the rest.
  const positions = [
    { left: 71.8, top: 12.4 },
    { left: 83, top: 12.4 },
    { left: 77.4, top: 2.9 },
  ]
  const shown = rewards.slice(0, 2)
  const rest = rewards.length - shown.length
  const slots: { key: string; pos: { left: number; top: number }; reward?: Reward; more?: number }[] = set
    ? [
        ...shown.map((reward, index) => ({ key: `r${reward.id}`, pos: positions[index], reward })),
        ...(rest > 0 ? [{ key: 'more', pos: positions[2], more: rest }] : []),
      ]
    : positions.map((pos, index) => ({ key: `p${index}`, pos }))
  return (
    <>
      <button type="button" className={`lpm-chest ${set ? 'is-set' : 'is-empty'}`} aria-label="Kho báu" onClick={onOpen}>
        <img src={GAMIFICATION_ASSETS.rewardChestGlow} alt="" draggable={false} />
        {!set && <img className="lpm-chest-gray" src={GAMIFICATION_ASSETS.rewardChestGray} alt="" draggable={false} />}
      </button>
      {slots.map(slot => (
        <button
          key={slot.key}
          type="button"
          className={`lpm-slot ${slot.reward || slot.more ? 'is-filled' : ''}`}
          style={{ left: `${slot.pos.left}%`, top: `${slot.pos.top}%` }}
          aria-label={slot.more ? `Và ${slot.more} phần thưởng nữa` : slot.reward ? `Phần thưởng: ${slot.reward.title}` : 'Thêm phần thưởng'}
          onClick={onOpen}
        >
          {slot.more ? (
            <b className="lpm-slot-more">+{slot.more}</b>
          ) : slot.reward ? (
            <img src={ICONS[slot.reward.type]} alt="" draggable={false} />
          ) : (
            <img src={GAMIFICATION_ASSETS.chestSlotPlus} alt="" draggable={false} />
          )}
        </button>
      ))}
      {active && (
        <button ref={pill} type="button" className={`lpm-chest-pill ${set ? 'is-set' : ''} ${active ? 'is-active' : ''}`} onClick={onOpen}>
          <span className="lpm-chest-pill-mark">{set ? <Icon name="check" /> : '!'}</span>
          {set ? (
            <strong>Kho báu · {rewards.length} phần thưởng</strong>
          ) : (
            <>
              <strong>Kho báu chưa có phần thưởng</strong>
              <em>Thiết lập ›</em>
            </>
          )}
        </button>
      )}
    </>
  )
}

/* ---------- side panel ---------- */

type Props = {
  draft: Draft
  onBack: () => void
  /** Replaces the rewards of the plan; every change is applied at once. */
  onRewards: (rewards: Reward[]) => void
}

function RewardIcon({ reward }: { reward: Reward }) {
  return <img className={`lpm-reward-icon ${reward.enabled === false ? 'is-off' : ''}`} src={ICONS[reward.type]} alt="" draggable={false} />
}

export function TreasurePanel({ draft, onBack, onRewards }: Props) {
  const rewards = draft.rewards ?? []
  const active = activeRewards(draft)
  const [editingId, setEditingId] = useState<number | null>(null)
  const editing = rewards.find(item => item.id === editingId)

  const patch = (id: number, values: Partial<Reward>) => onRewards(rewards.map(item => (item.id === id ? { ...item, ...values } : item)))
  const add = (template: (typeof TEMPLATES)[number]) => {
    const next: Reward = { ...template.make(), id: Date.now() }
    onRewards([...rewards, next])
    setEditingId(next.id)
  }

  if (editing) {
    return (
      <RewardEditor
        reward={editing}
        onChange={values => patch(editing.id, values)}
        onBack={() => setEditingId(null)}
        onDelete={() => {
          onRewards(rewards.filter(item => item.id !== editing.id))
          setEditingId(null)
        }}
      />
    )
  }

  return (
    <>
      <div className="lpm-body lpm-treasure">
        <div className="lpm-treasure-head">
          <div>
            <Crumbs items={[{ label: 'Lộ trình', onClick: onBack }, { label: 'Kho báu' }]} />
            <h2>Kho báu</h2>
            <p className="lpm-sub">Học sinh nhận sau khi hoàn thành toàn bộ lộ trình</p>
          </div>
          <img src={active.length > 0 ? GAMIFICATION_ASSETS.rewardChest : GAMIFICATION_ASSETS.rewardChestGray} alt="" draggable={false} />
        </div>

        <p className={`lpm-tr-state ${active.length > 0 ? 'is-set' : ''}`}>
          <span>{active.length > 0 ? <Icon name="check" /> : '!'}</span>
          {active.length > 0 ? `Đã thiết lập · ${active.length} phần thưởng đang bật` : 'Chưa thiết lập · thêm phần thưởng bên dưới'}
        </p>

        {rewards.length > 0 && (
          <ul className="lpm-tr-list">
            {rewards.map(reward => (
              <li key={reward.id} className={reward.enabled === false ? 'is-off' : ''}>
                <RewardIcon reward={reward} />
                <span className="lpm-tr-main">
                  <strong>{reward.title}</strong>
                  <small>{conditionSummary(reward.conditions)}</small>
                </span>
                <button type="button" className="lpm-tr-edit" onClick={() => setEditingId(reward.id)}>
                  Sửa
                </button>
                <Switch
                  size="small"
                  checked={reward.enabled !== false}
                  aria-label={`Bật ${reward.title}`}
                  onChange={checked => patch(reward.id, { enabled: checked })}
                />
              </li>
            ))}
          </ul>
        )}

        <h3 className="lpm-tr-add-title">Thêm phần thưởng</h3>
        <div className="lpm-tr-chips">
          {TEMPLATES.map(template => (
            <button key={template.key} type="button" onClick={() => add(template)}>
              + {template.label}
            </button>
          ))}
        </div>
        <p className="lpm-note">Mẫu có sẵn điều kiện, bạn chỉ cần chỉnh số.</p>
      </div>
      <Footer hint="" back={{ label: 'Tổng quan', run: onBack }} main={{ label: 'Lưu kho báu', run: onBack, tone: 'must' }} />
    </>
  )
}

/** One reward inside the side panel: name, optional description and the extra conditions; every change is saved at once. */
function RewardEditor({
  reward,
  onChange,
  onBack,
  onDelete,
}: {
  reward: Reward
  onChange: (values: Partial<Reward>) => void
  onBack: () => void
  onDelete: () => void
}) {
  const [showDescription, setShowDescription] = useState(!!reward.description)
  const any = isAny(reward.conditions)
  const used = new Set(reward.conditions.map(item => item.metric))
  const unused = METRIC_KEYS.filter(key => !used.has(key))
  const level = difficulty(reward.conditions)

  /** Writes the conditions with every one after the first linked the same way (VÀ for "tất cả", HOẶC for "một trong"). */
  const setConditions = (conditions: RewardCondition[], join: RewardJoin) =>
    onChange({ conditions: conditions.map((item, index) => ({ ...item, join: index === 0 ? undefined : join })) })
  const setValue = (id: number, raw: string) =>
    onChange({
      conditions: reward.conditions.map(item =>
        item.id === id ? { ...item, value: Math.min(METRICS[item.metric].max, Math.max(0, Number(raw) || 0)) } : item,
      ),
    })
  const addCondition = (metric: RewardMetric) =>
    setConditions([...reward.conditions, { id: Date.now(), metric, value: METRICS[metric].fallback }], any ? 'or' : 'and')
  const removeCondition = (id: number) =>
    setConditions(
      reward.conditions.filter(item => item.id !== id),
      any ? 'or' : 'and',
    )

  return (
    <>
      <div className="lpm-body lpm-body--list lpm-tr-editor">
        <button type="button" className="lpm-back" onClick={onBack}>
          ‹ Kho báu
        </button>
        <div className="lpm-tr-name">
          <RewardIcon reward={reward} />
          <div>
            <input
              aria-label="Tên phần thưởng"
              value={reward.title}
              placeholder="Tên phần thưởng"
              onChange={event => onChange({ title: event.target.value })}
              onBlur={() => !reward.title.trim() && onChange({ title: 'Phần thưởng mới' })}
            />
            {showDescription ? (
              <input
                className="lpm-tr-desc"
                aria-label="Mô tả"
                value={reward.description ?? ''}
                placeholder="Mô tả ngắn cho học sinh"
                onChange={event => onChange({ description: event.target.value })}
              />
            ) : (
              <button type="button" className="lpm-qedit-add" onClick={() => setShowDescription(true)}>
                + Thêm mô tả (không bắt buộc)
              </button>
            )}
          </div>
        </div>

        <h3>Điều kiện nhận thưởng</h3>
        <div className="lpm-tr-required">
          <Icon name="lock" />
          <span>Hoàn thành 100% lộ trình</span>
          <small>Bắt buộc</small>
        </div>

        <div className="lpm-tr-extra-head">
          <h3>
            Điều kiện thêm <small>(không bắt buộc)</small>
          </h3>
          {reward.conditions.length > 1 && (
            <div className="lpm-tr-join" role="radiogroup" aria-label="Cách kết hợp điều kiện">
              <button
                type="button"
                role="radio"
                aria-checked={!any}
                className={!any ? 'is-on' : ''}
                onClick={() => setConditions(reward.conditions, 'and')}
              >
                Đạt tất cả
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={any}
                className={any ? 'is-on' : ''}
                onClick={() => setConditions(reward.conditions, 'or')}
              >
                Đạt một trong
              </button>
            </div>
          )}
        </div>
        {reward.conditions.map(condition => {
          const info = METRICS[condition.metric]
          const hintUnit = info.unit === 'điểm' ? ' điểm' : info.unit.startsWith('%') ? '%' : ` ${info.unit}`
          return (
            <div key={condition.id} className="lpm-tr-cond">
              <span className="lpm-tr-cond-main">
                <strong>{info.label}</strong>
                <small>
                  Gợi ý {info.hint[0]} – {info.hint[1]}
                  {hintUnit}
                </small>
              </span>
              <span className="lpm-tr-cond-value">
                ≥
                <input
                  type="number"
                  min={0}
                  max={info.max}
                  aria-label={`${info.label}, giá trị tối thiểu`}
                  value={condition.value}
                  onChange={event => setValue(condition.id, event.target.value)}
                />
                <span>{info.unit}</span>
              </span>
              <button type="button" className="lpm-tr-remove" aria-label={`Bỏ điều kiện ${info.label}`} onClick={() => removeCondition(condition.id)}>
                ×
              </button>
            </div>
          )
        })}
        {unused.length > 0 && (
          <div className="lpm-tr-chips">
            {unused.map(key => (
              <button key={key} type="button" onClick={() => addCondition(key)}>
                + {METRICS[key].label}
              </button>
            ))}
          </div>
        )}
        <p className="lpm-note">Chỉ gồm các chỉ số hệ thống tự theo dõi trong lộ trình.</p>

        <section className="lpm-tr-summary" aria-label="Học sinh nhận khi">
          <small>Học sinh nhận khi</small>
          <p>{sentence(reward.conditions)}</p>
          <span>
            Mức khó <b className={`is-${level === 'Dễ' ? 'easy' : level === 'Khó' ? 'hard' : 'mid'}`}>{level}</b>
          </span>
        </section>
      </div>
      <Footer
        hint="Tự động lưu thay đổi"
        aside={{ label: 'Xóa phần thưởng', run: onDelete, danger: true }}
        main={{ label: 'Xong', run: onBack, tone: 'must' }}
      />
    </>
  )
}
