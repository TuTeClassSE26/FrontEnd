import { splitTextWithLinks } from '../../utils/chatLinks'

export function ChatLinkedText({ text }: { text: string }) {
  const segments = splitTextWithLinks(text)
  if (segments.length === 0) return null
  return (
    <div>
      {segments.map((segment, index) =>
        segment.type === 'link' ? (
          <a
            key={`${segment.value}-${index}`}
            href={segment.value}
            target="_blank"
            rel="noopener noreferrer"
            className="chat-text-link"
          >
            {segment.value}
          </a>
        ) : (
          <span key={`${index}-${segment.value.slice(0, 12)}`}>{segment.value}</span>
        ),
      )}
    </div>
  )
}
