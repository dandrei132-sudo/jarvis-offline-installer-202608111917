import { useState } from 'react'
import { Card, Empty, Field, Kpi, PageHead } from '../components/ui'
import { useTasks } from '../hooks/useAppData'
import { db } from '../data/db'
import type { ActionTask, TaskPriority, TaskStatus } from '../data/types'

const STATUS_LABEL: Record<TaskStatus, string> = {
  de_facut: 'De facut',
  in_lucru: 'In lucru',
  blocat: 'Blocat',
  gata: 'Gata',
}

const STATUS_BADGE: Record<TaskStatus, string> = {
  de_facut: 'badge-neutral',
  in_lucru: 'badge-info',
  blocat: 'badge-danger',
  gata: 'badge-ok',
}

const PRIORITY_BADGE: Record<TaskPriority, string> = {
  inalta: 'badge-danger',
  medie: 'badge-warn',
  joasa: 'badge-neutral',
}

export default function ActionPlan() {
  const tasks = useTasks()
  const [filter, setFilter] = useState<TaskStatus | 'ALL'>('ALL')
  const [editing, setEditing] = useState<ActionTask | null>(null)

  const visible = filter === 'ALL' ? tasks : tasks.filter((t) => t.status === filter)
  const done = tasks.filter((t) => t.status === 'gata').length
  const blocked = tasks.filter((t) => t.status === 'blocat').length

  const update = async (task: ActionTask, patch: Partial<ActionTask>) => {
    await db.tasks.put({ ...task, ...patch })
  }

  const addTask = async () => {
    const task: ActionTask = {
      id: `task-${Date.now()}`,
      order: tasks.length + 1,
      title: 'Pas nou',
      description: '',
      status: 'de_facut',
      priority: 'medie',
      deadline: null,
      responsible: 'Fondator',
      notes: '',
    }
    await db.tasks.put(task)
    setEditing(task)
  }

  return (
    <>
      <PageHead title="Plan de actiune">
        Pasii concreti, in ordine. Ordinea conteaza: NeuFoG si cererile de grant trebuie facute inainte de orice
        achizitie.
      </PageHead>

      <div className="grid" style={{ marginBottom: '1rem' }}>
        <Kpi label="Pasi total" value={tasks.length} />
        <Kpi label="Finalizati" value={`${done}/${tasks.length}`} accent="var(--ok)" />
        <Kpi label="Blocati" value={blocked} accent={blocked > 0 ? 'var(--danger)' : undefined} />
        <Kpi
          label="Progres"
          value={`${tasks.length > 0 ? Math.round((done / tasks.length) * 100) : 0}%`}
          accent="var(--info)"
        />
      </div>

      <Card
        title="Pasi"
        actions={
          <button className="btn btn-primary btn-sm" onClick={addTask}>
            + Pas nou
          </button>
        }
      >
        <div className="btn-group" style={{ marginBottom: '1rem' }}>
          <button className={`chip ${filter === 'ALL' ? 'active' : ''}`} onClick={() => setFilter('ALL')}>
            Toti
          </button>
          {(Object.keys(STATUS_LABEL) as TaskStatus[]).map((s) => (
            <button key={s} className={`chip ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <Empty>Niciun pas in acest filtru.</Empty>
        ) : (
          <div className="list">
            {visible.map((task) => (
              <div key={task.id} className="list-item">
                <div className="spread">
                  <div className="row">
                    <span className="badge badge-neutral">{task.order}</span>
                    <strong className="small">{task.title}</strong>
                  </div>
                  <div className="row">
                    <span className={`badge ${PRIORITY_BADGE[task.priority]}`}>{task.priority}</span>
                    <span className={`badge ${STATUS_BADGE[task.status]}`}>{STATUS_LABEL[task.status]}</span>
                  </div>
                </div>
                {task.description && <p className="small muted">{task.description}</p>}
                <div className="row tiny muted">
                  <span>Responsabil: {task.responsible}</span>
                  {task.deadline && <span>Termen: {task.deadline}</span>}
                </div>
                {task.notes && <p className="tiny muted">Note: {task.notes}</p>}
                <div className="row">
                  <select
                    value={task.status}
                    onChange={(e) => update(task, { status: e.target.value as TaskStatus })}
                    style={{ maxWidth: '150px' }}
                  >
                    {(Object.keys(STATUS_LABEL) as TaskStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </option>
                    ))}
                  </select>
                  <button className="btn btn-sm" onClick={() => setEditing(task)}>
                    Editeaza
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {editing && (
        <Card
          title={`Editeaza pasul ${editing.order}`}
          actions={
            <div className="btn-group">
              <button className="btn btn-sm" onClick={() => setEditing(null)}>
                Anuleaza
              </button>
              <button
                className="btn btn-primary btn-sm"
                onClick={async () => {
                  await db.tasks.put(editing)
                  setEditing(null)
                }}
              >
                Salveaza
              </button>
            </div>
          }
        >
          <div className="form-grid">
            <Field label="Titlu">
              <input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
            </Field>
            <Field label="Ordine">
              <input
                type="number"
                value={editing.order}
                onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })}
              />
            </Field>
            <Field label="Responsabil">
              <input
                value={editing.responsible}
                onChange={(e) => setEditing({ ...editing, responsible: e.target.value })}
              />
            </Field>
            <Field label="Prioritate">
              <select
                value={editing.priority}
                onChange={(e) => setEditing({ ...editing, priority: e.target.value as TaskPriority })}
              >
                {(['inalta', 'medie', 'joasa'] as TaskPriority[]).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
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
          <Field label="Descriere">
            <textarea
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            />
          </Field>
          <Field label="Note">
            <textarea value={editing.notes} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} />
          </Field>
          <div className="divider" />
          <button
            className="btn btn-danger btn-sm"
            onClick={async () => {
              await db.tasks.delete(editing.id)
              setEditing(null)
            }}
          >
            Sterge pasul
          </button>
        </Card>
      )}
    </>
  )
}
