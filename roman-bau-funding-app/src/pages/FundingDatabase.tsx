import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, DemoBadge, DemoNotice, Empty, PageHead, ScoreBadge } from '../components/ui'
import { eurLabel } from '../components/format'
import { useFunding } from '../hooks/useAppData'
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  EMPTY_FILTERS,
  daysUntilDeadline,
  filterAndSort,
  type FundingFilters,
  type SortKey,
} from '../features/funding/fundingEngine'
import type { RelevanceScore } from '../data/types'

const SCORES: RelevanceScore[] = ['A', 'B', 'C', 'D', 'X']

export default function FundingDatabase() {
  const funding = useFunding()
  const [filters, setFilters] = useState<FundingFilters>(EMPTY_FILTERS)
  const [sortKey, setSortKey] = useState<SortKey>('score')

  const rows = useMemo(() => filterAndSort(funding, filters, sortKey), [funding, filters, sortKey])

  const set = <K extends keyof FundingFilters>(key: K, value: FundingFilters[K]) =>
    setFilters((f) => ({ ...f, [key]: value }))

  return (
    <>
      <PageHead title="Baza de finantari">
        {funding.length} programe inregistrate. Filtreaza dupa categorie, relevanta si termen.
      </PageHead>

      <DemoNotice />

      <Card title="Filtre">
        <div className="stack">
          <input
            placeholder="Cauta dupa denumire, institutie, investitie eligibila..."
            value={filters.search}
            onChange={(e) => set('search', e.target.value)}
          />

          <div className="btn-group">
            <button
              className={`chip ${filters.category === 'ALL' ? 'active' : ''}`}
              onClick={() => set('category', 'ALL')}
            >
              Toate categoriile
            </button>
            {CATEGORY_ORDER.map((c) => (
              <button
                key={c}
                className={`chip ${filters.category === c ? 'active' : ''}`}
                onClick={() => set('category', c)}
              >
                {CATEGORY_LABELS[c]}
              </button>
            ))}
          </div>

          <div className="btn-group">
            <button className={`chip ${filters.score === 'ALL' ? 'active' : ''}`} onClick={() => set('score', 'ALL')}>
              Toate scorurile
            </button>
            {SCORES.map((s) => (
              <button key={s} className={`chip ${filters.score === s ? 'active' : ''}`} onClick={() => set('score', s)}>
                Scor {s}
              </button>
            ))}
          </div>

          <div className="row">
            <label className="check-row">
              <input
                type="checkbox"
                checked={filters.onlyBeforeStart}
                onChange={(e) => set('onlyBeforeStart', e.target.checked)}
              />
              Doar cele care cer depunere inainte de Projektstart
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={filters.onlyExpiringSoon}
                onChange={(e) => set('onlyExpiringSoon', e.target.checked)}
              />
              Doar termene sub 90 de zile
            </label>
          </div>

          <div className="row">
            <span className="small muted">Sorteaza dupa:</span>
            {(
              [
                ['score', 'Relevanta'],
                ['amount', 'Suma maxima'],
                ['deadline', 'Termen'],
                ['name', 'Denumire'],
              ] as [SortKey, string][]
            ).map(([key, label]) => (
              <button key={key} className={`chip ${sortKey === key ? 'active' : ''}`} onClick={() => setSortKey(key)}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card title={`Rezultate (${rows.length})`}>
        {rows.length === 0 ? (
          <Empty>Niciun program nu corespunde filtrelor.</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Scor</th>
                  <th>Program</th>
                  <th>Categorie</th>
                  <th className="num">Suma max.</th>
                  <th className="num">Cota</th>
                  <th>Termen</th>
                  <th>Stare</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((f) => {
                  const days = daysUntilDeadline(f)
                  return (
                    <tr key={f.id}>
                      <td>
                        <ScoreBadge score={f.relevanceScore} />
                      </td>
                      <td>
                        <Link to={`/finantari/${f.id}`} style={{ fontWeight: 600 }}>
                          {f.name}
                        </Link>
                        <div className="tiny muted">{f.institution}</div>
                        {f.mustApplyBeforeStart && (
                          <span className="badge badge-danger" style={{ marginTop: '0.25rem' }}>
                            Depune inainte de start
                          </span>
                        )}
                      </td>
                      <td className="tiny">{CATEGORY_LABELS[f.category]}</td>
                      <td className="num">{eurLabel(f.amountMax)}</td>
                      <td className="num">{f.fundedPercent}%</td>
                      <td className="tiny nowrap">
                        {f.deadline ? (
                          <>
                            {f.deadline}
                            {days !== null && (
                              <div className={days < 0 ? 'badge badge-danger' : days <= 90 ? 'badge badge-warn' : 'tiny muted'}>
                                {days < 0 ? 'expirat' : `${days} zile`}
                              </div>
                            )}
                          </>
                        ) : (
                          <span className="muted">permanent</span>
                        )}
                      </td>
                      <td>
                        <DemoBadge verified={f.verified} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  )
}
