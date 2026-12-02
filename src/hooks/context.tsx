import type { ReactNode } from 'react'
import { useApp } from './aggregate'
import { AppDataContext } from './appDataContext'

export function AppDataProvider({ children }: { children: ReactNode }) {
  const value = useApp()
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}
