import type { Draft, Purpose } from '../types/learningPath.types'
import { Button } from './LearningPathButton'

interface Props {
  draft: Draft
  update: (patch: Partial<Draft>) => void
  onContinue: () => void
}

const choices = [
  {
    id: 'review',
    eyebrow: 'Cho lớp / nhóm',
    title: 'Ôn tập theo giai đoạn',
    description: 'Một đích chung, tiến theo từng tuần.',
    tags: ['Cả lớp hoặc nhóm', 'Lịch theo tuần'],
  },
  {
    id: 'personal',
    eyebrow: 'Cho một học sinh',
    title: 'Củng cố / Nâng cao cá nhân',
    description: 'Một nhịp riêng, đúng năng lực của em.',
    tags: ['1 học sinh', 'Theo hồ sơ năng lực'],
  },
] as const

function ReviewArt() {
  return (
    <svg className="lp-purpose-art" viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <circle cx="372" cy="18" r="70" fill="#fff" opacity=".12" />
      <circle cx="20" cy="150" r="60" fill="#000" opacity=".08" />
      <path
        d="M232 112 C 262 112, 262 96, 288 96"
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeDasharray="2 7"
        strokeLinecap="round"
        opacity=".8"
      />
      <g className="lp-purpose-art-card">
        <rect x="30" y="22" width="224" height="118" rx="16" fill="#fff" />
        <circle cx="54" cy="46" r="11" fill="#ed6818" />
        <circle cx="70" cy="46" r="11" fill="#0b2f66" stroke="#fff" strokeWidth="2.5" />
        <circle cx="86" cy="46" r="11" fill="#ffc23d" stroke="#fff" strokeWidth="2.5" />
        <rect x="108" y="38" width="78" height="7" rx="3.5" fill="#d7dfeb" />
        <rect x="108" y="50" width="48" height="6" rx="3" fill="#e8edf5" />
        <rect x="196" y="35" width="46" height="22" rx="11" fill="#eaf2ff" />
        <text x="219" y="50" textAnchor="middle" className="lp-purpose-art-text" fill="#1a56a8">
          3 tuần
        </text>
        <rect x="46" y="70" width="46" height="9" rx="4.5" fill="#2f6fd6" />
        <rect x="100" y="70" width="46" height="9" rx="4.5" fill="#7fa9ec" />
        <rect x="154" y="70" width="46" height="9" rx="4.5" fill="#cfe0f8" />
        <rect x="208" y="70" width="32" height="9" rx="4.5" fill="#e8edf5" />
        <line x1="62" y1="104" x2="226" y2="104" stroke="#e3e9f2" strokeWidth="3" />
        <line x1="62" y1="104" x2="144" y2="104" stroke="#2f6fd6" strokeWidth="3" />
        <circle cx="62" cy="104" r="10" fill="#2f6fd6" />
        <path
          d="M57.5 104.5 l3.3 3.3 l6-6.6"
          fill="none"
          stroke="#fff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="144" cy="104" r="10" fill="#fff" stroke="#2f6fd6" strokeWidth="3.5" />
        <circle cx="144" cy="104" r="3.2" fill="#2f6fd6" />
        <circle cx="226" cy="104" r="10" fill="#fff" stroke="#d3dbe8" strokeWidth="3.5" />
        <text x="62" y="130" textAnchor="middle" className="lp-purpose-art-text" fill="#0b2f66">
          T1
        </text>
        <text x="144" y="130" textAnchor="middle" className="lp-purpose-art-text" fill="#0b2f66">
          T2
        </text>
        <text x="226" y="130" textAnchor="middle" className="lp-purpose-art-text" fill="#8a97a8">
          T3
        </text>
      </g>
      <g className="lp-purpose-art-float">
        <rect x="284" y="66" width="86" height="64" rx="16" fill="#0b2f66" />
        <path
          d="M306 114 V84 M306 85 h22 l-5 7 5 7 h-22"
          fill="#ffc23d"
          stroke="#ffc23d"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="338" y="82" width="20" height="5" rx="2.5" fill="#fff" opacity=".85" />
        <rect x="338" y="93" width="14" height="5" rx="2.5" fill="#fff" opacity=".5" />
        <text x="327" y="118" textAnchor="middle" className="lp-purpose-art-text" fill="#ffc23d">
          Đích
        </text>
      </g>
      <g className="lp-purpose-art-float lp-purpose-art-float--late">
        <rect x="304" y="20" width="44" height="40" rx="12" fill="#ffc23d" />
        <rect x="304" y="20" width="44" height="12" rx="6" fill="#0b2f66" opacity=".16" />
        <g fill="#0b2f66">
          <rect x="312" y="38" width="6" height="6" rx="1.5" />
          <rect x="323" y="38" width="6" height="6" rx="1.5" />
          <rect x="334" y="38" width="6" height="6" rx="1.5" />
          <rect x="312" y="48" width="6" height="6" rx="1.5" />
          <rect x="323" y="48" width="6" height="6" rx="1.5" opacity=".4" />
        </g>
      </g>
    </svg>
  )
}

