import { useState } from 'react'
import { InfoCircleOutlined, SendOutlined } from '@ant-design/icons'

interface Props { total: number; currentIndex: number; answeredIds: Set<string>; questionIds: string[]; flaggedIds: Set<string>; onSelect: (index: number) => void; onSubmit: () => void }
export function AttemptQuestionNavigator({ total, currentIndex, answeredIds, questionIds, flaggedIds, onSelect, onSubmit }: Props) {
  const [isExpanded, setIsExpanded] = useState(false)
  const isLargeSet = total >= 30
  const visibleIds = isLargeSet && !isExpanded ? questionIds.slice(0, 10) : questionIds

  return (
    <aside className="attempt-sidebar">
      <h2>Danh sách câu hỏi</h2>
      <div className={`attempt-question-grid${isLargeSet ? ' is-large-set' : ''}`}>
        {visibleIds.map((id) => {
          const index = questionIds.indexOf(id)
          return (
            <button
              type="button"
              key={id}
              className={`${answeredIds.has(id) ? 'is-answered' : ''}${currentIndex === index ? ' is-current' : ''}${flaggedIds.has(id) ? ' is-flagged' : ''}`}
              onClick={() => onSelect(index)}
            >
              {index + 1}
            </button>
          )
        })}
      </div>
      {isLargeSet && (
        <button type="button" className="attempt-toggle-grid" onClick={() => setIsExpanded((prev) => !prev)}>
          {isExpanded ? 'Thu gọn' : 'Xem tất cả'}
        </button>
      )}
      <div className="attempt-legend">
        <span><i className="answered" />Đã làm</span>
        <span><i className="current" />Đang làm</span>
        <span><i />Chưa làm</span>
        <span><i className="flagged" />Đánh dấu</span>
      </div>
      {!isExpanded && (
        <div className="attempt-note">
          <strong><InfoCircleOutlined /> Lưu ý</strong>
          <p>• Bạn có thể chuyển giữa các câu hỏi bằng cách nhấn vào số câu bên trên.</p>
          <p>• Bài làm sẽ được lưu tự động.</p>
        </div>
      )}
      <button type="button" className="attempt-submit" onClick={onSubmit}><SendOutlined /> Nộp bài</button>
      <small>{total} câu hỏi</small>
    </aside>
  )
}
