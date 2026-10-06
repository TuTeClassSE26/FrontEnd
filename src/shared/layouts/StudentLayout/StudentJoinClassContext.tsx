import { createContext, useContext } from 'react'

const StudentJoinClassContext = createContext<() => void>(() => {})

export const StudentJoinClassProvider = StudentJoinClassContext.Provider

export function useOpenJoinClass() {
  return useContext(StudentJoinClassContext)
}
