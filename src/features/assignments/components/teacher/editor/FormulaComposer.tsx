import { createContext, lazy, Suspense, useContext, useState, type ReactNode } from 'react'

const FormulaComposerPanel = lazy(() => import('./FormulaComposerPanel').then((module) => ({ default: module.FormulaComposerPanel })))

interface FormulaRequest { latex: string; apply: (latex: string) => void }
const FormulaContext = createContext<(request: FormulaRequest) => void>(() => undefined)

export const useFormulaComposer = () => useContext(FormulaContext)

export function FormulaComposer({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<FormulaRequest | null>(null)
  return <FormulaContext.Provider value={setRequest}>
    {children}
    {request && <Suspense fallback={<span role="status">Đang tải công cụ công thức…</span>}><FormulaComposerPanel initialValue={request.latex} onCancel={() => setRequest(null)} onApply={(latex) => {
      request.apply(latex)
      setRequest(null)
    }} /></Suspense>}
  </FormulaContext.Provider>
}
