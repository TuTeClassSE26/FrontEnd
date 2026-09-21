import { Node, mergeAttributes } from '@tiptap/core'
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { renderFormulaHtml } from './proseContent'

function FormulaView({ node, selected, getPos, editor }: NodeViewProps) {
  const latex = String(node.attrs.latex ?? '')
  const display = Boolean(node.attrs.display)
  return (
    <NodeViewWrapper
      as={display ? 'div' : 'span'}
      className={`assignment-prose-formula${display ? ' is-display' : ''}${selected ? ' is-selected' : ''} tiptap-mathematics-render`}
      data-latex={latex}
      data-display={display ? '1' : '0'}
      role="button"
      aria-label="Sửa công thức"
      onClick={(event: { preventDefault: () => void }) => {
        event.preventDefault()
        const pos = getPos()
        editor.view.dom.dispatchEvent(new CustomEvent('tute-edit-formula', {
          bubbles: true,
          detail: { latex, pos: typeof pos === 'number' ? pos : null, display },
        }))
      }}
    >
      <span dangerouslySetInnerHTML={{ __html: renderFormulaHtml(latex, display) }} />
    </NodeViewWrapper>
  )
}

export const Formula = Node.create({
  name: 'formula',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      latex: { default: '' },
      display: { default: false },
    }
  },
  parseHTML() {
    return [{ tag: 'span.assignment-prose-formula' }, { tag: 'span[data-latex]' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes({ class: 'assignment-prose-formula', 'data-latex': '', 'data-display': '0' }, HTMLAttributes)]
  },
  addNodeView() {
    return ReactNodeViewRenderer(FormulaView)
  },
})
