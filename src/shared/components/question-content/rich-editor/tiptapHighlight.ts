import { Mark, mergeAttributes } from '@tiptap/core'
import { HIGHLIGHT_COLOR } from './formattedContent'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    highlight: {
      toggleHighlight: () => ReturnType
    }
  }
}

/** Yellow text background. Stored as a `span` style because the renderer does not allow `mark`. */
export const Highlight = Mark.create({
  name: 'highlight',
  parseHTML() {
    return [
      { tag: 'mark' },
      { style: 'background-color', getAttrs: value => (value ? {} : false) },
    ]
  },
  renderHTML({ HTMLAttributes }) {
    return ['mark', mergeAttributes({ style: `background-color: ${HIGHLIGHT_COLOR}` }, HTMLAttributes), 0]
  },
  addCommands() {
    return {
      toggleHighlight: () => ({ commands }) => commands.toggleMark(this.name),
    }
  },
  addKeyboardShortcuts() {
    return { 'Mod-Shift-h': () => this.editor.commands.toggleHighlight() }
  },
})
