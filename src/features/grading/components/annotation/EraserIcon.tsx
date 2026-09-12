interface EraserIconProps {
  className?: string
}

export function EraserIcon({ className }: EraserIconProps) {
  return <svg
    className={className}
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m4.2 13.1 8.6-8.6a2.2 2.2 0 0 1 3.1 0l3.6 3.6a2.2 2.2 0 0 1 0 3.1L10.7 20H7.4l-3.2-3.2a2.6 2.6 0 0 1 0-3.7Z" />
    <path d="m8.5 8.8 6.7 6.7M10.7 20h9.1" />
  </svg>
}
