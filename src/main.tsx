import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AppProviders } from '@/app/providers/AppProviders'
import App from '@/app/App'
import '@/styles/variables.css'
import '@/styles/global.css'
import { env } from '@/config/env.config'

async function enableMocking() {
  if (!env.enableMocks) return
  const { mockWorker } = await import('@/mocks/browser')
  await mockWorker.start({ onUnhandledRequest: 'bypass' })
}

void enableMocking().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AppProviders>
        <App />
      </AppProviders>
    </StrictMode>,
  )
})
