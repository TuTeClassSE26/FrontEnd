import type { PropsWithChildren } from 'react'
import { QueryProvider } from '@/app/providers/QueryProvider'
import { RealtimeProvider } from '@/app/providers/RealtimeProvider'
import { ThemeProvider } from '@/app/providers/ThemeProvider'

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <QueryProvider>
      <RealtimeProvider>
        <ThemeProvider>{children}</ThemeProvider>
      </RealtimeProvider>
    </QueryProvider>
  )
}
