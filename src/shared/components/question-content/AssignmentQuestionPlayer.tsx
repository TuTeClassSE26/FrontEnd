import { BookOutlined, DeleteOutlined, LeftOutlined, PlusOutlined, RightOutlined } from '@ant-design/icons'
import { Image } from 'antd'
import type { ReactNode } from 'react'
import type { PublishedStemVisual } from '@/shared/types/publishedStemVisual.types'
import { useContext, useRef } from 'react'
import { AssignmentRichContent } from './AssignmentRichContent'
import { parseTrueFalseAnswer } from './trueFalseAnswer'
import {
  AssignmentDocumentPreviewContext,
  essayAttachmentDocumentTarget,
} from './assignmentDocumentPreview'
import './assignment-question-player.css'

export interface AssignmentQuestionPlayerOption {
  optionId: string
  label: string
  content: string
  isCorrect?: boolean
}

export interface AssignmentQuestionPlayerFile {
  attachmentId: string
  originalName: string
  contentType: string
  url: string
  previewUrl?: string | null
}

interface AssignmentQuestionPlayerProps {
  mode?: 'interactive' | 'readonly' | 'answerKey'
  questionType?: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'ESSAY'
  selectionMode?: 'SINGLE' | 'MULTIPLE'
  questionNumber: number
  questionLabel?: string
  score?: number
  content: string
  visual?: PublishedStemVisual | null
  afterStem?: ReactNode
  imageKey?: string | null
  imageUrl?: string | null
  figureUrls?: Record<string, string> | null
  figurePreviewUrls?: Record<string, string> | null
  options: AssignmentQuestionPlayerOption[]
  selectedOptionId?: string
  answerText?: string
  renderEssayEditor?: (props: { label: string; value: string; onChange: (value: string) => void }) => ReactNode
  essayFiles?: AssignmentQuestionPlayerFile[]
  uploadingEssayFile?: boolean
  flagged: boolean
  isFirst: boolean
  isLast: boolean
  showNavigation?: boolean
  headerExtra?: ReactNode
  unsupportedMessage?: string
  statementVerdicts?: Record<string, boolean>
  onStatementVerdict?: (optionId: string, value: boolean) => void
  onSelectOption?: (optionId: string) => void
  onToggleCorrect?: (optionId: string) => void
  onAnswerTextChange?: (answerText: string) => void
  onFilePickerOpen?: () => void
  onFilePickerClose?: () => void
  onUploadEssayFile?: (file: File) => void
  onDeleteEssayFile?: (attachmentId: string) => void
  onToggleFlag?: () => void
  onPrevious: () => void
  onNext: () => void
}

const ESSAY_FILE_ACCEPT = 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp,application/pdf,.pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document'

function essayFileKind(file: AssignmentQuestionPlayerFile) {
  if (file.contentType.startsWith('image/')) return 'image'
  if (file.contentType.includes('pdf') || /\.pdf$/i.test(file.originalName)) return 'pdf'
  return 'docx'
}

function truncateFileName(name: string, max = 18) {
  if (name.length <= max) return name
  const ext = name.includes('.') ? name.slice(name.lastIndexOf('.')) : ''
  const base = name.slice(0, Math.max(1, max - ext.length - 1))
  return `${base}…${ext}`
}

