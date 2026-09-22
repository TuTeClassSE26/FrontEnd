import { PaperClipOutlined } from '@ant-design/icons'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { compactAssignmentMathDelimiters } from '@/shared/components/question-content/mathpixMarkdown'
import {
  EXAM_IMPORT_FIGURE_ACCEPT,
  isDocumentAttachmentFile,
  uploadEditorFigure,
  useAssignmentEditorMedia,
} from './assignmentEditorMedia'
import { AssignmentFileTray } from './AssignmentFileTray'
import { AssignmentImage } from './tiptapImage'
import { markdownToTiptapDoc, serializeTiptapDoc } from './tiptapContent'
import { Formula } from './tiptapFormula'
import { MathpixBlock } from './tiptapMathpixBlock'
import {
  appendFileAttachments,
  extractFileAttachments,
  type EditorFileAttachment,
} from './mathliveContent'
import 'katex/dist/katex.min.css'
import './assignment-source-editor.css'

const FormulaComposerPanel = lazy(() => import('./FormulaComposerPanel').then((module) => ({ default: module.FormulaComposerPanel })))

interface Props {
  value: string
  onChange: (value: string) => void
  label: string
  compact?: boolean
  /** When false, hide paperclip / file tray (student essay answer). Default true. */
  enableAttachments?: boolean
}

interface FormulaRequest {
  latex: string
  apply: (latex: string) => void
}

function MathliveKeyboardIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 576 512" width="21" height="21" aria-hidden="true" fill="currentColor">
      <path d="M528 64H48C21.49 64 0 85.49 0 112v288c0 26.51 21.49 48 48 48h480c26.51 0 48-21.49 48-48V112c0-26.51-21.49-48-48-48zm16 336c0 8.823-7.177 16-16 16H48c-8.823 0-16-7.177-16-16V112c0-8.823 7.177-16 16-16h480c8.823 0 16 7.177 16 16v288zM168 268v-24c0-6.627-5.373-12-12-12h-24c-6.627 0-12 5.373-12 12v24c0 6.627 5.373 12 12 12h24c6.627 0 12-5.373 12-12zm96 0v-24c0-6.627-5.373-12-12-12h-24c-6.627 0-12 5.373-12 12v24c0 6.627 5.373 12 12 12h24c6.627 0 12-5.373 12-12zm96 0v-24c0-6.627-5.373-12-12-12h-24c-6.627 0-12 5.373-12 12v24c0 6.627 5.373 12 12 12h24c6.627 0 12-5.373 12-12zm96 0v-24c0-6.627-5.373-12-12-12h-24c-6.627 0-12 5.373-12 12v24c0 6.627 5.373 12 12 12h24c6.627 0 12-5.373 12-12zm-336 80v-24c0-6.627-5.373-12-12-12H84c-6.627 0-12 5.373-12 12v24c0 6.627 5.373 12 12 12h24c6.627 0 12-5.373 12-12zm384 0v-24c0-6.627-5.373-12-12-12h-24c-6.627 0-12 5.373-12 12v24c0 6.627 5.373 12 12 12h24c6.627 0 12-5.373 12-12zM120 188v-24c0-6.627-5.373-12-12-12H84c-6.627 0-12 5.373-12 12v24c0 6.627 5.373 12 12 12h24c6.627 0 12-5.373 12-12zm96 0v-24c0-6.627-5.373-12-12-12h-24c-6.627 0-12 5.373-12 12v24c0 6.627 5.373 12 12 12h24c6.627 0 12-5.373 12-12zm96 0v-24c0-6.627-5.373-12-12-12h-24c-6.627 0-12 5.373-12 12v24c0 6.627 5.373 12 12 12h24c6.627 0 12-5.373 12-12zm96 0v-24c0-6.627-5.373-12-12-12h-24c-6.627 0-12 5.373-12 12v24c0 6.627 5.373 12 12 12h24c6.627 0 12-5.373 12-12zm96 0v-24c0-6.627-5.373-12-12-12h-24c-6.627 0-12 5.373-12 12v24c0 6.627 5.373 12 12 12h24c6.627 0 12-5.373 12-12zm-96 152v-8c0-6.627-5.373-12-12-12H180c-6.627 0-12 5.373-12 12v8c0 6.627 5.373 12 12 12h216c6.627 0 12-5.373 12-12z" />
    </svg>
  )
}

function sameFiles(left: EditorFileAttachment[], right: EditorFileAttachment[]) {
  return left.length === right.length && left.every((file, index) => file.src === right[index]?.src && file.title === right[index]?.title)
}

function composedMarkdown(doc: Parameters<typeof serializeTiptapDoc>[0], files: EditorFileAttachment[]) {
  return compactAssignmentMathDelimiters(appendFileAttachments(serializeTiptapDoc(doc), files))
}

