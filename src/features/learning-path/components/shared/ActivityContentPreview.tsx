import { CheckCircleFilled } from '@ant-design/icons'
import { Empty, Tag } from 'antd'
import type { LearningActivity } from '../../types/learningPathApi.types'
import { levelLabel } from '../../utils/learningPathPresentation'
import { LearningPathRichText } from './LearningPathRichText'

/** Read-only view of an activity's content, answers included (teacher, or student after finishing). */
export function ActivityContentPreview({ activity }: { activity: LearningActivity }) {
  const { cards, pairs, questions } = activity.content

  if (cards?.length) {
    return (
      <ol className="lp-live-preview-list">
        {cards.map((card) => (
          <li key={card.id} className="lp-live-preview-card">
            <LearningPathRichText text={card.front} className="lp-live-strong" />
            <LearningPathRichText text={card.back} />
            {card.example && <p className="lp-live-muted">Ví dụ: {card.example}</p>}
            {card.commonMistake && <p className="lp-live-warn">Lỗi hay gặp: {card.commonMistake}</p>}
          </li>
        ))}
      </ol>
    )
  }

  if (pairs?.length) {
    return (
      <ul className="lp-live-preview-list">
        {pairs.map((pair) => (
          <li key={pair.leftId} className="lp-live-preview-pair">
            <b>{pair.left}</b>
            <span aria-hidden="true">↔</span>
            <span>{pair.right}</span>
          </li>
        ))}
      </ul>
    )
  }

  if (questions?.length) {
    return (
      <ol className="lp-live-preview-list">
        {questions.map((question) => (
          <li key={question.id} className="lp-live-preview-card">
            <span className="lp-live-tags">
              <Tag>{levelLabel[question.level] ?? question.level}</Tag>
              {question.source === 'AI' && <Tag color="purple">AI tạo</Tag>}
            </span>
            <LearningPathRichText text={question.content} />
            <ul className="lp-live-options">
              {question.options.map((option) => (
                <li key={option.id} className={option.isCorrect ? 'is-correct' : undefined}>
                  {option.isCorrect && <CheckCircleFilled aria-label="Đáp án đúng" />}
                  <LearningPathRichText text={option.content} />
                  {question.type === 'TRUE_FALSE' && <span className="lp-live-muted">{option.isCorrect ? 'Đúng' : 'Sai'}</span>}
                </li>
              ))}
            </ul>
            {question.hints.length > 0 && <p className="lp-live-muted">Gợi ý: {question.hints.join(' → ')}</p>}
            {question.explanation && <p className="lp-live-muted">Lời giải: {question.explanation}</p>}
          </li>
        ))}
      </ol>
    )
  }

  return <Empty description="Hoạt động này chưa có nội dung." />
}
