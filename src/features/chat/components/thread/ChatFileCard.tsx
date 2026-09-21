import { useState } from 'react'
import { message } from 'antd'
import { fetchChatAttachmentContent } from '../../api/chat.api'
import type { ChatFile } from '../../types/chat.types'
import { ChatDownloadIcon } from './ChatIcons'

interface ChatFileCardProps {
  file: ChatFile
}

export function ChatFileCard({ file }: ChatFileCardProps) {
  const [downloading, setDownloading] = useState(false)

  const download = async () => {
    if (downloading || !file.attachmentId) return
    setDownloading(true)
    try {
      const blob = await fetchChatAttachmentContent(file.attachmentId)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = file.name
      link.click()
      URL.revokeObjectURL(url)
    } catch {
      void message.error('Không tải được tệp.')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="chat-file-card">
      <span className={`chat-file-icon chat-file-icon--${file.type}`}>{file.type}</span>
      <span className="chat-file-body">
        <b>{file.name}</b>
        <small>{file.size}</small>
      </span>
      <button
        type="button"
        className="chat-file-dl"
        title="Tải xuống"
        aria-label={`Tải ${file.name}`}
        onClick={() => { void download() }}
        disabled={downloading}
      >
        <ChatDownloadIcon />
      </button>
    </div>
  )
}