export function AssignmentRichTextEditor({ value, onChange, label, compact = false, enableAttachments = true }: Props) {
  const media = useAssignmentEditorMedia()
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const initial = extractFileAttachments(value ?? '')
  const [files, setFiles] = useState(initial.files)
  const filesRef = useRef(files)
  filesRef.current = files
  const lastEmitted = useRef(compactAssignmentMathDelimiters(value ?? ''))
  const [formula, setFormula] = useState<FormulaRequest | null>(null)
  const imageInput = useRef<HTMLInputElement>(null)

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    extensions: [
      StarterKit.configure({
        heading: false,
        codeBlock: false,
        blockquote: false,
        horizontalRule: false,
      }),
      AssignmentImage.configure({ inline: false, allowBase64: false }),
      Formula,
      MathpixBlock,
    ],
    content: markdownToTiptapDoc(initial.body),
    editorProps: {
      attributes: {
        class: 'tiptap assignment-prose-editor',
        role: 'textbox',
        'aria-label': label,
        'aria-multiline': 'true',
      },
    },
    onCreate: ({ editor: instance }) => {
      lastEmitted.current = composedMarkdown(instance.getJSON(), filesRef.current)
    },
    onUpdate: ({ editor: instance }) => {
      const next = composedMarkdown(instance.getJSON(), filesRef.current)
      lastEmitted.current = next
      onChangeRef.current(next)
    },
  })

  useEffect(() => {
    if (!editor) return
    const next = compactAssignmentMathDelimiters(value ?? '')
    if (next === lastEmitted.current) return
    const parsed = extractFileAttachments(next)
    if (!sameFiles(filesRef.current, parsed.files)) setFiles(parsed.files)
    lastEmitted.current = next
    if (composedMarkdown(editor.getJSON(), parsed.files) === next) return
    editor.commands.setContent(markdownToTiptapDoc(parsed.body), { emitUpdate: false })
  }, [editor, value])

  useEffect(() => {
    if (!editor) return
    const host = editor.view.dom
    const onEditFormula = (event: Event) => {
      const detail = (event as CustomEvent<{ latex: string; pos: number | null; display: boolean }>).detail
      if (!detail) return
      setFormula({
        latex: detail.latex,
        apply: (latex) => {
          if (typeof detail.pos !== 'number') return
          const node = editor.state.doc.nodeAt(detail.pos)
          if (node?.type.name !== 'formula') return
          editor.chain().focus().command(({ tr }) => {
            tr.setNodeMarkup(detail.pos!, undefined, { latex, display: detail.display })
            return true
          }).run()
        },
      })
    }
    host.addEventListener('tute-edit-formula', onEditFormula)
    return () => host.removeEventListener('tute-edit-formula', onEditFormula)
  }, [editor])

  const emitWithFiles = (nextFiles: EditorFileAttachment[]) => {
    filesRef.current = nextFiles
    setFiles(nextFiles)
    const next = composedMarkdown(editor?.getJSON(), nextFiles)
    lastEmitted.current = next
    onChangeRef.current(next)
  }

  const insertAttachment = async (file: File | undefined) => {
    if (!file || !editor) return
    const uploaded = await uploadEditorFigure(file, media.jobId)
    media.registerFigure(uploaded.filename, uploaded.imageUrl)
    if (isDocumentAttachmentFile(file)) {
      emitWithFiles([...filesRef.current, { src: uploaded.filename, title: file.name }])
      return
    }
    editor.chain().focus().insertContent({ type: 'image', attrs: { src: uploaded.filename, alt: '' } }).run()
  }

  return (
    <div className={`assignment-rich-editor assignment-math-editor${compact ? ' is-compact' : ''}`}>
      <div className="assignment-prose-shell">
        <EditorContent editor={editor} />
        <div className="assignment-rich-editor__tools">
          <button
            type="button"
            className="assignment-prose-shell__formula"
            aria-label={`Mở bàn phím công thức cho ${label}`}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              editor?.chain().focus().run()
              setFormula({
                latex: '',
                apply: (latex) => {
                  editor?.chain().focus().insertContent({ type: 'formula', attrs: { latex, display: false } }).run()
                },
              })
            }}
          >
            <MathliveKeyboardIcon />
          </button>
          {enableAttachments ? (
            <>
              <button
                type="button"
                className="assignment-prose-shell__image"
                aria-label={`Thêm hình hoặc tệp vào ${label}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => imageInput.current?.click()}
              >
                <PaperClipOutlined />
              </button>
              <input
                ref={imageInput}
                type="file"
                accept={EXAM_IMPORT_FIGURE_ACCEPT}
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  void insertAttachment(file).catch((error: unknown) => {
                    window.alert(error instanceof Error ? error.message : 'Không thể thêm tệp.')
                  })
                }}
              />
            </>
          ) : null}
        </div>
      </div>
      {enableAttachments ? (
        <AssignmentFileTray
          files={files}
          label={label}
          onAdd={(file) => {
            void insertAttachment(file).catch((error: unknown) => {
              window.alert(error instanceof Error ? error.message : 'Không thể thêm tệp.')
            })
          }}
          onRemove={(src) => emitWithFiles(filesRef.current.filter((file) => file.src !== src))}
        />
      ) : null}
      {formula ? (
        <Suspense fallback={<span role="status">Đang tải công cụ công thức…</span>}>
          <FormulaComposerPanel
            initialValue={formula.latex}
            onCancel={() => setFormula(null)}
            onApply={(latex) => {
              formula.apply(latex)
              setFormula(null)
            }}
          />
        </Suspense>
      ) : null}
    </div>
  )
}
