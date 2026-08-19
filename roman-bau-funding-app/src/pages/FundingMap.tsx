import { Link } from 'react-router-dom'
import { Card, DemoBadge, DemoNotice, PageHead, ScoreBadge } from '../components/ui'
import { eurLabel } from '../components/format'
import { useFunding } from '../hooks/useAppData'
import { CATEGORY_LABELS, CATEGORY_ORDER } from '../features/funding/fundingEngine'
import type { FundingCategory } from '../data/types'

const CATEGORY_META: Record<FundingCategory, { color: string; blurb: string }> = {
  NERAMBURSABIL: {
    color: '#0f7b46',
    blurb: 'Bani pe care NU ii dai inapoi. Prioritate maxima — dar aproape toti cer depunerea inainte de Projektstart.',
  },
  CREDIT: {
    color: '#2563eb',
    blurb: 'Bani imprumutati, cu dobanda. Cei subventionati (aws) sunt semnificativ mai ieftini decat banca.',
  },
  GARANTII: {
    color: '#7c3aed',
    blurb: 'Nu primesti bani — primesti ACCES la bani. Statul garanteaza pentru tine cand nu ai colateral.',
  },
  CAPITAL_PRIVAT: {
    color: '#b45309',
    blurb: 'Capital de la asociati, familie sau investitori. Rapid, flexibil, dar cu implicatii personale.',
  },
  LEASING: {
    color: '#0891b2',
    blurb: 'Folosesti utilajul fara sa-l cumperi. Avans mic, dar de regula NU e investitie eligibila pentru granturi.',
  },
  FISCAL: {
    color: '#c8102e',
    blurb: 'Taxe pe care nu le mai platesti. Cea mai ieftina forma de finantare — dar necesita profit sau timing corect.',
  },
}

export default function FundingMap() {
  const funding = useFunding()

  return (
    <>
      <PageHead title="Harta finantarilor">
        Toate sursele de bani grupate pe tip, ca sa vezi dintr-o privire ce e gratuit, ce se ramburseaza si ce doar
        deschide usi.
      </PageHead>

      <DemoNotice />

      <div className="stack">
        {CATEGORY_ORDER.map((cat) => {
          const items = funding.filter((f) => f.category === cat)
          const meta = CATEGORY_META[cat]
          const totalMax = items.reduce((sum, f) => sum + f.amountMax, 0)

          return (
            <Card
              key={cat}
              title={
                <div className="row">
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 3,
                      background: meta.color,
                      display: 'inline-block',
                    }}
                  />
                  <h2>{CATEGORY_LABELS[cat]}</h2>
                  <span className="badge badge-neutral">{items.length}</span>
                </div>
              }
              actions={<span className="small muted">Plafon cumulat: {eurLabel(totalMax)}</span>}
            >
              <p className="small muted">{meta.blurb}</p>
              {items.length === 0 ? (
                <p className="small muted">Nicio inregistrare in aceasta categorie.</p>
              ) : (
                <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
                  {items.map((f) => (
                    <Link
                      key={f.id}
                      to={`/finantari/${f.id}`}
                      className="list-item clickable"
                      style={{ borderLeft: `3px solid ${meta.color}` }}
                    >
                      <div className="row">
                        <ScoreBadge score={f.relevanceScore} />
                        <strong className="small">{f.name}</strong>
                      </div>
                      <span className="tiny muted">{f.institution}</span>
                      <div className="spread">
                        <span className="tiny num">pana la {eurLabel(f.amountMax)}</span>
                        <DemoBadge verified={f.verified} />
                      </div>
                      {f.mustApplyBeforeStart && (
                        <span className="badge badge-danger tiny">Depune inainte de start</span>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </Card>
          )
        })}
      </div>
    </>
  )
}
