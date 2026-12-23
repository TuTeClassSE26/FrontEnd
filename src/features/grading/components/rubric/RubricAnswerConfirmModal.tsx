import { ArrowLeftOutlined,InfoCircleOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { answerFiles,answerText } from '../../utils/rubricEditor'
import { RubricDialog } from './RubricDialog'

export interface RubricAnswerCheckItem {
  /** "Câu 2" */
  label: string
  answer: string
}

interface Props {
  items: RubricAnswerCheckItem[]
  /** Step 2 of the whole-assignment flow; otherwise the single item is named in the subtitle. */
  batch?: boolean
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

const hasAnswer = (item: RubricAnswerCheckItem) => Boolean(answerText(item.answer).trim() || answerFiles(item.answer).trim())
const names = (items: RubricAnswerCheckItem[]) => items.map(item => item.label).join(', ')

/** The last reminder before a barem is generated while authoring: the answer in "Đáp án chuẩn" steers the whole barem. */
export function RubricConfirmBody({ items, batch, loading, onConfirm, onCancel }: Props) {
  const withAnswer = items.filter(hasAnswer)
  const withoutAnswer = items.filter(item => !hasAnswer(item))
  const answered = withAnswer.length > 0
  return (
    <>
      <div className="rubric-dialog__warning">
        <InfoCircleOutlined />
        <div>
          <strong>{answered ? 'Barem sẽ được tạo theo đáp án chuẩn' : batch ? 'Các câu này chưa có đáp án chuẩn' : 'Câu này chưa có đáp án chuẩn'}</strong>
          {answered
            ? 'Để barem chính xác nhất, thầy/cô vui lòng xem lại đề bài, hình vẽ (nếu có) và đáp án chuẩn trước khi tạo nhé.'
            : batch
              ? 'AI sẽ gợi ý đáp án và barem cho từng câu. Thầy/cô vui lòng xem lại đề bài, hình vẽ (nếu có) trước khi tạo, và kiểm tra từng kết quả sau khi tạo nhé.'
              : 'AI sẽ gợi ý đáp án và barem. Thầy/cô vui lòng xem lại đề bài, hình vẽ (nếu có) trước khi tạo, và kiểm tra kết quả sau khi tạo nhé.'}
        </div>
      </div>
      {batch && answered && <div className="rubric-dialog__list"><strong>Có đáp án chuẩn:</strong> {names(withAnswer)}</div>}
      {batch && answered && withoutAnswer.length > 0 && <div className="rubric-dialog__list"><strong>Chưa có đáp án chuẩn:</strong> {names(withoutAnswer)}</div>}
      <div className="rubric-dialog__footer">
        <Button icon={<ArrowLeftOutlined />} disabled={loading} onClick={onCancel}>Quay lại</Button>
        <Button type="primary" className="rubric-dialog__create" loading={loading} icon={<span aria-hidden="true">✦</span>} onClick={onConfirm}>Tạo barem</Button>
      </div>
    </>
  )
}

/** Single question; the whole-assignment flow puts the body in its own two-step dialog. */
export function RubricAnswerConfirmModal({ items, onConfirm, onCancel }: Pick<Props, 'items' | 'onConfirm' | 'onCancel'>) {
  return (
    <RubricDialog zIndex={1100} onCancel={onCancel} footer={null} subtitle={`${items[0].label} · Xem lại trước khi tạo`}>
      <RubricConfirmBody items={items} onConfirm={onConfirm} onCancel={onCancel} />
    </RubricDialog>
  )
}