function PersonalArt() {
  return (
    <svg className="lp-purpose-art" viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <circle cx="26" cy="14" r="70" fill="#fff" opacity=".1" />
      <circle cx="384" cy="150" r="64" fill="#fff" opacity=".08" />
      <g className="lp-purpose-art-card">
        <rect x="28" y="22" width="156" height="118" rx="16" fill="#fff" />
        <circle cx="56" cy="50" r="17" fill="#ed6818" />
        <circle cx="56" cy="45" r="6" fill="#fff" />
        <path d="M44 61 a12 10 0 0 1 24 0 z" fill="#fff" />
        <rect x="80" y="40" width="64" height="8" rx="4" fill="#0b2f66" />
        <rect x="80" y="54" width="42" height="6" rx="3" fill="#d7dfeb" />
        <text x="44" y="86" className="lp-purpose-art-text lp-purpose-art-text--sm" fill="#5b6e87">
          Đại số
        </text>
        <rect x="92" y="79" width="76" height="8" rx="4" fill="#e8edf5" />
        <rect x="92" y="79" width="58" height="8" rx="4" fill="#ed6818" />
        <text x="44" y="104" className="lp-purpose-art-text lp-purpose-art-text--sm" fill="#5b6e87">
          Hàm số
        </text>
        <rect x="92" y="97" width="76" height="8" rx="4" fill="#e8edf5" />
        <rect x="92" y="97" width="30" height="8" rx="4" fill="#2f6fd6" />
        <text x="44" y="122" className="lp-purpose-art-text lp-purpose-art-text--sm" fill="#5b6e87">
          Hình học
        </text>
        <rect x="92" y="115" width="76" height="8" rx="4" fill="#e8edf5" />
        <rect x="92" y="115" width="46" height="8" rx="4" fill="#ffc23d" />
      </g>
      <g className="lp-purpose-art-float">
        <circle cx="248" cy="82" r="44" fill="#fff" />
        <circle cx="248" cy="82" r="32" fill="none" stroke="#e3e9f2" strokeWidth="9" />
        <circle
          cx="248"
          cy="82"
          r="32"
          fill="none"
          stroke="#ed6818"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray="150 201"
          transform="rotate(-90 248 82)"
        />
        <text x="248" y="86" textAnchor="middle" className="lp-purpose-art-text lp-purpose-art-text--lg" fill="#0b2f66">
          8.0
        </text>
        <text x="248" y="99" textAnchor="middle" className="lp-purpose-art-text lp-purpose-art-text--xs" fill="#8a97a8">
          mục tiêu
        </text>
      </g>
      <g className="lp-purpose-art-float lp-purpose-art-float--late">
        <rect x="306" y="34" width="76" height="26" rx="13" fill="#ffc23d" />
        <text x="344" y="51" textAnchor="middle" className="lp-purpose-art-text" fill="#0b2f66">
          Nâng cao
        </text>
        <rect x="298" y="104" width="76" height="26" rx="13" fill="#0b2f66" />
        <text x="336" y="121" textAnchor="middle" className="lp-purpose-art-text" fill="#fff">
          Củng cố
        </text>
        <path
          d="M312 92 l14-14 l9 9 l17-18"
          fill="none"
          stroke="#fff"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity=".9"
        />
        <path
          d="M342 69 h10 v10"
          fill="none"
          stroke="#fff"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity=".9"
        />
      </g>
    </svg>
  )
}

export function LearningPathPurpose({ draft, update, onContinue }: Props) {
  const setPurpose = (purpose: Purpose) => {
    if (purpose === draft.purpose) return
    const lessons = draft.lessons.map(lesson => {
      const topics = lesson.topics?.map(topic => ({
        ...topic,
        selected: purpose === 'review' || topic.insight === 'attention',
      }))
      return { ...lesson, topics, selected: !!topics?.some(topic => topic.selected) }
    })
    update({
      purpose,
      lessons,
      goal: purpose === 'personal' ? 'Củng cố lỗ hổng kiến thức' : 'Ôn tập theo trọng tâm',
      personalGoal: 'reinforce',
      selectionMode: 'priority',
      name:
        purpose === 'personal' ? `Lộ trình cá nhân · ${draft.student}` : `Ôn tập ${draft.subject} · ${draft.period}`,
    })
  }
  const current = choices.find(choice => choice.id === draft.purpose)

  return (
    <section className="lp-purpose-page" aria-label="Chọn mục đích lộ trình">
      <div className="lp-purpose-page-options" role="group" aria-label="Mục đích lộ trình">
        {choices.map((choice, index) => {
          const selected = draft.purpose === choice.id
          return (
            <button
              key={choice.id}
              type="button"
              className={`lp-purpose-page-option lp-purpose-page-option--${choice.id} ${selected ? 'selected' : ''}`}
              aria-pressed={selected}
              onClick={() => setPurpose(choice.id)}
            >
              <span className="lp-purpose-card-art" aria-hidden="true">
                {choice.id === 'review' ? <ReviewArt /> : <PersonalArt />}
                <span className="lp-purpose-card-number">{String(index + 1).padStart(2, '0')}</span>
                <span className="lp-purpose-card-check">✓</span>
              </span>
              <span className="lp-purpose-card-content">
                <span className="lp-purpose-option-eyebrow">{choice.eyebrow}</span>
                <strong>{choice.title}</strong>
                <span className="lp-purpose-option-description">{choice.description}</span>
                <span className="lp-purpose-card-tags">
                  {choice.tags.map(tag => (
                    <span key={tag}>{tag}</span>
                  ))}
                </span>
              </span>
              <span className="lp-purpose-card-select" aria-hidden="true">
                <span>{selected ? 'Đã chọn hướng này' : 'Chọn hướng này'}</span>
                <span className="lp-purpose-card-arrow">{selected ? '✓' : '→'}</span>
              </span>
            </button>
          )
        })}
      </div>
      <footer className={`lp-purpose-page-footer lp-purpose-page-footer--${draft.purpose}`}>
        <div>
          <span className="lp-purpose-footer-dot" aria-hidden="true">
            ✓
          </span>
          <span className="lp-purpose-footer-copy">
            <small>Hướng đã chọn</small>
            <span>
              Đã chọn: <strong>{current?.title}</strong>
            </span>
          </span>
        </div>
        <Button kind="primary" onClick={onContinue}>
          Tiếp tục thiết lập <span aria-hidden="true">→</span>
        </Button>
      </footer>
    </section>
  )
}
