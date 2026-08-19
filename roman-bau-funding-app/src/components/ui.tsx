import type { ReactNode } from 'react'
import type { RelevanceScore } from '../data/types'


export function Card({
  title,
  actions,
  children,
  className = '',
}: {
  title?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="card-title">
          {typeof title === 'string' ? <h2>{title}</h2> : title}
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}

export function Kpi({
  label,
  value,
  hint,
  accent,
}: {
  label: string
  value: ReactNode
  hint?: string
  accent?: string
}) {
  return (
    <div className="kpi" style={accent ? ({ ['--accent' as string]: accent } as React.CSSProperties) : undefined}>
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{value}</span>
      {hint && <span className="kpi-hint">{hint}</span>}
    </div>
  )
}

/** The mandatory unverified-data marker. Shown wherever demo funding data appears. */
export function DemoBadge({ verified }: { verified: boolean }) {
  if (verified) {
    return <span className="badge badge-ok">VERIFICAT</span>
  }
  return (
    <span className="badge badge-demo" title="Date demonstrative — neconfirmate de o sursa oficiala">
      DEMO / NEVERIFICAT
    </span>
  )
}

export function ScoreBadge({ score }: { score: RelevanceScore }) {
  return (
    <span className={`score score-${score}`} title={`Relevanta ${score}`}>
      {score}
    </span>
  )
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <span className="tiny muted">{hint}</span>}
    </label>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}

export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="page-head">
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </header>
  )
}

export function DemoNotice({ children }: { children?: ReactNode }) {
  return (
    <div className="demo-banner">
      <strong>ATENTIE — DATE DEMONSTRATIVE.</strong>{' '}
      {children ??
        'Toate programele de finantare din aplicatie sunt inregistrari DEMO, neconfirmate de o sursa oficiala. Sumele, procentele si termenele sunt ilustrative. Verifica fiecare program pe site-ul institutiei inainte de a lua orice decizie.'}
    </div>
  )
}

export function StatRow({ label, value, strong }: { label: string; value: ReactNode; strong?: boolean }) {
  return (
    <div className="spread">
      <span className="small muted">{label}</span>
      <span className={`small num ${strong ? 'mono' : ''}`} style={strong ? { fontWeight: 700 } : undefined}>
        {value}
      </span>
    </div>
  )
}
