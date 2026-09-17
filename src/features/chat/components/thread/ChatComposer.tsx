import type { ChangeEvent, FormEvent, KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { fetchChatMentionCandidates } from '../../api/chat.api'
import type { ChatMentionCandidate, ChatMessage, ChatPendingAttachment, ChatPendingMention } from '../../types/chat.types'
import { CHAT_COMPOSER_EMOJIS, MAX_VOICE_SECONDS, mergeMentionCandidates } from '../../utils/chat.utils'
import { setChatAlertBusy } from '../../services/chatAlertBusy'
import { ChatAttachIcon, ChatEmojiIcon, ChatMicIcon, ChatReplyIcon, ChatSendIcon } from './ChatIcons'

const CHAT_FILE_ACCEPT = '.jpg,.jpeg,.jfif,.png,.webp,.pdf,.docx,.xlsx,.pptx,.txt,.zip,.rar,image/jpeg,image/pjpeg,image/jfif,image/png,image/webp'

interface ChatComposerProps {
  conversationId: string | null
  mentionAllEnabled?: boolean
  value: string
  onChange: (value: string) => void
  onSend: () => void
  onPickFiles: (files: File[]) => void
  onRemovePending: (localId: string) => void
  pendingAttachments: ChatPendingAttachment[]
  pendingMentions: ChatPendingMention[]
  onMentionsChange: (mentions: ChatPendingMention[]) => void
  replyTarget: ChatMessage | null
  onClearReply: () => void
  onInsertEmoji: (emoji: string) => void
  disabled?: boolean
  sending?: boolean
}

export function ChatComposer({
  conversationId,
  mentionAllEnabled = false,
  value,
  onChange,
  onSend,
  onPickFiles,
  onRemovePending,
  pendingAttachments,
  pendingMentions,
  onMentionsChange,
  replyTarget,
  onClearReply,
  onInsertEmoji,
  disabled = false,
  sending = false,
}: ChatComposerProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const streamRef = useRef<MediaStream | null>(null)
  const tickRef = useRef<number | undefined>(undefined)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [mentionOpen, setMentionOpen] = useState(false)
  const [mentionQuery, setMentionQuery] = useState('')
  const [mentionIndex, setMentionIndex] = useState(0)
  const [candidates, setCandidates] = useState<ChatMentionCandidate[]>([])
  const [recording, setRecording] = useState(false)
  const [recordSeconds, setRecordSeconds] = useState(0)
  const [recordError, setRecordError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      stopRecordingTracks()
      setChatAlertBusy('recording', false)
    }
  }, [])

  useEffect(() => {
    stopRecordingTracks()
    setRecording(false)
    setChatAlertBusy('recording', false)
    setRecordSeconds(0)
    setRecordError(null)
  }, [conversationId])

  useEffect(() => {
    if (replyTarget) inputRef.current?.focus()
  }, [replyTarget])

  useEffect(() => {
    if (!emojiOpen && !mentionOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setEmojiOpen(false)
      setMentionOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [emojiOpen, mentionOpen])

  useEffect(() => {
    if (!mentionOpen || !conversationId) return
    const handle = window.setTimeout(() => {
      void fetchChatMentionCandidates(conversationId, mentionQuery)
        .then(result => {
          setCandidates(mergeMentionCandidates(result.items, mentionAllEnabled, mentionQuery))
          setMentionIndex(0)
        })
        .catch(() => setCandidates(mentionAllEnabled ? mergeMentionCandidates([], true, mentionQuery) : []))
    }, 200)
    return () => window.clearTimeout(handle)
  }, [mentionOpen, mentionQuery, conversationId, mentionAllEnabled])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!disabled && !sending && !mentionOpen && !recording) onSend()
  }
  const hasReadyFile = pendingAttachments.some(item => item.status === 'ready')
  const hasUploading = pendingAttachments.some(item => item.status === 'uploading')
  const canSubmit = !disabled && !sending && (Boolean(value.trim()) || hasReadyFile) && !hasUploading && !recording

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (files.length > 0) onPickFiles(files)
  }

  const detectMention = (nextValue: string, caret: number) => {
    const before = nextValue.slice(0, caret)
    const match = before.match(/(^|[\s])@([^\s@]*)$/)
    if (!match) {
      setMentionOpen(false)
      return
    }
    setMentionQuery(match[2] ?? '')
    setMentionOpen(true)
  }

  const insertMention = (candidate: ChatMentionCandidate) => {
    const input = inputRef.current
    const caret = input?.selectionStart ?? value.length
    const before = value.slice(0, caret)
    const match = before.match(/(^|[\s])@([^\s@]*)$/)
    if (!match || match.index == null) return
    const tokenStart = match.index + match[1].length
    const next = `${value.slice(0, tokenStart)}@${candidate.displayName} ${value.slice(caret)}`
    onChange(next)
    const nextMention: ChatPendingMention = candidate.mentionAll
      ? { userId: candidate.userId, displayName: candidate.displayName, mentionAll: true }
      : { userId: candidate.userId, displayName: candidate.displayName }
    const already = candidate.mentionAll
      ? pendingMentions.some(item => item.mentionAll)
      : pendingMentions.some(item => item.userId === candidate.userId)
    if (!already) {
      onMentionsChange([...pendingMentions, nextMention])
    }
    setMentionOpen(false)
    window.setTimeout(() => inputRef.current?.focus(), 0)
  }

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (!mentionOpen || candidates.length === 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setMentionIndex(index => (index + 1) % candidates.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setMentionIndex(index => (index - 1 + candidates.length) % candidates.length)
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault()
      insertMention(candidates[mentionIndex] ?? candidates[0])
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setMentionOpen(false)
    }
  }

  const stopRecordingTracks = () => {
    if (tickRef.current) window.clearInterval(tickRef.current)
    tickRef.current = undefined
    recorderRef.current?.stop()
    recorderRef.current = null
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
  }

  const startRecording = async () => {
    setRecordError(null)
    if (!window.isSecureContext) {
      setRecordError('Cần HTTPS hoặc localhost để ghi âm.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const mime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4'
      const recorder = new MediaRecorder(stream, { mimeType: mime })
      chunksRef.current = []
      recorder.ondataavailable = event => {
        if (event.data.size > 0) chunksRef.current.push(event.data)
      }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || mime })
        if (blob.size > 0) {
          const extension = mime.includes('webm') ? 'webm' : 'm4a'
          const file = new File([blob], `ghi-am.${extension}`, { type: blob.type || mime })
          onPickFiles([file])
        }
        stream.getTracks().forEach(track => track.stop())
      }
      recorderRef.current = recorder
      recorder.start()
      setRecording(true)
      setChatAlertBusy('recording', true)
      setRecordSeconds(0)
      tickRef.current = window.setInterval(() => {
        setRecordSeconds(current => {
          if (current + 1 >= MAX_VOICE_SECONDS) {
            stopRecordingTracks()
            setRecording(false)
            setChatAlertBusy('recording', false)
            return MAX_VOICE_SECONDS
          }
          return current + 1
        })
      }, 1000)
    } catch (error) {
      const name = error instanceof DOMException ? error.name : ''
      if (name === 'NotAllowedError') setRecordError('Bạn chưa cho phép microphone.')
      else if (name === 'NotFoundError') setRecordError('Không tìm thấy microphone.')
      else setRecordError('Không ghi âm được trên thiết bị này.')
    }
  }

  const cancelRecording = () => {
    chunksRef.current = []
    stopRecordingTracks()
    setRecording(false)
    setChatAlertBusy('recording', false)
    setRecordSeconds(0)
  }

  const stopAndAttach = () => {
    stopRecordingTracks()
    setRecording(false)
    setChatAlertBusy('recording', false)
  }

  const pendingImages = pendingAttachments.filter(item => Boolean(item.previewUrl) && item.mediaKind !== 'Audio')
  const pendingFiles = pendingAttachments.filter(item => !item.previewUrl || item.mediaKind === 'Audio')
  const replyLabel = replyTarget
    ? replyTarget.text.trim() || (replyTarget.audio?.length ? 'Ghi âm' : replyTarget.images?.length ? 'Ảnh' : 'File')
    : ''

  return (
    <form className="chat-compose" onSubmit={submit}>
      {replyTarget ? (
        <div className="chat-reply-preview">
          <span className="chat-reply-preview-icon" aria-hidden="true">
            <ChatReplyIcon />
          </span>
          <div className="chat-reply-preview-body">
            <strong>Trả lời {replyTarget.senderName}</strong>
            <span>{replyLabel}</span>
          </div>
          <button type="button" className="chat-reply-preview-close" onClick={onClearReply} aria-label="Hủy trả lời">
            ×
          </button>
        </div>
      ) : null}
      {pendingImages.length > 0 ? (
        <div className="chat-compose-thumbs">
          {pendingImages.map(item => (
            <div key={item.localId} className={`chat-compose-thumb-wrap${item.status === 'error' ? ' is-error' : ''}`}>
              <img src={item.previewUrl} alt={item.name} className="chat-compose-thumb" />
              {item.status === 'uploading' ? <span className="chat-compose-thumb-meta">{item.progress}%</span> : null}
              {item.status === 'error' ? <span className="chat-compose-thumb-meta">{item.error ?? 'Lỗi'}</span> : null}
              <button
                type="button"
                className="chat-compose-chip-remove chat-compose-thumb-remove"
                onClick={() => onRemovePending(item.localId)}
                aria-label={`Gỡ ${item.name}`}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      ) : null}
      {pendingFiles.length > 0 ? (
        <div className="chat-compose-previews">
          {pendingFiles.map(item => (
            <div key={item.localId} className={`chat-compose-chip${item.status === 'error' ? ' is-error' : ''}`}>
              <span className="chat-compose-chip-name">{item.name}</span>
              {item.status === 'uploading' ? <small>{item.progress}%</small> : null}
              {item.status === 'error' ? <small>{item.error ?? 'Lỗi'}</small> : null}
              <button
                type="button"
                className="chat-compose-chip-remove"
                onClick={() => onRemovePending(item.localId)}
                aria-label={`Gỡ ${item.name}`}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      ) : null}
      {recordError ? <div className="chat-record-error">{recordError}</div> : null}
      {recording ? (
        <div className="chat-compose-row">
          <div className="chat-record-bar" role="status">
            <span>Đang ghi {formatTimer(recordSeconds)}</span>
            <button type="button" onClick={stopAndAttach}>Dừng</button>
            <button type="button" className="chat-record-cancel" onClick={cancelRecording}>Hủy</button>
          </div>
        </div>
      ) : (
        <div className="chat-compose-row">
          <input
            ref={fileRef}
            type="file"
            accept={CHAT_FILE_ACCEPT}
            multiple
            hidden
            onChange={onFileChange}
          />
          <button
            type="button"
            className="chat-compose-btn"
            title="Đính kèm"
            onClick={() => fileRef.current?.click()}
            disabled={disabled}
          >
            <ChatAttachIcon />
          </button>
          <div className="chat-emoji-wrap">
            <button
              type="button"
              className="chat-compose-btn"
              title="Emoji"
              onClick={() => setEmojiOpen(open => !open)}
              disabled={disabled}
            >
              <ChatEmojiIcon />
            </button>
            {emojiOpen ? (
              <div className="chat-emoji-picker" role="listbox">
                {CHAT_COMPOSER_EMOJIS.map(emoji => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      onInsertEmoji(emoji)
                      setEmojiOpen(false)
                      inputRef.current?.focus()
                    }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <button
            type="button"
            className="chat-compose-btn"
            title="Ghi âm"
            onClick={() => void startRecording()}
            disabled={disabled}
          >
            <ChatMicIcon />
          </button>
          <div className="chat-compose-input-wrap">
            {mentionOpen && candidates.length > 0 ? (
              <ul className="chat-mention-menu">
                {candidates.map((item, index) => (
                  <li key={item.mentionAll ? 'mention-all' : item.userId}>
                    <button
                      type="button"
                      className={index === mentionIndex ? 'is-active' : undefined}
                      onClick={() => insertMention(item)}
                    >
                      <b>{item.displayName}</b>
                      <small>{item.mentionAll || item.role === 'everyone' ? 'Cả lớp' : item.role === 'Teacher' ? 'Giáo viên' : 'Học sinh'}</small>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <input
              ref={inputRef}
              className="chat-compose-input"
              value={value}
              onChange={event => {
                const next = event.target.value
                onChange(next)
                onMentionsChange(pendingMentions.filter(item => next.includes(`@${item.displayName}`)))
                detectMention(next, event.target.selectionStart ?? next.length)
              }}
              onKeyDown={onInputKeyDown}
              placeholder={disabled ? 'Chỉ xem, không gửi được tin.' : 'Nhập tin nhắn...'}
              aria-label="Nhập tin nhắn"
              disabled={disabled || sending}
            />
          </div>
          <button type="submit" className="chat-send-btn" disabled={!canSubmit} title="Gửi">
            <ChatSendIcon />
          </button>
        </div>
      )}
    </form>
  )
}

function formatTimer(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}
