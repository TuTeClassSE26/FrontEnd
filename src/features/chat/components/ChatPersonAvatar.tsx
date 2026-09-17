import { useEffect, useState } from 'react'
import { chatAvatarColor, chatInitials } from '../utils/chat.utils'

interface ChatPersonAvatarProps {
  className: string
  name: string
  seed: string
  src?: string | null
}

export function ChatPersonAvatar({ className, name, seed, src }: ChatPersonAvatarProps) {
  const photo = src?.trim()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [photo])

  const showPhoto = Boolean(photo) && !failed

  return (
    <span className={className} style={showPhoto ? undefined : { background: chatAvatarColor(seed) }}>
      {showPhoto ? <img src={photo} alt="" onError={() => setFailed(true)} /> : chatInitials(name)}
    </span>
  )
}
