import { ArrowLeftOutlined, ArrowRightOutlined, SendOutlined } from '@ant-design/icons'
import { Button, Input, InputNumber, Steps } from 'antd'
import { useState } from 'react'
import type { MockAssignmentEditorData } from '@/mocks/assignments/restoredAssignmentEditor.mock-data'
import type { AssignmentQuestionDraft } from '../../../types/assignmentQuestion.types'
import { QuestionEditor } from '../editor/QuestionEditor'
import '../assignment-workflow.css'
import './restored-assignment-editor.css'

interface RestoredAssignmentEditorScreenProps {
  mode: 'restored' | 'pre_publish_mock'
  data: MockAssignmentEditorData
  title: string
  questions: AssignmentQuestionDraft[]
  deadline: string
  durationMinutes: number
  onBack: () => void
  onTitleChange: (value: string) => void
  onQuestionChange: (questionId: string, question: AssignmentQuestionDraft) => void
  onDeadlineChange: (value: string) => void
  onDurationChange: (value: number) => void
  onPublish: () => void
}

export function RestoredAssignmentEditorScreen(props: RestoredAssignmentEditorScreenProps) {
  const [step, setStep] = useState<0 | 1>(0)
  const [savedQuestionIds, setSavedQuestionIds] = useState<Set<string>>(() => new Set())
  const restored = props.mode === 'restored'
  const editorLabel = restored ? 'BẢN NHÁP ĐÃ KHÔI PHỤC' : 'BẢN NHÁP MẪU'
  const editorSubtitle = restored ? 'Chỉnh sửa trước khi xuất bản lại' : 'Đề mock 25 câu để kiểm tra giao diện trước xuất bản'
  const settingsTitle = restored ? 'Xác nhận bài tập đã khôi phục' : 'Xác nhận đề nháp mock'
  const settingsDescription = restored ? 'Kiểm tra thông tin trước khi phát hành lại cho học sinh.' : 'Kiểm tra giao diện thiết lập trước khi xuất bản. Dữ liệu này không được gửi lên hệ thống.'
  const publishLabel = restored ? 'Xuất bản lại' : 'Xuất bản mock'

  const changeQuestion = (questionId: string, question: AssignmentQuestionDraft) => {
    setSavedQuestionIds((current) => {
      const next = new Set(current)
      next.delete(questionId)
      return next
    })
    props.onQuestionChange(questionId, question)
  }

  return <main className="teacher-assignment-workflow restored-assignment-editor">
    <header className="restored-assignment-editor__head">
      <button type="button" aria-label="Quay lại danh sách bài tập" onClick={props.onBack}><ArrowLeftOutlined /></button>
      <div><span>{editorLabel}</span><h1>{props.title || 'Bài tập chưa có tên'}</h1><p>{props.data.className} · {props.data.subjectName} · {editorSubtitle}</p></div>
      <Steps size="small" current={step} items={[{ title: 'Chỉnh sửa đề', onClick: () => setStep(0) }, { title: 'Thiết lập & xuất bản', onClick: () => setStep(1) }]} />
    </header>

    {step === 0 ? <section className="restored-assignment-editor__editor">
      <header><div><span>CHỈNH SỬA ĐỀ</span><h2>Hoàn thiện nội dung bài tập</h2><p>Các thay đổi trong màn hình này chỉ là dữ liệu mock của phiên hiện tại.</p></div><Button type="primary" icon={<ArrowRightOutlined />} iconPlacement="end" onClick={() => setStep(1)}>Tiếp: Thiết lập bài tập</Button></header>
      <label className="restored-assignment-editor__title-field">Tên bài tập<Input value={props.title} onChange={(event) => props.onTitleChange(event.target.value)} /></label>
      <div className="restored-assignment-editor__question-list">
        {props.questions.map((question) => <QuestionEditor
          key={question.questionId}
          question={question}
          dirty={!savedQuestionIds.has(question.questionId)}
          isSaving={false}
          errorMessage={null}
          onChange={(nextQuestion) => changeQuestion(question.questionId, nextQuestion)}
          onSave={async () => { setSavedQuestionIds((current) => new Set(current).add(question.questionId)) }}
        />)}
      </div>
    </section> : <section className="teacher-assignment-workflow__settings-step restored-assignment-editor__settings">
      <header><span>THIẾT LẬP & XUẤT BẢN</span><h2>{settingsTitle}</h2><p>{settingsDescription}</p></header>
      <dl>
        <div className="is-editable"><dt>Tiêu đề</dt><dd><Input value={props.title} onChange={(event) => props.onTitleChange(event.target.value)} /></dd></div>
        <div><dt>Lớp áp dụng</dt><dd>{props.data.className}</dd></div>
        <div><dt>Môn học</dt><dd>{props.data.subjectName}</dd></div>
        <div><dt>Buổi học</dt><dd>{props.data.sessionLabel}</dd></div>
        <div className="is-editable"><dt>Hạn làm bài</dt><dd><Input aria-label="Hạn làm bài" type="datetime-local" value={props.deadline} onChange={(event) => props.onDeadlineChange(event.target.value)} /></dd></div>
        <div className="is-editable"><dt>Thời lượng</dt><dd><InputNumber aria-label="Thời lượng làm bài" min={1} precision={0} value={props.durationMinutes} onChange={(value) => { if (typeof value === 'number') props.onDurationChange(value) }} /><span>phút</span></dd></div>
      </dl>
      <footer><Button icon={<ArrowLeftOutlined />} onClick={() => setStep(0)}>Quay lại chỉnh sửa</Button><Button type="primary" icon={<SendOutlined />} onClick={props.onPublish} disabled={!props.title.trim()}>{publishLabel}</Button></footer>
    </section>}
  </main>
}
