import type { CSSProperties } from 'react'

export const eur = (n: number, digits = 0): string =>
  new Intl.NumberFormat('de-AT', { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(
    Number.isFinite(n) ? n : 0,
  )

export const eurLabel = (n: number, digits = 0): string => `${eur(n, digits)} EUR`

/**
 * Recharts passes `ValueType | undefined` to tooltip formatters, so a bare
 * `(v: number) => string` does not typecheck. This narrows safely.
 */
export const tooltipCurrency = (value: unknown): string =>
  typeof value === 'number' ? eurLabel(value) : String(value ?? '')

export const chartTooltipStyle: CSSProperties = {
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  color: 'var(--text)',
}
