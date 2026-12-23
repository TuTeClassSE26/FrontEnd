import { ArrowLeftOutlined, ArrowRightOutlined } from '@ant-design/icons'
import { Button, Steps } from 'antd'
import { useCallback, useRef, useState } from 'react'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import type { AssignmentQuestion, UpdateAssignmentQuestionInput } from '../../../types/assignmentQuestion.types'
import { AssignmentEditorScreen, type SaveAllAssignmentDrafts } from '../editor/AssignmentEditorScreen'
import '../assignment-workflow.css'

interface MockPrePublishAssignmentEditorScreenProps {
  review: AssignmentReview
  onBack: () => void
  onPublishMock: () => void
  onSave: (questionId: string, input: UpdateAssignmentQuestionInput) => Promise<AssignmentQuestion>
  onSaveScores: (questions: Array<{ questionId: string; score: number }>) => Promise<unknown>
  onTitleChange: (title: string) => void
}
export function MockPrePublishAssignmentEditorScreen({ review, onBack, onPublishMock, onSave, onSaveScores, onTitleChange }: MockPrePublishAssignmentEditorScreenProps) {
  const [step, setStep] = useState<'editor' | 'settings'>('editor')
  const [saving, setSaving] = useState(false)
  const saveAllRef = useRef<SaveAllAssignmentDrafts | null>(null)
  const registerSaveAll = useCallback((handler: SaveAllAssignmentDrafts | null) => { saveAllRef.current = handler }, [])
  const moveToSettings = async () => {
    if (saving) return
    setSaving(true)
    const saved = await (saveAllRef.current?.() ?? Promise.resolve(true))
    setSaving(false)
    if (saved) setStep('settings')
  }

  return <main className="teacher-assignment-workflow teacher-exam-import teacher-exam-import--review assignment-source-workflow">
    <header className="teacher-exam-import__review-head">
      <button type="button" aria-label="Quay lại danh sách bài tập" onClick={onBack}><ArrowLeftOutlined /></button>
      <div className="teacher-assignment-workflow__heading">
        <span>BẢN NHÁP MẪU</span>
        <input aria-label="Tên bài tập" value={review.job.examName} onChange={(event) => onTitleChange(event.target.value)} />
        <p>{review.className} · {review.subjectName} · 25 câu để kiểm tra giao diện trước xuất bản</p>
      </div>
      <div className="teacher-assignment-workflow__controls">
        <div className="teacher-assignment-workflow__leading-action" />
        <Steps size="small" className="teacher-assignment-workflow__steps" current={step === 'editor' ? 0 : 1} items={[{ title: 'Chỉnh sửa đề', onClick: () => setStep('editor') }, { title: 'Thiết lập & xuất bản', onClick: () => void moveToSettings() }]} />
        <div className="teacher-assignment-workflow__header-actions">{step === 'editor' && <Button type="primary" icon={<ArrowRightOutlined />} iconPlacement="end" loading={saving} onClick={() => void moveToSettings()}>Tiếp: Thiết lập bài tập</Button>}</div>
      </div>
    </header>
    {step === 'editor' ? <AssignmentEditorScreen
      sourceEditing
      review={review}
      onDirtyChange={() => undefined}
      onRegisterSaveAll={registerSaveAll}
      onSave={onSave}
      onSaveScores={onSaveScores}
    /> : <section className="teacher-assignment-workflow__settings-step">
      <header><span>THIẾT LẬP & XUẤT BẢN</span><h2>Xác nhận đề nháp mock</h2><p>Đây là dữ liệu frontend để kiểm tra giao diện; không gửi lên AI Service hoặc Backend.</p></header>
      <div className="teacher-assignment-workflow__settings-layout">
        <section className="teacher-assignment-workflow__settings-summary">
          <dl>
            <div><dt>Tiêu đề</dt><dd>{review.job.examName}</dd></div>
            <div><dt>Lớp áp dụng</dt><dd>{review.className}</dd></div>
            <div><dt>Môn học</dt><dd>{review.subjectName}</dd></div>
            <div><dt>Số câu</dt><dd>{review.questions.length} câu</dd></div>
            <div><dt>Tổng điểm</dt><dd>{Number(review.questions.reduce((total, question) => total + (question.score ?? 0), 0).toFixed(1))} điểm</dd></div>
          </dl>
        </section>
      </div>
      <div className="teacher-assignment-workflow__review-actions"><Button onClick={() => setStep('editor')}>Quay lại chỉnh sửa</Button><Button type="primary" onClick={onPublishMock}>Xuất bản mock</Button></div>
    </section>}
  </main>
}
