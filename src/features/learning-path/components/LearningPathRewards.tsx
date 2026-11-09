import { useState } from 'react'
import { Switch } from 'antd'
import {
  CheckOutlined,
  DeleteOutlined,
  EditOutlined,
  FileTextOutlined,
  GiftOutlined,
  PlusOutlined,
  StarFilled,
  SwapOutlined,
} from '@ant-design/icons'
import type { Reward, RewardCondition, RewardMetric } from '../types/learningPath.types'
import { LearningPathModal } from './LearningPathModal'

interface Props {
  rewards: Reward[]
  onSave: (rewards: Reward[]) => void
  onClose: () => void
}

const metrics: Record<RewardMetric, { label: string; unit: string; fallback: number; max: number }> = {
  completion: { label: 'Tỷ lệ nhiệm vụ hoàn thành', unit: '%', fallback: 80, max: 100 },
  average: { label: 'Điểm trung bình bài kiểm tra', unit: 'điểm', fallback: 7, max: 10 },
  finished: { label: 'Số bài hoàn thành', unit: 'bài', fallback: 5, max: 100 },
  attendance: { label: 'Tỷ lệ tham gia buổi học', unit: '%', fallback: 90, max: 100 },
}
const metricKeys = Object.keys(metrics) as RewardMetric[]

const joinText = { and: 'VÀ', or: 'HOẶC' } as const
const joinOf = (condition: RewardCondition) => condition.join ?? 'and'

const iconOf = (type: Reward['type']) =>
  type === 'Voucher' ? <GiftOutlined /> : type === 'Huy hiệu' ? <StarFilled /> : <FileTextOutlined />

function ConditionText({ condition }: { condition: RewardCondition }) {
  const metric = metrics[condition.metric]
  return (
    <>
      {metric.label} ≥{' '}
      <b>
        {condition.value} {metric.unit}
      </b>
    </>
  )
}

