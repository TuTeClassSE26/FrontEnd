import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Mathematics } from '@tiptap/extension-mathematics'
import { Markdown } from '@tiptap/markdown'
import Image from '@tiptap/extension-image'
import { useEffect, useRef } from 'react'
import { useFormulaComposer } from './FormulaComposer'
import 'katex/contrib/mhchem'

interface Props { value: string; onChange: (value: string) => void; label: string }

export function AssignmentRichTextEditor({ value, onChange, label }: Props) {
  const compose = useFormulaComposer()
  const changeRef = useRef(onChange)
  changeRef.current = onChange
  const editor = useEditor({
    extensions: [StarterKit, Image, Markdown, Mathematics.configure({
      inlineOptions: { onClick: (node, pos) => editFormula(node.attrs.latex, pos, false) },
      blockOptions: { onClick: (node, pos) => editFormula(node.attrs.latex, pos, true) },
    })],
    content: value,
    contentType: 'markdown',
    editorProps: { attributes: { role: 'textbox', 'aria-label': label, 'aria-multiline': 'true' } },
    onUpdate: ({ editor: current }) => changeRef.current(current.isEmpty ? '' : current.getMarkdown()),
  })

  function editFormula(latex = '', position?: number, block = false) {
    if (!editor) return
    const selection = editor.state.selection
    compose({ latex, apply: (next) => {
      if (editor.isDestroyed) return
      if (position !== undefined) {
        if (block) editor.chain().focus().updateBlockMath({ pos: position, latex: next }).run()
        else editor.chain().focus().updateInlineMath({ pos: position, latex: next }).run()
      } else editor.chain().focus().setTextSelection({ from: selection.from, to: selection.to }).insertInlineMath({ latex: next }).run()
    } })
  }

  useEffect(() => {
    if (editor && editor.getMarkdown() !== value) editor.commands.setContent(value, { contentType: 'markdown', emitUpdate: false })
  }, [editor, value])

  return <div className="assignment-rich-editor">
    <div className="assignment-rich-editor__toolbar" role="toolbar" aria-label={`Định dạng ${label}`} onMouseDown={(event) => event.preventDefault()}>
      <button type="button" aria-label="In đậm" onClick={() => editor?.chain().focus().toggleBold().run()}><b>B</b></button>
      <button type="button" aria-label="In nghiêng" onClick={() => editor?.chain().focus().toggleItalic().run()}><i>I</i></button>
      <button type="button" onClick={() => editor?.chain().focus().toggleBulletList().run()}>Danh sách</button>
      <button type="button" aria-label="Hoàn tác" onClick={() => editor?.chain().focus().undo().run()}>↶</button>
      <button type="button" aria-label="Làm lại" onClick={() => editor?.chain().focus().redo().run()}>↷</button>
      <button type="button" onClick={() => editFormula()}>∑ Công thức</button>
    </div>
    <EditorContent editor={editor} />
  </div>
}
