import { useState } from 'react'
import { Card, Empty, Field, PageHead } from '../components/ui'
import { eurLabel } from '../components/format'
import { useApplications, useFunding } from '../hooks/useAppData'
import { db } from '../data/db'
import { PIPELINE_STATUSES, type Application, type PipelineStatus } from '../data/types'

const STATUS_COLOR: Partial<Record<PipelineStatus, string>> = {
  Aprobat: 'var(--ok)',
  Platit: 'var(--ok)',
  Respins: 'var(--danger)',
  Depus: 'var(--info)',
  'In verificare': 'var(--warn)',
}

export default function Pipeline() {
  const applications = useApplications()
  const funding = useFunding()
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState<PipelineStatus | null>(null)
  const [editing, setEditing] = useState<Application | null>(null)

  const move = async (app: Application, status: PipelineStatus) => {
    await db.applications.put({ ...app, status, updatedAt: new Date().toISOString() })
  }

  const onDrop = async (status: PipelineStatus) => {
    setDragOver(null)
    if (!dragId) return
    const app = applications.find((a) => a.id === dragId)
    if (app && app.status !== status) await move(app, status)
    setDragId(null)
  }

  const addApplication = async () => {
    const app: Application = {
      id: `app-${Date.now()}`,
      fundingId: null,
      title: 'Cerere noua',
      status: 'Identificat',
      amountRequestedEur: 0,
      responsible: 'Fondator',
      deadline: null,
      notes: '',
      updatedAt: new Date().toISOString(),
      checklist: [],
    }
    await db.applications.put(app)
    setEditing(app)
  }

  const nextStatus = (s: PipelineStatus): PipelineStatus => {
    const idx = PIPELINE_STATUSES.indexOf(s)
    return PIPELINE_STATUSES[Math.min(idx + 1, PIPELINE_STATUSES.length - 1)]
  }

  const prevStatus = (s: PipelineStatus): PipelineStatus => {
    const idx = PIPELINE_STATUSES.indexOf(s)
    return PIPELINE_STATUSES[Math.max(idx - 1, 0)]
  }

  const saveEdit = async () => {
    if (!editing) return
    await db.applications.put({ ...editing, updatedAt: new Date().toISOString() })
    setEditing(null)
  }

  return (
    <>
      <PageHead title="Pipeline cereri">
        Urmareste fiecare cerere de finantare de la identificare pana la plata. Trage cardurile intre coloane sau
        foloseste sagetile pe mobil.
      </PageHead>

      <div className="row" style={{ marginBottom: '1rem' }}>
        <button className="btn btn-primary" onClick={addApplication}>
          + Cerere noua
        </button>
        <span className="small muted">{applications.length} cereri in total</span>
      </div>

      {applications.length === 0 ? (
        <Empty>Nicio cerere inregistrata. Adauga una sau creeaza din pagina unui program de finantare.</Empty>
      ) : (
        <div className="kanban">
          {PIPELINE_STATUSES.map((status) => {
            const items = applications.filter((a) => a.status === status)
            return (
              <div
                key={status}
                className={`kanban-col ${dragOver === status ? 'drag-over' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragOver(status)
                }}
                onDragLeave={() => setDragOver(null)}
                onDrop={() => onDrop(status)}
              >
                <div className="kanban-head">
                  <span style={{ color: STATUS_COLOR[status] }}>{status}</span>
                  <span>{items.length}</span>
                </div>
                {items.map((app) => {
                  const linked = funding.find((f) => f.id === app.fundingId)
                  const doneCount = app.checklist.filter((c) => c.done).length
                  return (
                    <div
                      key={app.id}
                      className="kanban-card"
                      draggable
                      onDragStart={() => setDragId(app.id)}
                      onDragEnd={() => setDragId(null)}
                    >
                      <h4>{app.title}</h4>
                      {linked && <span className="badge badge-demo tiny">DEMO / NEVERIFICAT</span>}
                      {app.amountRequestedEur > 0 && (
                        <span className="tiny muted">Solicitat: {eurLabel(app.amountRequestedEur)}</span>
                      )}
                      {app.deadline && <span className="tiny muted">Termen: {app.deadline}</span>}
                      {app.checklist.length > 0 && (
                        <>
                          <div className="progress">
                            <div style={{ width: `${(doneCount / app.checklist.length) * 100}%` }} />
                          </div>
                          <span className="tiny muted">
                            Documente {doneCount}/{app.checklist.length}
                          </span>
                        </>
                      )}
                      <div className="btn-group">
                        <button
                          className="btn btn-sm"
                          onClick={() => move(app, prevStatus(app.status))}
                          aria-label="Muta inapoi"
                        >
                          ←
                        </button>
                        <button
                          className="btn btn-sm"
                          onClick={() => move(app, nextStatus(app.status))}
                          aria-label="Muta inainte"
                        >
                          →
                        </button>
                        <button className="btn btn-sm" onClick={() => setEditing(app)}>
                          Editeaza
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      )}

      {editing && (
        <Card
          title={`Editeaza: ${editing.title}`}
          actions={
            <div className="btn-group">
              <button className="btn btn-sm" onClick={() => setEditing(null)}>
                Anuleaza
              </button>
              <button className="btn btn-primary btn-sm" onClick={saveEdit}>
                Salveaza
              </button>
            </div>
          }
        >
          <div className="form-grid">
            <Field label="Titlu">
              <input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
            </Field>
            <Field label="Program de finantare">
              <select
                value={editing.fundingId ?? ''}
                onChange={(e) => {
                  const fid = e.target.value || null
                  const f = funding.find((x) => x.id === fid)
                  setEditing({
                    ...editing,
                    fundingId: fid,
                    checklist:
                      f && editing.checklist.length === 0
                        ? f.requiredDocuments.map((label) => ({ label, done: false }))
                        : editing.checklist,
                  })
                }}
              >
                <option value="">— fara legatura —</option>
                {funding.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Stare">
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as PipelineStatus })}
              >
                {PIPELINE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Suma solicitata EUR">
              <input
                type="number"
                value={editing.amountRequestedEur}
                onChange={(e) => setEditing({ ...editing, amountRequestedEur: Number(e.target.value) })}
              />
            </Field>
            <Field label="Responsabil">
              <input
                value={editing.responsible}
                onChange={(e) => setEditing({ ...editing, responsible: e.target.value })}
              />
            </Field>
            <Field label="Termen">
              <input
                type="date"
                value={editing.deadline ?? ''}
                onChange={(e) => setEditing({ ...editing, deadline: e.target.value || null })}
              />
            </Field>
          </div>
          <div className="divider" />
          <Field label="Note">
            <textarea value={editing.notes} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} />
          </Field>
          {editing.checklist.length > 0 && (
            <>
              <div className="divider" />
              <h3 className="small">Checklist documente</h3>
              <div className="list">
                {editing.checklist.map((c, idx) => (
                  <label key={c.label} className="check-row">
                    <input
                      type="checkbox"
                      checked={c.done}
                      onChange={(e) => {
                        const next = [...editing.checklist]
                        next[idx] = { ...c, done: e.target.checked }
                        setEditing({ ...editing, checklist: next })
                      }}
                    />
                    {c.label}
                  </label>
                ))}
              </div>
            </>
          )}
          <div className="divider" />
          <button
            className="btn btn-danger btn-sm"
            onClick={async () => {
              await db.applications.delete(editing.id)
              setEditing(null)
            }}
          >
            Sterge cererea
          </button>
        </Card>
      )}
    </>
  )
}
