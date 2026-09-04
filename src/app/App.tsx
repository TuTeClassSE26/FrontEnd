import { Suspense } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { AppRouter } from '@/app/router'
import { Loading } from '@/shared/components/Loading/Loading'
import { AppErrorBoundary } from '@/shared/components/AppErrorBoundary'

export default function App() {
  return (
    <BrowserRouter>
      <AppErrorBoundary>
        <Suspense fallback={<Loading />}>
          <AppRouter />
        </Suspense>
      </AppErrorBoundary>
    </BrowserRouter>
  )
}
