import { Suspense } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { AppRouter } from '@/app/router'
import { Loading } from '@/shared/components/Loading/Loading'
import { AppErrorBoundary } from '@/shared/components/AppErrorBoundary'
import { ChatAlertHost } from '@/features/chat/services/ChatAlertRuntime'

export default function App() {
  return (
    <BrowserRouter>
      <AppErrorBoundary>
        <ChatAlertHost />
        <Suspense fallback={<Loading />}>
          <AppRouter />
        </Suspense>
      </AppErrorBoundary>
    </BrowserRouter>
  )
}
