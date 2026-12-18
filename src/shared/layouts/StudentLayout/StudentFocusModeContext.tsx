import { createContext, useContext, useEffect } from 'react'

/**
 * Focus mode: while a student plays a full-screen task (learning path games, tests), the workspace header with its
 * navigation is not rendered, so the student cannot leave the task through it. The task's own "Thoát" button exits.
 */
const StudentFocusModeContext = createContext<(active: boolean) => void>(() => {})

export const StudentFocusModeProvider = StudentFocusModeContext.Provider

/** Hides the student header while `active` is true; restores it when it turns false or the page unmounts. */
export function useStudentFocusMode(active: boolean) {
  const setFocusMode = useContext(StudentFocusModeContext)
  useEffect(() => {
    if (!active) return
    setFocusMode(true)
    return () => setFocusMode(false)
  }, [active, setFocusMode])
}
