import { Node, mergeAttributes } from '@tiptap/core'
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { useAssignmentEditorMedia } from './assignmentEditorMedia'
import { MediaNodeToolbar } from './tiptapMediaToolbar'

function MathpixBlockView({ node, deleteNode, selected, editor }: NodeViewProps) {
  const media = useAssignmentEditorMedia()
  const markdown = String(node.attrs.markdown ?? '')
  return (
    <NodeViewWrapper
      as="div"
      className={`assignment-tiptap-mathpix assignment-math-editor__media${selected ? ' is-selected' : ''}`}
    >
      <AssignmentRichContent
        content={markdown}
        imageKey={media.imageKey}
        imageUrl={media.imageUrl}
        figureUrls={media.figureUrls}
      />
      <MediaNodeToolbar
        onDelete={() => {
          editor.chain().focus().run()
          deleteNode()
        }}
      />
    </NodeViewWrapper>
  )
}

export const MathpixBlock = Node.create({
  name: 'mathpixBlock',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return {
      markdown: { default: '' },
    }
  },
  parseHTML() {
    return [{ tag: 'div[data-mathpix-block]' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes({ 'data-mathpix-block': '' }, HTMLAttributes)]
  },
  addNodeView() {
    return ReactNodeViewRenderer(MathpixBlockView)
  },
})
