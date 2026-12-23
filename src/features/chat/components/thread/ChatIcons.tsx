import type { ReactNode, SVGProps } from 'react'

function Icon(props: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" {...props} />
}

export function ChatLinkIcon() {
  return (
    <Icon>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </Icon>
  )
}

export function ChatSearchIcon() {
  return <Icon><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></Icon>
}

export function ChatFilterIcon() {
  return <Icon><path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" /></Icon>
}

export function ChatBackIcon() {
  return <Icon><path d="m15 18-6-6 6-6" /></Icon>
}

export function ChatCloseIcon() {
  return <Icon><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>
}

export function ChatChevronUpIcon() {
  return <Icon><path d="m18 15-6-6-6 6" /></Icon>
}

export function ChatChevronDownIcon() {
  return <Icon><path d="m6 9 6 6 6-6" /></Icon>
}

export function ChatJumpLatestIcon() {
  return (
    <Icon>
      <path d="m6 6 6 6 6-6" />
      <path d="m6 12 6 6 6-6" />
    </Icon>
  )
}

export function ChatSidebarIcon() {
  return (
    <Icon>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M15 4v16" />
    </Icon>
  )
}

export function ChatMoreIcon() {
  return <Icon><circle cx="12" cy="5" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="12" cy="19" r="1" /></Icon>
}

export function ChatChevronIcon() {
  return <Icon><path d="m6 9 6 6 6-6" /></Icon>
}

export function ChatReadIcon() {
  return <Icon><path d="M20 6 9 17l-5-5" /></Icon>
}

export function ChatDownloadIcon() {
  return <Icon><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="M7 10l5 5 5-5" /><path d="M12 15V3" /></Icon>
}

export function ChatAttachIcon() {
  return <Icon><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" /></Icon>
}

export function ChatEmojiIcon() {
  return <Icon><circle cx="12" cy="12" r="10" /><path d="M8 14s1.5 2 4 2 4-2 4-2" /><line x1="9" y1="9" x2="9.01" y2="9" /><line x1="15" y1="9" x2="15.01" y2="9" /></Icon>
}

export function ChatMicIcon() {
  return (
    <Icon>
      <path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
      <path d="M19 10v1a7 7 0 0 1-14 0v-1" />
      <line x1="12" y1="18" x2="12" y2="22" />
    </Icon>
  )
}

export function ChatReplyIcon() {
  return <Icon><path d="m9 17-5-5 5-5" /><path d="M20 18v-2a4 4 0 0 0-4-4H4" /></Icon>
}

export function ChatSendIcon() {
  return <Icon><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></Icon>
}

export function ChatAlertIcon() {
  return <Icon><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></Icon>
}

export function ChatWarnIcon() {
  return <Icon><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></Icon>
}

export function ChatLikeIcon() {
  return (
    <Icon>
      <path d="M7 10v10H4a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1h3z" />
      <path d="M7 10 11 3h1a3 3 0 0 1 3 3v2h5.2a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 19 19H7" />
    </Icon>
  )
}

export function ChatPinIcon() {
  return (
    <Icon fill="currentColor" stroke="none">
      <path d="M16 9V4h1a1 1 0 1 0 0-2H7a1 1 0 0 0 0 2h1v5a3 3 0 0 1-3 3v2h6v7h2v-7h6v-2a3 3 0 0 1-3-3z" />
    </Icon>
  )
}

export function ChatPlayIcon() {
  return <Icon><polygon points="8 5 19 12 8 19 8 5" fill="currentColor" stroke="none" /></Icon>
}

export function ChatPauseIcon() {
  return <Icon><rect x="6" y="5" width="4" height="14" fill="currentColor" stroke="none" /><rect x="14" y="5" width="4" height="14" fill="currentColor" stroke="none" /></Icon>
}

export function ChatBellIcon() {
  return (
    <Icon>
      <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10 21a2 2 0 0 0 4 0" />
    </Icon>
  )
}

export function ChatBellOffIcon() {
  return (
    <Icon>
      <path d="M6 8a6 6 0 0 1 10.7-3.7" />
      <path d="M18 8c0 7 3 9 3 9H7" />
      <path d="M10 21a2 2 0 0 0 4 0" />
      <path d="m3 3 18 18" />
    </Icon>
  )
}

export function ChatDndIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="10" />
      <path d="M8 12h8" />
    </Icon>
  )
}

export function ChatEditIcon() {
  return <Icon><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /><path d="m15 5 4 4" /></Icon>
}

export function ChatActivityGlyph({ kind }: { kind: 'violet' | 'green' | 'blue' }) {
  const paths: Record<'violet' | 'green' | 'blue', ReactNode> = {
    violet: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
    green: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></>,
    blue: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  }
  return <Icon>{paths[kind]}</Icon>
}