function TrueFalseStatements({
  options,
  figureUrls,
  figurePreviewUrls,
  verdicts,
  readOnly,
  answerKey,
  onVerdict,
}: {
  options: AssignmentQuestionPlayerOption[]
  figureUrls?: Record<string, string> | null
  figurePreviewUrls?: Record<string, string> | null
  verdicts: Record<string, boolean>
  readOnly: boolean
  answerKey: boolean
  onVerdict?: (optionId: string, value: boolean) => void
}) {
  return (
    <div className="assignment-question-player__statements">
      {options.map((option) => {
        const chosen = answerKey ? option.isCorrect : verdicts[option.optionId]
        return (
          <div key={option.optionId} className="assignment-question-player__statement">
            <span className="assignment-question-player__statement-label">{option.label}</span>
            <AssignmentRichContent
              className="assignment-question-player__statement-content"
              content={option.content}
              figureUrls={figureUrls}
              figurePreviewUrls={figurePreviewUrls}
            />
            <div className="assignment-question-player__verdict" role="group" aria-label={`Mệnh đề ${option.label}`}>
              {([true, false] as const).map((value) => {
                const active = chosen === value
                const className = [
                  'assignment-question-player__verdict-btn',
                  active && answerKey ? 'is-correct' : '',
                  active && !answerKey ? 'is-selected' : '',
                  readOnly ? 'is-readonly' : '',
                ].filter(Boolean).join(' ')
                const label = value ? 'Đúng' : 'Sai'
                if (readOnly) {
                  return <span key={label} className={className}>{label}</span>
                }
                return (
                  <button
                    type="button"
                    key={label}
                    className={className}
                    aria-pressed={active}
                    onClick={() => onVerdict?.(option.optionId, value)}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function AssignmentQuestionPlayer(props: AssignmentQuestionPlayerProps) {
  const mode = props.mode ?? 'interactive'
  const readOnly = mode === 'readonly'
  const answerKey = mode === 'answerKey'
  const showNavigation = props.showNavigation !== false
  const fileInput = useRef<HTMLInputElement>(null)
  const openDocument = useContext(AssignmentDocumentPreviewContext)
  const essayFiles = props.essayFiles ?? []
  const imageFiles = essayFiles.filter((file) => essayFileKind(file) === 'image')

  const openEssayDocument = (file: AssignmentQuestionPlayerFile) => {
    const target = essayAttachmentDocumentTarget(file)
    if (!target) return
    if (openDocument) {
      openDocument(target)
      return
    }
    window.open(file.previewUrl || file.url, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="assignment-question-player">
      <article className="assignment-question-player__card">
        <div className="assignment-question-player__meta">
          <strong>{props.questionLabel ?? `Câu ${props.questionNumber}`}</strong>
          {(props.headerExtra || typeof props.score === 'number' || mode === 'interactive') && (
            <div className="assignment-question-player__meta-end">
              {props.headerExtra}
              {typeof props.score === 'number' && <span className="assignment-question-player__score">{props.score} điểm</span>}
              {mode === 'interactive' && <button
                type="button"
                className={props.flagged ? 'is-flagged' : ''}
                aria-pressed={props.flagged}
                onClick={props.onToggleFlag}
              >
                <BookOutlined /> {props.flagged ? 'Đã đánh dấu' : 'Đánh dấu'}
              </button>}
            </div>
          )}
        </div>

        <AssignmentRichContent
          className="assignment-question-player__content"
          content={props.content}
          imageKey={props.imageKey}
          imageUrl={props.imageUrl}
          figureUrls={props.figureUrls}
          figurePreviewUrls={props.figurePreviewUrls}
        />

        {props.visual?.mimeType === 'image/svg+xml' && props.visual.placement === 'afterStemBeforeChoices' && (
          <figure className="stem-visual-figure" aria-label="Hình minh họa câu hỏi">
            <img src={props.visual.url} alt="Hình minh họa câu hỏi" />
          </figure>
        )}
        {props.afterStem}

        {props.questionType === 'ESSAY' ? (
          (mode === 'interactive' || (readOnly && ((props.answerText ?? '').trim() || essayFiles.length > 0))) ? (
            <>
              {mode === 'interactive' ? (
                <div className="assignment-question-player__essay-editor">
                  {props.renderEssayEditor ? (
                    props.renderEssayEditor({
                      label: 'Câu trả lời tự luận',
                      value: props.answerText ?? '',
                      onChange: (answerText) => props.onAnswerTextChange?.(answerText),
                    })
                  ) : (
                    <textarea
                      className="assignment-question-player__essay-answer"
                      aria-label="Câu trả lời tự luận"
                      placeholder="Nhập câu trả lời của bạn..."
                      value={props.answerText ?? ''}
                      onChange={(event) => props.onAnswerTextChange?.(event.target.value)}
                    />
                  )}
                </div>
              ) : (props.answerText ?? '').trim() ? (
                <div className="assignment-question-player__essay-answer is-readonly">
                  <AssignmentRichContent content={props.answerText ?? ''} />
                </div>
              ) : null}
              {essayFiles.length > 0 && <div className="assignment-question-player__file-tray">
                <strong>File đính kèm</strong>
                <Image.PreviewGroup items={imageFiles.map((file) => ({ src: file.url, alt: file.originalName }))}>
                  <div className="assignment-question-player__file-list">
                    {essayFiles.map((file) => {
                      const kind = essayFileKind(file)
                      const deleteButton = mode === 'interactive' && props.onDeleteEssayFile ? (
                        <button
                          type="button"
                          className="assignment-question-player__file-remove"
                          aria-label={`Xóa ${file.originalName}`}
                          onClick={(event) => {
                            event.preventDefault()
                            event.stopPropagation()
                            props.onDeleteEssayFile?.(file.attachmentId)
                          }}
                        >
                          <DeleteOutlined />
                        </button>
                      ) : null

                      if (kind === 'image') {
                        return (
                          <div
                            key={file.attachmentId}
                            className="assignment-question-player__file is-image"
                            title={file.originalName}
                          >
                            {deleteButton}
                            <Image
                              src={file.url}
                              alt={file.originalName}
                              className="assignment-question-player__file-thumb"
                              preview={{ mask: false }}
                            />
                            <em>{truncateFileName(file.originalName)}</em>
                          </div>
                        )
                      }

                      return (
                        <button
                          type="button"
                          key={file.attachmentId}
                          className={`assignment-question-player__file is-${kind}`}
                          title={file.originalName}
                          onClick={() => openEssayDocument(file)}
                        >
                          {deleteButton}
                          <span className={`assignment-question-player__file-badge is-${kind}`} aria-hidden>
                            {kind === 'pdf' ? 'PDF' : 'W'}
                          </span>
                          <em>{truncateFileName(file.originalName)}</em>
                          {kind === 'docx' && !file.previewUrl ? <small>Đang tạo PDF…</small> : null}
                        </button>
                      )
                    })}
                    {mode === 'interactive' && (
                      <button
                        type="button"
                        className="assignment-question-player__file is-add"
                        aria-label="Thêm tệp"
                        disabled={props.uploadingEssayFile}
                        onClick={() => {
                          props.onFilePickerOpen?.()
                          try { fileInput.current?.click() } catch { props.onFilePickerClose?.() }
                        }}
                      >
                        <PlusOutlined />
                        <em>{props.uploadingEssayFile ? 'Đang tải…' : 'Thêm tệp'}</em>
                      </button>
                    )}
                  </div>
                </Image.PreviewGroup>
                {mode === 'interactive' && (
                  <input
                    ref={(node) => { fileInput.current = node; if (node) node.oncancel = () => props.onFilePickerClose?.() }}
                    type="file"
                    accept={ESSAY_FILE_ACCEPT}
                    hidden
                    onChange={(event) => {
                      props.onFilePickerClose?.()
                      const file = event.target.files?.[0]
                      event.target.value = ''
                      if (file) props.onUploadEssayFile?.(file)
                    }}
                  />
                )}
              </div>}
            </>
          ) : null
        ) : props.questionType === 'TRUE_FALSE' ? (
          <TrueFalseStatements
            options={props.options}
            figureUrls={props.figureUrls}
            figurePreviewUrls={props.figurePreviewUrls}
            verdicts={props.statementVerdicts ?? parseTrueFalseAnswer(props.answerText)}
            readOnly={readOnly}
            answerKey={answerKey}
            onVerdict={props.onStatementVerdict}
          />
        ) : props.unsupportedMessage ? (
          <div className="assignment-question-player__unsupported" role="note">
            {props.unsupportedMessage}
          </div>
        ) : (
          <div className="assignment-question-player__answers">
            {props.options.map((option) => {
              const selected = props.selectedOptionId === option.optionId
              const markedCorrect = (readOnly || answerKey) && option.isCorrect
              const content = <>
                <span className={props.selectionMode === 'MULTIPLE' ? 'is-checkbox' : ''}>{option.label}</span>
                <AssignmentRichContent
                  className="assignment-question-player__answer-content"
                  content={option.content}
                  figureUrls={props.figureUrls}
                  figurePreviewUrls={props.figurePreviewUrls}
                />
                {(selected || markedCorrect) && <i aria-hidden="true">✓</i>}
              </>
              const className = [
                'assignment-question-player__answer',
                readOnly ? 'is-readonly' : '',
                selected ? 'is-selected' : '',
                markedCorrect ? 'is-correct' : '',
              ].filter(Boolean).join(' ')
              if (readOnly) {
                return (
                  <div key={option.optionId} className={className}>
                    {content}
                  </div>
                )
              }
              return (
                <button
                  type="button"
                  key={option.optionId}
                  className={className}
                  aria-label={answerKey ? `Đáp án đúng ${option.label}` : undefined}
                  aria-pressed={answerKey ? Boolean(option.isCorrect) : selected}
                  onClick={() => answerKey
                    ? props.onToggleCorrect?.(option.optionId)
                    : props.onSelectOption?.(option.optionId)}
                >
                  {content}
                </button>
              )
            })}
          </div>
        )}
      </article>

      {showNavigation && (
        <footer className="assignment-question-player__navigation">
          <button type="button" disabled={props.isFirst} onClick={props.onPrevious}>
            <LeftOutlined /> Câu trước
          </button>
          <button type="button" disabled={props.isLast} onClick={props.onNext}>
            Câu tiếp theo <RightOutlined />
          </button>
        </footer>
      )}
    </div>
  )
}
