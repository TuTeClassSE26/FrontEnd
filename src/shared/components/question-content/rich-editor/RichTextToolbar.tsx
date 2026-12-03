import {
  BoldOutlined,
  ClearOutlined,
  HighlightOutlined,
  ItalicOutlined,
  OrderedListOutlined,
  RedoOutlined,
  StrikethroughOutlined,
  UnderlineOutlined,
  UndoOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons'
import { useEditorState, type Editor } from '@tiptap/react'
import { Tooltip } from 'antd'
import type { ReactNode } from 'react'

interface ToolbarButton {
  key: string
  label: string
  shortcut?: string
  icon: ReactNode
  run: (editor: Editor) => void
  /** Pressed state for marks and lists; buttons without it are plain actions. */
  isActive?: (editor: Editor) => boolean
  isDisabled?: (editor: Editor) => boolean
}

const groups: ToolbarButton[][] = [
  [
    { key: 'undo', label: 'Hoàn tác', shortcut: 'Ctrl+Z', icon: <UndoOutlined />, run: e => e.chain().focus().undo().run(), isDisabled: e => !e.can().undo() },
    { key: 'redo', label: 'Làm lại', shortcut: 'Ctrl+Y', icon: <RedoOutlined />, run: e => e.chain().focus().redo().run(), isDisabled: e => !e.can().redo() },
  ],
  [
    { key: 'bold', label: 'In đậm', shortcut: 'Ctrl+B', icon: <BoldOutlined />, run: e => e.chain().focus().toggleBold().run(), isActive: e => e.isActive('bold') },
    { key: 'italic', label: 'In nghiêng', shortcut: 'Ctrl+I', icon: <ItalicOutlined />, run: e => e.chain().focus().toggleItalic().run(), isActive: e => e.isActive('italic') },
    { key: 'underline', label: 'Gạch chân', shortcut: 'Ctrl+U', icon: <UnderlineOutlined />, run: e => e.chain().focus().toggleUnderline().run(), isActive: e => e.isActive('underline') },
    { key: 'strike', label: 'Gạch ngang', shortcut: 'Ctrl+Shift+S', icon: <StrikethroughOutlined />, run: e => e.chain().focus().toggleStrike().run(), isActive: e => e.isActive('strike') },
    { key: 'highlight', label: 'Tô nền chữ', shortcut: 'Ctrl+Shift+H', icon: <HighlightOutlined />, run: e => e.chain().focus().toggleHighlight().run(), isActive: e => e.isActive('highlight') },
  ],
  [
    { key: 'bulletList', label: 'Danh sách chấm', shortcut: 'Ctrl+Shift+8', icon: <UnorderedListOutlined />, run: e => e.chain().focus().toggleBulletList().run(), isActive: e => e.isActive('bulletList') },
    { key: 'orderedList', label: 'Danh sách số', shortcut: 'Ctrl+Shift+7', icon: <OrderedListOutlined />, run: e => e.chain().focus().toggleOrderedList().run(), isActive: e => e.isActive('orderedList') },
  ],
  [
    { key: 'clear', label: 'Xóa định dạng', icon: <ClearOutlined />, run: e => e.chain().focus().unsetAllMarks().clearNodes().run() },
  ],
]

const buttons = groups.flat()

interface RichTextToolbarProps {
  editor: Editor | null
  label: string
}

export function RichTextToolbar({ editor, label }: RichTextToolbarProps) {
  // The editor does not re-render on every transaction, so read button states through a selector.
  const state = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      if (!instance) return null
      return Object.fromEntries(buttons.map(button => [button.key, {
        active: button.isActive?.(instance) ?? false,
        disabled: button.isDisabled?.(instance) ?? false,
      }]))
    },
  })

  return (
    <div className="rich-text-toolbar" role="toolbar" aria-label={`Định dạng ${label}`}>
      {groups.map((group, index) => (
        <div key={index} className="rich-text-toolbar__group">
          {group.map(button => {
            const current = state?.[button.key]
            const title = button.shortcut ? `${button.label} (${button.shortcut})` : button.label
            return (
              <Tooltip key={button.key} title={title} mouseEnterDelay={0.4}>
                <button
                  type="button"
                  className={`rich-text-toolbar__button${current?.active ? ' is-active' : ''}`}
                  aria-label={button.label}
                  aria-pressed={button.isActive ? Boolean(current?.active) : undefined}
                  disabled={!editor || current?.disabled}
                  onMouseDown={event => event.preventDefault()}
                  onClick={() => editor && button.run(editor)}
                >
                  {button.icon}
                </button>
              </Tooltip>
            )
          })}
        </div>
      ))}
    </div>
  )
}
