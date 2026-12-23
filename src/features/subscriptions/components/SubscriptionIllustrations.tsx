import type { SubscriptionPlanCode } from '../types/subscription.types'

export function LearningMark() {
  return <svg className="subscriptions__mark" viewBox="0 0 220 174" fill="none" aria-hidden="true">
    <path d="M109 37V4M94 45 77 20M125 45l19-25" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M91 74c-2-29 40-30 39 0-12-9-27-9-39 0Z" fill="currentColor" />
    <path d="M93 76c35 12 6 42 18 74-22-23-49-36-82-37l-3 11c34-1 62 10 84 31-31-20-65-30-104-17l-3 18c43-18 76-15 108 4 34-18 65-22 107-4l-3-18c-38-13-73-3-104 17 22-21 50-32 84-31l-3-11c-32 1-59 13-81 37-8-28 20-60-16-75Z" fill="currentColor" />
    <ellipse cx="110" cy="76" rx="6" ry="4" fill="currentColor" />
  </svg>
}

export function PlanIcon({ code }: { code: SubscriptionPlanCode }) {
  return <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
    {code === 'free' ? <>
      <path d="M24 42V24M24 31l-9-11M24 26l10-13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M21 30C8 29 8 17 8 17c13-1 17 7 13 13ZM26 25C24 12 39 9 39 9s3 14-13 16Z" fill="currentColor" />
      <path d="m12 21 8 7m8-6 7-9" stroke="#fff7ed" strokeWidth="1.2" />
    </> : code === 'monthly' ? <>
      <path d="m3 17 21-10 21 10-21 11L3 17ZM11 24v12c8 6 18 6 26 0V24l-13 7-13-7Z" fill="currentColor" />
      <path d="M43 19v16" stroke="currentColor" strokeWidth="2" /><circle cx="43" cy="37" r="2" fill="currentColor" />
    </> : <>
      <path d="m5 17 9-10h20l9 10-19 25L5 17Z" fill="currentColor" />
      <path d="M5 17h38M14 7l-1 10 11 25 11-25-1-10M13 17 24 7l11 10M24 7v35" stroke="#fff7ed" strokeWidth="1.3" strokeLinejoin="round" />
    </>}
  </svg>
}

