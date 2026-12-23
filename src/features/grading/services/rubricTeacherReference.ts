import { joinEditorSegments,splitEditorSegments } from '@/shared/utils/mathliveContent';
import { teacherReferenceApi } from '../api/teacherReference.api';
import type { TeacherReferenceContext } from '../types/teacherReference.types';

const localFiles = new Map<string, { file: File; imageUrl: string; uploads: Map<string, string> }>()
export const getRubricReferencePreview = (src: string) => localFiles.get(src)?.imageUrl
export function attachRubricReference(file: File) {
  if (!/\.(png|jpe?g|webp|pdf|docx)$/i.test(file.name) || !file.size || file.size > 5 * 1024 * 1024) {
    throw new Error('Chọn ảnh, PDF hoặc DOCX có nội dung, tối đa 5 MB.')
  }
  const extension = file.name.match(/\.[^.]+$/)![0].toLowerCase()
  const filename = `teacher-reference-local-${crypto.randomUUID()}${extension}`
  const imageUrl = URL.createObjectURL(file)
  localFiles.set(filename, { file, imageUrl, uploads: new Map() })
  return { filename, imageUrl }
}
const parse = (markdown: string) => {
  const segments = splitEditorSegments(markdown)
  return {
    text: joinEditorSegments(segments.filter(segment => segment.kind === 'text' || segment.block.kind === 'table')),
    sources: segments.flatMap(segment => segment.kind === 'media' && segment.block.kind !== 'table' ? [segment.block.src] : []),
  }
}
/** True when the content still references files that only exist in this browser (not yet uploaded). */
export const hasLocalRubricReference = (content?: string | null) =>
  Boolean(content) && parse(content!).sources.some(src => src.startsWith('teacher-reference-local-'))

/**
 * Uploads local reference files and stores text + attachment ids, without OCR/approval (no AI credits).
 * Used by plain "save" so attached images survive reload even when no AI generation is requested.
 */
export const persistRubricTeacherReference = (args: Parameters<typeof prepareRubricTeacherReference>[0]) =>
  prepareRubricTeacherReference({ ...args, persistOnly: true })

export async function prepareRubricTeacherReference({ context, answer, feedback = '', retainExistingAttachments = false, isActive = () => true, persistOnly = false, extraContent = [] }: {
  context?: TeacherReferenceContext; answer: string; feedback?: string; retainExistingAttachments?: boolean; isActive?: () => boolean; persistOnly?: boolean
  /** Barem fields (method/step text) whose attached files must be uploaded too; their text is not part of the reference text. */
  extraContent?: string[]
}) {
  const checkActive = () => { if (!isActive()) throw new Error('Đã chuyển sang câu hỏi khác.') }
  checkActive()
  const parsedAnswer = parse(answer), parsedFeedback = parse(feedback)
  const contentSources = [...new Set([...parsedAnswer.sources, ...parsedFeedback.sources])]
  const extraSources = extraContent.flatMap(content => parse(content).sources).filter(src => !contentSources.includes(src))
  const sources = [...new Set([...contentSources, ...extraSources])]
  if (!context) {
    if (sources.length) throw new Error('Không xác định được câu hỏi để xử lý tệp lời giải. Vui lòng thử lại.')
    return { answer, feedback: parsedFeedback.text, rawSolution: parsedAnswer.text || undefined }
  }
  let state = await teacherReferenceApi.get(context)
  checkActive()
  if (retainExistingAttachments) {
    for (const file of state.attachments) {
      const extension = file.fileName.match(/\.[^.]+$/)?.[0] ?? `.${file.kind === 'image' ? 'png' : file.kind}`
      const marker = `teacher-reference-${file.attachmentId}${extension}`
      if (!sources.includes(marker)) sources.push(marker)
    }
  }
  const replacements = new Map<string, string>()
  const ids: string[] = []
  const scope = `${context.assignmentId.toLowerCase()}:${context.questionId.toLowerCase()}`
  for (const src of sources) {
    let id = /^teacher-reference-([0-9a-f-]{36})\.[^.]+$/i.exec(src)?.[1]
    const local = localFiles.get(src)
    if (local) {
      id = local.uploads.get(scope)
      if (!id) {
        const previousIds = new Set(state.attachments.map(file => file.attachmentId))
        state = await teacherReferenceApi.upload(context, state.referenceVersion, local.file)
        checkActive()
        id = state.attachments.find(file => !previousIds.has(file.attachmentId))?.attachmentId
        if (!id) throw new Error('Upload không trả về tệp lời giải mới.')
        local.uploads.set(scope, id)
      }
      const resolvedSrc = `teacher-reference-${id}${local.file.name.match(/\.[^.]+$/)![0].toLowerCase()}`
      localFiles.set(resolvedSrc, local)
      replacements.set(src, resolvedSrc)
    }
    if (!id || !state.attachments.some(file => file.attachmentId.toLowerCase() === id!.toLowerCase())) {
      throw new Error('Tệp lời giải không còn khả dụng. Vui lòng đính kèm lại tệp gốc để OCR.')
    }
    if (!ids.includes(id)) ids.push(id)
  }
  const text = parsedAnswer.text
  const changed = state.text !== text || state.attachments.map(file => file.attachmentId).join(':') !== ids.join(':')
  if (changed) state = await teacherReferenceApi.update(context, state.referenceVersion, text, ids)
  checkActive()
  if (!persistOnly && (text || ids.length)) {
    if (state.status !== 'approved' || !state.approvedSolution?.trim()) {
      if (!['ready', 'reviewRequired'].includes(state.status)) state = await teacherReferenceApi.extract(context, state.referenceVersion)
      checkActive()
      if (state.status !== 'ready' || !state.extraction?.rawSolution?.trim()) {
        throw new Error('OCR chưa nhận diện đầy đủ lời giải. Kiểm tra hoặc thay tệp rồi thử tạo Barem lại.')
      }
      state = await teacherReferenceApi.approve(context, state.referenceVersion, state.jobId, state.extraction.rawSolution)
    }
  }
  let resolvedAnswer = answer
  for (const [src, replacement] of replacements) resolvedAnswer = resolvedAnswer.replaceAll(src, replacement)
  const attachmentContent = sources.filter(src => !extraSources.includes(src)).map(src => {
    const marker = replacements.get(src) ?? src
    const attachmentId = /^teacher-reference-([0-9a-f-]{36})\./i.exec(marker)?.[1]
    const filename = localFiles.get(src)?.file.name ?? state.attachments.find(file => file.attachmentId.toLowerCase() === attachmentId?.toLowerCase())?.fileName ?? marker
    const title = filename.replace(/[\u005b\u005d]/g, '')
    return /\.(pdf|docx)$/i.test(marker) ? `[${title}](${marker})` : `![${title}](${marker})`
  }).join('\n\n')
  return { answer: resolvedAnswer, feedback: parsedFeedback.text, rawSolution: state.approvedSolution || undefined, attachmentContent, hasSources: sources.length > 0, replacements }
}
