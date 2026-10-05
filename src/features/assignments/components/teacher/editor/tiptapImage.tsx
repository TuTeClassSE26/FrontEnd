import { fileNameOf,resolveImageSource } from '@/shared/components/question-content/mathpixMarkdown'
import Image,{ type ImageOptions } from '@tiptap/extension-image'
import { NodeViewWrapper,ReactNodeViewRenderer,type NodeViewProps } from '@tiptap/react'
import { createContext,useContext } from 'react'
import { uploadEditorFigure,useAssignmentEditorMedia } from './assignmentEditorMedia'
import { MediaNodeToolbar } from './tiptapMediaToolbar'

export const AttachmentPreviewContext = createContext<((src: string) => string | undefined) | undefined>(undefined)

function AssignmentImageView({ node, updateAttributes, deleteNode, selected, editor, extension }: NodeViewProps) {
  const media = useAssignmentEditorMedia()
  const resolveAttachment = useContext(AttachmentPreviewContext)
  const src = String(node.attrs.src ?? '')
  const alt = String(node.attrs.alt ?? '')
  const resolved = (resolveAttachment ?? extension.options.resolveAttachment)?.(src) ?? resolveImageSource(src, media.imageKey, media.imageUrl, media.figureUrls)

  const replace = async (file: File) => {
    const uploaded = extension.options.uploadAttachment ? await extension.options.uploadAttachment(file) : await uploadEditorFigure(file, media.jobId)
    if (editor.isDestroyed) return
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

export const AssignmentImage = Image.extend<ImageOptions & {
  uploadAttachment?: (file: File) => Promise<{ filename: string; imageUrl: string }> | { filename: string; imageUrl: string }
  resolveAttachment?: (src: string) => string | undefined
}>({
  addNodeView() {
    return ReactNodeViewRenderer(AssignmentImageView)
  },
})
