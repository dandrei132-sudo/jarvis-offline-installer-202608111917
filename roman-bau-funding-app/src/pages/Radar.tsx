import { useState } from 'react'
import { Card, Empty, Field, Kpi, PageHead } from '../components/ui'
import { useRadarFindings, useRadarSources } from '../hooks/useAppData'
import { db } from '../data/db'
import { checkForUpdates, isAutomationEnabled } from '../features/radar/radarService'
import type { RadarFinding, RadarSource } from '../data/types'

const KIND_LABEL: Record<RadarFinding['kind'], string> = {
  program_nou: 'Program nou',
  modificare: 'Modificare',
  deadline: 'Termen',
  nimic_nou: 'Nimic nou',
}

const KIND_BADGE: Record<RadarFinding['kind'], string> = {
  program_nou: 'badge-ok',
  modificare: 'badge-info',
  deadline: 'badge-warn',
  nimic_nou: 'badge-neutral',
}

export default function Radar() {
  const sources = useRadarSources()
  const findings = useRadarFindings()
  const [logFor, setLogFor] = useState<RadarSource | null>(null)
  const [draft, setDraft] = useState({ title: '', summary: '', kind: 'program_nou' as RadarFinding['kind'], url: '' })
  const [checkMsg, setCheckMsg] = useState<string | null>(null)

  const automation = isAutomationEnabled()
  const neverChecked = sources.filter((s) => !s.lastChecked).length

  const markChecked = async (source: RadarSource) => {
    await db.radarSources.put({ ...source, lastChecked: new Date().toISOString() })
  }

  const runCheck = async (source: RadarSource) => {
    const result = await checkForUpdates(source)
    setCheckMsg(result.message)
    if (result.automated && result.findings.length > 0) {
      for (const f of result.findings) {
        await db.radarFindings.put({
          id: `find-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          sourceId: source.id,
          title: f.title,
          summary: f.summary,
          kind: 'program_nou',
          foundAt: new Date().toISOString(),
          url: f.url,
        })
      }
      await markChecked(source)
    }
  }

  const saveFinding = async () => {
    if (!logFor || !draft.title.trim()) return
    await db.radarFindings.put({
      id: `find-${Date.now()}`,
      sourceId: logFor.id,
      title: draft.title,
      summary: draft.summary,
      kind: draft.kind,
      foundAt: new Date().toISOString(),
      url: draft.url || logFor.url,
    })
    await markChecked(logFor)
    setLogFor(null)
    setDraft({ title: '', summary: '', kind: 'program_nou', url: '' })
  }

  return (
    <>
      <PageHead title="Radar finantari">
        Urmareste institutiile care publica programe si tine un jurnal al schimbarilor gasite.
      </PageHead>

      <div className="alert alert-info" style={{ marginBottom: '1rem' }}>
        <strong className="small">Verificarea automata NU este activata.</strong>
        <p className="small" style={{ margin: 0 }}>
          Aceasta aplicatie functioneaza complet offline si <strong>nu acceseaza internetul</strong>. Nu poate deci sa
          descopere singura programe noi — si nu inventeaza rezultate, pentru ca datele false sunt mai periculoase
          decat lipsa datelor. Fluxul actual este manual: deschizi sursa, verifici ce s-a schimbat, inregistrezi
          constatarea in jurnal.
        </p>
        <p className="tiny muted" style={{ margin: 0 }}>
          Pentru dezvoltatori: interfata <code>checkForUpdates(source)</code> din{' '}
          <code>src/features/radar/radarService.ts</code> este deja conectata la aceasta pagina. Implementeaza un
          fetcher real (proxy server-side sau API cu CORS) si inregistreaza-l cu <code>setUpdateChecker()</code> —
          intreg UI-ul de mai jos va functiona fara alte modificari.
        </p>
      </div>

      <div className="grid" style={{ marginBottom: '1rem' }}>
        <Kpi label="Surse urmarite" value={sources.length} />
        <Kpi label="Niciodata verificate" value={neverChecked} accent={neverChecked > 0 ? 'var(--warn)' : undefined} />
        <Kpi label="Constatari in jurnal" value={findings.length} accent="var(--info)" />
        <Kpi label="Verificare automata" value={automation ? 'Activa' : 'Inactiva'} accent="var(--text-3)" />
      </div>

      {checkMsg && (
        <div className="alert alert-warn small" style={{ marginBottom: '1rem' }}>
          {checkMsg}
          <button className="btn btn-sm" style={{ marginTop: '0.5rem' }} onClick={() => setCheckMsg(null)}>
            Am inteles
          </button>
        </div>
      )}

      <Card title="Institutii urmarite">
        <div className="list">
          {sources.map((s) => (
            <div key={s.id} className="list-item">
              <div className="spread">
                <strong className="small">{s.name}</strong>
                <span className={`badge ${s.lastChecked ? 'badge-ok' : 'badge-warn'}`}>
                  {s.lastChecked ? `verificat ${s.lastChecked.slice(0, 10)}` : 'neverificat'}
                </span>
              </div>
              <span className="tiny muted">{s.notes}</span>
              <div className="row">
                <a href={s.url} target="_blank" rel="noreferrer" className="btn btn-sm">
                  Deschide sursa
                </a>
                <button className="btn btn-sm" onClick={() => markChecked(s)}>
                  Marcheaza verificat
                </button>
                <button className="btn btn-sm" onClick={() => setLogFor(s)}>
                  Inregistreaza constatare
                </button>
                <button className="btn btn-sm" onClick={() => runCheck(s)}>
                  Verifica automat
                </button>
                <span className="tiny muted">Cadenta: {s.cadence}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {logFor && (
        <Card
          title={`Constatare noua — ${logFor.name}`}
          actions={
            <div className="btn-group">
              <button className="btn btn-sm" onClick={() => setLogFor(null)}>
                Anuleaza
              </button>
              <button className="btn btn-primary btn-sm" onClick={saveFinding}>
                Salveaza
              </button>
            </div>
          }
        >
          <div className="form-grid">
            <Field label="Titlu">
              <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </Field>
            <Field label="Tip">
              <select
                value={draft.kind}
                onChange={(e) => setDraft({ ...draft, kind: e.target.value as RadarFinding['kind'] })}
              >
                {(Object.keys(KIND_LABEL) as RadarFinding['kind'][]).map((k) => (
                  <option key={k} value={k}>
                    {KIND_LABEL[k]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="URL">
              <input value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} placeholder={logFor.url} />
            </Field>
          </div>
          <Field label="Descriere">
            <textarea value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} />
          </Field>
        </Card>
      )}

      <Card title={`Jurnal de constatari (${findings.length})`}>
        {findings.length === 0 ? (
          <Empty>
            Nicio constatare inregistrata. Verifica o sursa si adauga ce ai gasit — asa construiesti in timp un istoric
            real al schimbarilor.
          </Empty>
        ) : (
          <div className="list">
            {findings.map((f) => {
              const source = sources.find((s) => s.id === f.sourceId)
              return (
                <div key={f.id} className="list-item">
                  <div className="spread">
                    <strong className="small">{f.title}</strong>
                    <span className={`badge ${KIND_BADGE[f.kind]}`}>{KIND_LABEL[f.kind]}</span>
                  </div>
                  {f.summary && <p className="small muted">{f.summary}</p>}
                  <div className="spread tiny muted">
                    <span>
                      {source?.name ?? 'sursa necunoscuta'} · {f.foundAt.slice(0, 10)}
                    </span>
                    <div className="row">
                      {f.url && (
                        <a href={f.url} target="_blank" rel="noreferrer">
                          link
                        </a>
                      )}
                      <button className="btn btn-sm btn-danger" onClick={() => db.radarFindings.delete(f.id)}>
                        Sterge
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>
    </>
  )
}
