import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { fetchChatAttachmentContent } from '../../api/chat.api'
import type { ChatAudio } from '../../types/chat.types'
import { ChatPauseIcon, ChatPlayIcon } from './ChatIcons'

interface ChatAudioPlayerProps {
  audio: ChatAudio
}

export function ChatAudioPlayer({ audio }: ChatAudioPlayerProps) {
  const elRef = useRef<HTMLAudioElement>(null)
  const objectUrlRef = useRef<string | undefined>(undefined)
  const [src, setSrc] = useState(audio.previewUrl)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState((audio.durationMs ?? 0) / 1000)

  useEffect(() => {
    if (audio.previewUrl) {
      setSrc(audio.previewUrl)
      return
    }
    let cancelled = false
    void fetchChatAttachmentContent(audio.attachmentId)
      .then(blob => {
        if (cancelled) return
        objectUrlRef.current = URL.createObjectURL(blob)
        setSrc(objectUrlRef.current)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    }
  }, [audio.attachmentId, audio.previewUrl])

  useEffect(() => {
    setDuration((audio.durationMs ?? 0) / 1000)
  }, [audio.durationMs])

  const onLoaded = () => {
    const media = elRef.current
    if (!media) return
    if (Number.isFinite(media.duration) && media.duration > 0) setDuration(media.duration)
  }

  const toggle = () => {
    const media = elRef.current
    if (!media || !src) return
    if (media.paused) void media.play()
    else media.pause()
  }

  const onSeek = (event: ChangeEvent<HTMLInputElement>) => {
    const next = Number(event.target.value)
    if (elRef.current) elRef.current.currentTime = next
    setCurrent(next)
  }

  if (!src) {
    return <div className="chat-audio-loading">Đang tải ghi âm…</div>
  }

  const total = duration > 0 ? duration : 0
  const progressMax = total > 0 ? total : Math.max(current, 1)

  return (
    <div className="chat-audio-player">
      <audio
        ref={elRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={onLoaded}
        onDurationChange={onLoaded}
        onTimeUpdate={() => setCurrent(elRef.current?.currentTime ?? 0)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false)
          setCurrent(0)
        }}
      />
      <button
        type="button"
        className="chat-audio-toggle"
        onClick={toggle}
        aria-label={playing ? 'Tạm dừng' : 'Phát'}
      >
        {playing ? <ChatPauseIcon /> : <ChatPlayIcon />}
      </button>
      <input
        className="chat-audio-seek"
        type="range"
        min={0}
        max={progressMax}
        step={0.1}
        value={Math.min(current, progressMax)}
        onChange={onSeek}
        aria-label="Tua ghi âm"
      />
      <span className="chat-audio-time">
        {formatClock(current)} / {formatClock(total)}
      </span>
    </div>
  )
}

function formatClock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const whole = Math.floor(seconds)
  const minutes = Math.floor(whole / 60)
  const rest = whole % 60
  return `${minutes}:${String(rest).padStart(2, '0')}`
}
