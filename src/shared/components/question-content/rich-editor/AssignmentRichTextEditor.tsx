import { compactAssignmentMathDelimiters } from '@/shared/components/question-content/mathpixMarkdown'
import {
appendFileAttachments,
extractFileAttachments,
joinEditorSegments,
splitEditorSegments,
type EditorFileAttachment,
} from '@/shared/utils/mathliveContent'
import { PaperClipOutlined } from '@ant-design/icons'
import { EditorContent,useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import 'katex/dist/katex.min.css'
import { lazy,Suspense,useEffect,useRef,useState,type ReactNode } from 'react'
import './assignment-source-editor.css'
import {
EXAM_IMPORT_FIGURE_ACCEPT,
isDocumentAttachmentFile,
uploadEditorFigure,
useAssignmentEditorMedia,
} from './editorMedia'
import { AssignmentFileTray } from './AssignmentFileTray'
import { markdownToTiptapDoc,serializeTiptapDoc } from './tiptapContent'
import { Formula } from './tiptapFormula'
import { AssignmentImage,AttachmentPreviewContext } from './tiptapImage'
import { MathpixBlock } from './tiptapMathpixBlock'
import { formattedMarkdownToDoc, serializeFormattedDoc } from './formattedContent'
import { Highlight } from './tiptapHighlight'
import { RichTextToolbar } from './RichTextToolbar'
import { tokenizeProse } from './proseContent'

const FormulaComposerPanel = lazy(() => import('@/shared/components/question-content/FormulaComposerPanel').then((module) => ({ default: module.FormulaComposerPanel })))

interface Props {
  value: string
  onChange: (value: string) => void
  label: string
  compact?: boolean
  /** When false, hide paperclip / file tray (student essay answer). Default true. */
  enableAttachments?: boolean
  onUploadAttachment?: (file: File) => Promise<{ filename: string; imageUrl: string }> | { filename: string; imageUrl: string }
  resolveAttachment?: (src: string) => string | undefined
  attachmentsBelow?: boolean
  readOnly?: boolean
  onRequestEdit?: () => void
  /** Student essay uploads files outside this editor. Shows the paperclip without the teacher file tray. */
  onExternalAttach?: () => void
  externalAttachBusy?: boolean
  toolbarExtra?: ReactNode
  contentBelow?: ReactNode
  /** Turn pasted plain text with `$…$`, `$$…$$`, `\(…\)` or `\[…\]` into formula nodes. Default false. */
  convertPastedMath?: boolean
  /** Show a formatting toolbar and keep bold, italic, underline, strike, highlight and lists. Default false. */
  formatting?: boolean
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

function composedMarkdown(doc: Parameters<typeof serializeTiptapDoc>[0], files: EditorFileAttachment[], serialize = serializeTiptapDoc) {
  const images = files.filter(file => /\.(png|jpe?g|webp)$/i.test(file.src))
  const body = appendFileAttachments(serialize(doc), files.filter(file => !images.includes(file)))
  return compactAssignmentMathDelimiters([body, ...images.map(file => `![${file.title.replace(/[\u005b\u005d]/g, '')}](${file.src})`)].filter(Boolean).join('\n\n'))
}

export function AssignmentRichTextEditor({ value, onChange, label, compact = false, enableAttachments = true, onUploadAttachment, resolveAttachment, attachmentsBelow = false, readOnly = false, onRequestEdit, onExternalAttach, externalAttachBusy = false, toolbarExtra, contentBelow, convertPastedMath = false, formatting = false }: Props) {
  const serialize = formatting ? serializeFormattedDoc : serializeTiptapDoc
  const toDoc = formatting ? formattedMarkdownToDoc : markdownToTiptapDoc
  const media = useAssignmentEditorMedia()
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const parseAttachments = (markdown: string) => {
    if (!attachmentsBelow) return extractFileAttachments(markdown)
    const segments = splitEditorSegments(markdown)
    return {
      body: joinEditorSegments(segments.filter(segment => segment.kind === 'text' || segment.block.kind === 'table')),
      files: segments.flatMap(segment => segment.kind === 'media' && segment.block.kind !== 'table'
        ? [{ src: segment.block.src, title: segment.block.kind === 'image' ? segment.block.alt || 'Ảnh đính kèm' : segment.block.title }] : []),
    }
  }
  const initial = parseAttachments(value ?? '')
  const [files, setFiles] = useState(initial.files)
  const filesRef = useRef(files)
  filesRef.current = files
  const lastEmitted = useRef(compactAssignmentMathDelimiters(value ?? ''))
  const [formula, setFormula] = useState<FormulaRequest | null>(null)
  const imageInput = useRef<HTMLInputElement>(null)
  const convertPastedMathRef = useRef(convertPastedMath)
  convertPastedMathRef.current = convertPastedMath
  const editorRef = useRef<ReturnType<typeof useEditor>>(null)

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    editable: !readOnly,
    extensions: [
      StarterKit.configure({
        heading: false,
        codeBlock: false,
        blockquote: false,
        horizontalRule: false,
        // Inline code has no stored form in formatted text; links are typed or pasted, not opened while editing.
        ...(formatting ? { code: false, link: { openOnClick: false, autolink: true } } : {}),
      }),
      ...(formatting ? [Highlight] : []),
      AssignmentImage.configure({ inline: false, allowBase64: false, uploadAttachment: onUploadAttachment, resolveAttachment }),
      Formula,
      MathpixBlock,
    ],
    content: toDoc(initial.body),
    editorProps: {
      attributes: {
        class: 'tiptap assignment-prose-editor',
        role: 'textbox',
        'aria-label': label,
        'aria-multiline': 'true',
      },
      handlePaste: (_view, event) => {
        if (!convertPastedMathRef.current) return false
        const text = event.clipboardData?.getData('text/plain') ?? ''
        if (!text || !tokenizeProse(text).some(token => token.kind === 'math')) return false
        const blocks = markdownToTiptapDoc(text).content ?? []
        // A single pasted line goes inline at the cursor instead of opening a new paragraph.
        const pasted = blocks.length === 1 && blocks[0].type === 'paragraph' ? blocks[0].content ?? [] : blocks
        const instance = editorRef.current
        if (!instance || pasted.length === 0) return false
        instance.chain().focus().insertContent(pasted).run()
        return true
      },
    },
    onCreate: ({ editor: instance }) => {
      lastEmitted.current = composedMarkdown(instance.getJSON(), filesRef.current, serialize)
    },
    onUpdate: ({ editor: instance }) => {
      const next = composedMarkdown(instance.getJSON(), filesRef.current, serialize)
      lastEmitted.current = next
      onChangeRef.current(next)
    },
  })

  editorRef.current = editor

  useEffect(() => {
    editor?.setEditable(!readOnly)
  }, [editor, readOnly])

  useEffect(() => {
    if (!editor) return
    const next = compactAssignmentMathDelimiters(value ?? '')
    if (next === lastEmitted.current) return
    const parsed = parseAttachments(next)
    if (!sameFiles(filesRef.current, parsed.files)) setFiles(parsed.files)
    lastEmitted.current = next
    if (composedMarkdown(editor.getJSON(), parsed.files, serialize) === next) return
    editor.commands.setContent(toDoc(parsed.body), { emitUpdate: false })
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
    const next = composedMarkdown(editor?.getJSON(), nextFiles, serialize)
    lastEmitted.current = next
    onChangeRef.current(next)
  }

  const insertAttachment = async (file: File | undefined) => {
    if (!file || !editor) return
    const uploaded = onUploadAttachment ? await onUploadAttachment(file) : await uploadEditorFigure(file, media)
    if (editor.isDestroyed) return
    media.registerFigure(uploaded.filename, uploaded.imageUrl)
    if (attachmentsBelow || isDocumentAttachmentFile(file)) {
      emitWithFiles([...filesRef.current, { src: uploaded.filename, title: file.name }])
      return
    }
    editor.chain().focus().insertContent({ type: 'image', attrs: { src: uploaded.filename, alt: onUploadAttachment ? file.name : '' } }).run()
  }

  return (
    <div className={`assignment-rich-editor assignment-math-editor${compact ? ' is-compact' : ''}${formatting && !readOnly ? ' has-format-toolbar' : ''}`}>
      <div className={`assignment-prose-shell${contentBelow ? ' has-visual-content' : ''}`} onClick={readOnly ? onRequestEdit : undefined}>
        {formatting && !readOnly ? <RichTextToolbar editor={editor} label={label} /> : null}
        <AttachmentPreviewContext.Provider value={resolveAttachment}>
          <EditorContent editor={editor} />
        </AttachmentPreviewContext.Provider>
        {contentBelow}
        {!readOnly && <div className="assignment-rich-editor__tools">
          {toolbarExtra}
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
          {(enableAttachments || onExternalAttach) ? (
            <button
              type="button"
              className="assignment-prose-shell__image"
              aria-label={enableAttachments ? `Thêm hình hoặc tệp vào ${label}` : (externalAttachBusy ? 'Đang tải file đính kèm' : 'Thêm file đính kèm')}
              disabled={!enableAttachments && externalAttachBusy}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                if (!enableAttachments) {
                  onExternalAttach?.()
                  return
                }
                imageInput.current?.click()
              }}
            >
              <PaperClipOutlined />
            </button>
          ) : null}
          {enableAttachments ? (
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
          ) : null}
        </div>}
      </div>
      {enableAttachments ? (
        <AssignmentFileTray
          includeImages={attachmentsBelow}
          readOnly={readOnly}
          resolveAttachment={resolveAttachment}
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