/** Right-hand drawer to create and tune the rewards of a plan; nothing is applied until "Lưu thay đổi". */
export function LearningPathRewards({ rewards, onSave, onClose }: Props) {
  const [list, setList] = useState<Reward[]>(rewards)
  const [selectedId, setSelectedId] = useState(rewards[0]?.id ?? 0)
  const [editingId, setEditingId] = useState<number | null>(null)
  const selected = list.find(item => item.id === selectedId)

  const patch = (id: number, values: Partial<Reward>) =>
    setList(current => current.map(item => (item.id === id ? { ...item, ...values } : item)))
  const patchCondition = (condition: RewardCondition, values: Partial<RewardCondition>) =>
    selected &&
    patch(selected.id, {
      conditions: selected.conditions.map(item => (item.id === condition.id ? { ...item, ...values } : item)),
    })
  const addReward = () => {
    const next: Reward = { id: Date.now(), title: 'Phần thưởng mới', type: 'Huy hiệu', enabled: true, conditions: [] }
    setList(current => [...current, next])
    setSelectedId(next.id)
    setEditingId(null)
  }
  const removeReward = () => {
    if (!selected) return
    const rest = list.filter(item => item.id !== selected.id)
    setList(rest)
    setSelectedId(rest[0]?.id ?? 0)
    setEditingId(null)
  }
  const addCondition = () => {
    if (!selected) return
    const used = new Set(selected.conditions.map(item => item.metric))
    const metric = metricKeys.find(key => !used.has(key)) ?? 'completion'
    const condition: RewardCondition = { id: Date.now(), metric, value: metrics[metric].fallback }
    patch(selected.id, { conditions: [...selected.conditions, condition] })
    setEditingId(condition.id)
  }
  const valid = list.every(item => item.title.trim().length > 0)

  return (
    <LearningPathModal
      title="Phần thưởng học tập"
      width={640}
      onClose={onClose}
      footer={
        <>
          {selected && (
            <button
              type="button"
              className="lp-m-btn is-danger-outline"
              aria-label="Xóa phần thưởng"
              title="Xóa phần thưởng"
              onClick={removeReward}
            >
              <DeleteOutlined aria-hidden="true" />
            </button>
          )}
          <span className="lp-m-spacer" />
          <button type="button" className="lp-m-btn" onClick={onClose}>
            Hủy
          </button>
          <button
            type="button"
            className="lp-m-btn is-primary"
            disabled={!valid}
            onClick={() => onSave(list.map(item => ({ ...item, title: item.title.trim() })))}
          >
            Lưu
          </button>
        </>
      }
    >
      <div className="lp-rw">
        <aside className="lp-rw-list" aria-label="Danh sách phần thưởng">
          <h3>Phần thưởng</h3>
          <ul>
            {list.map(reward => (
              <li key={reward.id} className={reward.id === selectedId ? 'is-active' : ''}>
                <button
                  type="button"
                  className="lp-rw-item"
                  aria-pressed={reward.id === selectedId}
                  onClick={() => {
                    setSelectedId(reward.id)
                    setEditingId(null)
                  }}
                >
                  <span className={`lp-rw-icon is-${reward.type === 'Voucher' ? 'gift' : reward.type === 'Huy hiệu' ? 'star' : 'paper'}`}>
                    {iconOf(reward.type)}
                  </span>
                  <span className="lp-rw-name">
                    <b>{reward.title || 'Chưa đặt tên'}</b>
                    <small>{reward.conditions.length} điều kiện</small>
                  </span>
                </button>
                <Switch
                  size="small"
                  aria-label={`Bật ${reward.title}`}
                  checked={reward.enabled !== false}
                  onChange={checked => patch(reward.id, { enabled: checked })}
                />
              </li>
            ))}
          </ul>
          <button type="button" className="lp-rw-add" onClick={addReward}>
            <PlusOutlined aria-hidden="true" /> Thêm phần thưởng
          </button>
        </aside>

        {selected ? (
          <div className="lp-rw-detail">
            <section>
              <h3>Thông tin</h3>
              <label className="lp-m-field">
                <span className="lp-m-label">
                  Tên phần thưởng <em>*</em>
                </span>
                <input
                  aria-label="Tên phần thưởng"
                  value={selected.title}
                  onChange={event => patch(selected.id, { title: event.target.value })}
                />
              </label>
              <label className="lp-m-field">
                <span className="lp-m-label">
                  Mô tả <i>(tùy chọn)</i>
                </span>
                <textarea
                  aria-label="Mô tả"
                  rows={3}
                  value={selected.description ?? ''}
                  onChange={event => patch(selected.id, { description: event.target.value })}
                />
              </label>
            </section>

            <section>
              <h3>Điều kiện đạt thưởng</h3>
              <ol className="lp-rw-conditions">
                {selected.conditions.map((condition, index) => (
                  <li key={condition.id}>
                    {index > 0 && (
                      <div className="lp-rw-and">
                        <button
                          type="button"
                          className={`lp-rw-join is-${joinOf(condition)}`}
                          aria-label={`Nối điều kiện ${index} và ${index + 1} bằng ${joinText[joinOf(condition)]}, bấm để đổi`}
                          onClick={() => patchCondition(condition, { join: joinOf(condition) === 'and' ? 'or' : 'and' })}
                        >
                          {joinText[joinOf(condition)]}
                          <SwapOutlined aria-hidden="true" />
                        </button>
                      </div>
                    )}
                    {editingId === condition.id ? (
                      <div className="lp-rw-condition is-editing">
                        <select
                          aria-label="Chỉ số"
                          value={condition.metric}
                          onChange={event => {
                            const metric = event.target.value as RewardMetric
                            patchCondition(condition, { metric, value: metrics[metric].fallback })
                          }}
                        >
                          {metricKeys.map(key => (
                            <option key={key} value={key}>
                              {metrics[key].label}
                            </option>
                          ))}
                        </select>
                        <span>≥</span>
                        <input
                          type="number"
                          aria-label="Ngưỡng"
                          min={0}
                          max={metrics[condition.metric].max}
                          value={condition.value}
                          onChange={event =>
                            patchCondition(condition, {
                              value: Math.min(metrics[condition.metric].max, Math.max(0, Number(event.target.value) || 0)),
                            })
                          }
                        />
                        <span>{metrics[condition.metric].unit}</span>
                        <button
                          type="button"
                          className="lp-rw-icon-btn"
                          aria-label="Xong"
                          onClick={() => setEditingId(null)}
                        >
                          <CheckOutlined aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <div className="lp-rw-condition">
                        <b className="lp-rw-no">{index + 1}</b>
                        <span className="lp-rw-condition-text">
                          <ConditionText condition={condition} />
                        </span>
                        <button
                          type="button"
                          className="lp-rw-icon-btn"
                          aria-label={`Sửa điều kiện ${index + 1}`}
                          onClick={() => setEditingId(condition.id)}
                        >
                          <EditOutlined aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="lp-rw-icon-btn is-danger"
                          aria-label={`Xóa điều kiện ${index + 1}`}
                          onClick={() =>
                            patch(selected.id, { conditions: selected.conditions.filter(item => item.id !== condition.id) })
                          }
                        >
                          <DeleteOutlined aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ol>
              <button type="button" className="lp-rw-add-condition" onClick={addCondition}>
                <PlusOutlined aria-hidden="true" /> Thêm điều kiện
              </button>
            </section>

            <section>
              <h3>Xem trước</h3>
              <div className="lp-rw-preview">
                <p>
                  Học sinh nhận <b>{selected.title || 'phần thưởng'}</b>{' '}
                  {selected.conditions.length > 0 ? 'khi:' : 'khi hoàn thành lộ trình.'}
                </p>
                {selected.conditions.length > 0 && (
                  <ul>
                    {selected.conditions.map((condition, index) => (
                      <li key={condition.id}>
                        <em className={`is-${index > 0 ? joinOf(condition) : 'first'}`}>
                          {index > 0 ? joinText[joinOf(condition)] : ''}
                        </em>
                        <b>
                          <ConditionText condition={condition} />
                        </b>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        ) : (
          <div className="lp-rw-detail lp-rw-empty">Chưa có phần thưởng nào. Bấm “Thêm phần thưởng” để bắt đầu.</div>
        )}
      </div>
    </LearningPathModal>
  )
}
