type Step = 1 | 2 | 3 | 4

interface Props {
  step: Step
  highestStep: Step
  onNavigate: (step: Step) => void
}

const stages = [
  { number: 1, title: 'Mục đích' },
  { number: 2, title: 'Thiết lập' },
  { number: 3, title: 'Xây dựng lộ trình' },
  { number: 4, title: 'Duyệt & giao' },
] as const

export function LearningPathProgress({ step, highestStep, onNavigate }: Props) {
  return (
    <nav className="lp-progress" aria-label="Các bước tạo lộ trình">
      <ol className="lp-progress-stages">
        {stages.map(stage => {
          const active = stage.number === step
          const complete = stage.number < step
          const available = stage.number <= highestStep
          return (
            <li
              key={stage.number}
              className={`lp-progress-stage ${active ? 'is-current' : complete ? 'is-complete' : 'is-upcoming'}`}
            >
              <button
                type="button"
                disabled={!available}
                aria-current={active ? 'step' : undefined}
                aria-label={`${stage.title}${complete ? ', đã hoàn thành' : active ? ', bước hiện tại' : ', chưa tới'}`}
                onClick={() => onNavigate(stage.number)}
              >
                <span className="lp-progress-number" aria-hidden="true">
                  {complete ? '✓' : stage.number}
                </span>
                <span className="lp-progress-copy">
                  <strong>{stage.title}</strong>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
