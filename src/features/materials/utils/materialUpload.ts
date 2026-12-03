import { materialsApi, validateMaterialFile } from '../materials.api'
import type { MaterialUploadProgress, MaterialUploadResult } from '../materials.api'

/**
 * Uploads files one after another. A file that is not supported or that the server rejects
 * is reported back without stopping the others.
 */
export async function uploadMaterialFiles(files: File[], options: {
  sessionId?: string
  folderId?: string
  onProgress?: (progress: MaterialUploadProgress) => void
  describeError: (error: unknown) => string
}): Promise<MaterialUploadResult> {
  const result: MaterialUploadResult = { uploaded: [], failed: [] }
  for (const [index, file] of files.entries()) {
    const issue = validateMaterialFile(file)
    if (issue) { result.failed.push({ fileName: file.name, reason: issue }); continue }
    const report = (percent: number) => options.onProgress?.({ index: index + 1, total: files.length, fileName: file.name, percent })
    report(0)
    try {
      result.uploaded.push(await materialsApi.upload(file, options.sessionId, report, options.folderId))
    } catch (error) {
      result.failed.push({ fileName: file.name, reason: options.describeError(error) })
    }
  }
  return result
}
