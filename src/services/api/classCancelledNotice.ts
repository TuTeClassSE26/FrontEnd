import { Modal } from 'antd'
import axios from 'axios'

export const CLASS_CANCELLED_CODE = 'ClassCancelled'
const DEFAULT_MESSAGE = 'Lớp học này đã bị quản trị viên huỷ nên không thể thay đổi.'

let open = false

/** True when the server refused a write because an administrator cancelled the class. */
export function isClassCancelledError(error: unknown): boolean {
  return axios.isAxiosError(error)
    && error.response?.status === 403
    && (error.response.data as { code?: string } | undefined)?.code === CLASS_CANCELLED_CODE
}

/**
 * Tells the user why the action was refused. One popup at a time: several in-flight requests can fail together
 * and must not stack identical dialogs.
 */
export function showClassCancelledNotice(error: unknown): void {
  if (open) return
  open = true
  const title = axios.isAxiosError(error) ? (error.response?.data as { title?: string } | undefined)?.title : undefined
  Modal.warning({
    title: 'Lớp học đã bị huỷ',
    content: title || DEFAULT_MESSAGE,
    okText: 'Đã hiểu',
    centered: true,
    afterClose: () => { open = false },
  })
}
