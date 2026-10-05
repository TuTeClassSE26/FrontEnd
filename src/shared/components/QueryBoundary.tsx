import { QueryClient, QueryClientContext, QueryClientProvider } from '@tanstack/react-query'
import { useContext, useState, type PropsWithChildren } from 'react'

/** Allow reusable feature editors to run inside or outside the application provider. */
export function QueryBoundary({ children }: PropsWithChildren) {
  const current=useContext(QueryClientContext)
  const [client]=useState(() => new QueryClient())
  return current? children:<QueryClientProvider client={client}>{children}</QueryClientProvider>
}
