import Image from '@tiptap/extension-image'
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { fileNameOf, resolveImageSource } from '@/shared/components/question-content/mathpixMarkdown'
import { uploadEditorFigure, useAssignmentEditorMedia } from './assignmentEditorMedia'
import { MediaNodeToolbar } from './tiptapMediaToolbar'

function AssignmentImageView({ node, updateAttributes, deleteNode, selected, editor }: NodeViewProps) {
  const media = useAssignmentEditorMedia()
  const src = String(node.attrs.src ?? '')
  const alt = String(node.attrs.alt ?? '')
  const resolved = resolveImageSource(src, media.imageKey, media.imageUrl, media.figureUrls)

  const replace = async (file: File) => {
    const uploaded = await uploadEditorFigure(file, media.jobId)
    media.registerFigure(uploaded.filename, uploaded.imageUrl)
    updateAttributes({ src: uploaded.filename, alt })
    editor.chain().focus().run()
  }

  return (
    <NodeViewWrapper as="div" className={`assignment-tiptap-image${selected ? ' is-selected' : ''}`}>
      {resolved ? <img src={resolved} alt={alt || 'Hình minh họa'} /> : <span>{fileNameOf(src) || src}</span>}
      <MediaNodeToolbar
        onReplace={(file) => {
          void replace(file).catch((error: unknown) => {
            window.alert(error instanceof Error ? error.message : 'Không thể thay hình.')
          })
        }}
        onDelete={() => {
          editor.chain().focus().run()
          deleteNode()
        }}
      />
    </NodeViewWrapper>
  )
}

export const AssignmentImage = Image.extend({
  addNodeView() {
    return ReactNodeViewRenderer(AssignmentImageView)
  },
})
