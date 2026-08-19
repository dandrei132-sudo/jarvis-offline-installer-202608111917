import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useState } from 'react'
import { db } from '../data/db'
import type { AppSettings, CashFlowInputs, CompanyProfile } from '../data/types'

export function useCompany(): CompanyProfile | undefined {
  return useLiveQuery(() => db.company.get('company'), [])
}

export function useFunding() {
  return useLiveQuery(() => db.funding.toArray(), [], [])
}

export function useInvestments() {
  return useLiveQuery(() => db.investments.toArray(), [], [])
}

export function useApplications() {
  return useLiveQuery(() => db.applications.toArray(), [], [])
}

export function useTasks() {
  return useLiveQuery(() => db.tasks.orderBy('order').toArray(), [], [])
}

export function useDocuments() {
  return useLiveQuery(() => db.documents.toArray(), [], [])
}

export function useRadarSources() {
  return useLiveQuery(() => db.radarSources.toArray(), [], [])
}

export function useRadarFindings() {
  return useLiveQuery(() => db.radarFindings.orderBy('foundAt').reverse().toArray(), [], [])
}

export function useCashFlowInputs(): CashFlowInputs | undefined {
  return useLiveQuery(() => db.cashflow.get('cashflow'), [])
}

export function useSettings(): AppSettings | undefined {
  return useLiveQuery(() => db.settings.get('settings'), [])
}

const THEME_KEY = 'roman-bau-theme'

export type Theme = 'light' | 'dark'

function readInitialTheme(): Theme {
  const stored = localStorage.getItem(THEME_KEY)
  if (stored === 'light' || stored === 'dark') return stored
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Theme lives in localStorage (instant, no async flash) and is mirrored into Dexie settings. */
export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(readInitialTheme)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem(THEME_KEY, theme)
    void db.settings.get('settings').then((s) => {
      if (s && s.theme !== theme) void db.settings.put({ ...s, theme })
    })
  }, [theme])

  const toggle = useCallback(() => setTheme((t) => (t === 'light' ? 'dark' : 'light')), [])
  return [theme, toggle]
}

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  return online
}
