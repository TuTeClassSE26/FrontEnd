import type { ReactNode } from 'react'
import { BranchesOutlined, CheckCircleFilled, RocketOutlined, ToolOutlined } from '@ant-design/icons'
import type { Draft, PersonalGoal } from '../types/learningPath.types'

const goals: { value: PersonalGoal; icon: ReactNode; title: string; detail: string; draftGoal: string }[] = [
  {
    value: 'reinforce',
    icon: <ToolOutlined />,
    title: 'Củng cố',
    detail: 'Khắc phục lỗ hổng kiến thức',
    draftGoal: 'Củng cố lỗ hổng kiến thức',
  },
  {
    value: 'advance',
    icon: <RocketOutlined />,
    title: 'Nâng cao',
    detail: 'Phát triển và vận dụng chuyên sâu',
    draftGoal: 'Nâng cao năng lực vận dụng',
  },
  {
    value: 'combined',
    icon: <BranchesOutlined />,
    title: 'Củng cố + Nâng cao',
    detail: 'Củng cố nền tảng và phát triển năng lực',
    draftGoal: 'Củng cố và nâng cao',
  },
]

interface Props {
  draft: Draft
  update: (patch: Partial<Draft>) => void
}

export function LearningPathGoalPicker({ draft, update }: Props) {
  const activeValue = (goals.find(goal => goal.value === draft.personalGoal) ?? goals[0]).value

  const chooseGoal = (goal: (typeof goals)[number]) => {
    const lessons = draft.lessons.map(lesson => {
      const topics = lesson.topics?.map(topic => ({
        ...topic,
        selected:
          goal.value === 'combined' ||
          (goal.value === 'reinforce' ? topic.insight === 'attention' : topic.insight !== 'attention'),
      }))
      return { ...lesson, topics, selected: !!topics?.some(topic => topic.selected) }
    })
    update({ personalGoal: goal.value, goal: goal.draftGoal, selectionMode: 'priority', lessons })
  }

  return (
    <div className="lp-goals">
      <span className="lp-goals-label" id="lp-goals-label">
        Mục tiêu
      </span>
      <div className="lp-goals-list" role="radiogroup" aria-labelledby="lp-goals-label">
        {goals.map(goal => {
          const selected = goal.value === activeValue
          return (
            <button
              type="button"
              role="radio"
              title={goal.detail}
              aria-label={`${goal.title}: ${goal.detail}`}
              aria-checked={selected}
              key={goal.value}
              className={`lp-goal-card lp-goal-card--${goal.value}${selected ? ' is-selected' : ''}`}
              onClick={() => chooseGoal(goal)}
            >
              <span className="lp-goal-card-icon" aria-hidden="true">
                {goal.icon}
              </span>
              <span className="lp-goal-card-text">
                <b>{goal.title}</b>
                <small>{goal.detail}</small>
              </span>
              <CheckCircleFilled className="lp-goal-card-check" aria-hidden="true" />
            </button>
          )
        })}
      </div>
    </div>
  )
}
