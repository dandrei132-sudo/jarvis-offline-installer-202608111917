import { useState } from 'react'
import { Card, Field, PageHead } from '../components/ui'
import { useCompany } from '../hooks/useAppData'
import { db } from '../data/db'
import type { CompanyProfile as Profile } from '../data/types'

export default function CompanyProfilePage() {
  const stored = useCompany()
  // Only the user's unsaved edits live in state; the draft is derived during
  // render by layering them over the stored record. No effect needed, and the
  // form cannot go stale if the underlying record changes.
  const [edits, setEdits] = useState<Partial<Profile>>({})
  const [saved, setSaved] = useState(false)

  if (!stored) return <p className="muted">Se incarca profilul firmei...</p>

  const draft: Profile = { ...stored, ...edits }

  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => {
    setEdits((e) => ({ ...e, [key]: value }))
    setSaved(false)
  }

  const save = async () => {
    await db.company.put(draft)
    setEdits({})
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  return (
    <>
      <PageHead title="Profil firma">
        Datele firmei stau la baza scorurilor de relevanta si a recomandarilor din consilier. Tine-le actualizate.
      </PageHead>

      <Card
        title="Date de baza (Stammdaten)"
        actions={
          <div className="row">
            {saved && <span className="badge badge-ok">Salvat</span>}
            <button className="btn btn-primary btn-sm" onClick={save}>
              Salveaza
            </button>
          </div>
        }
      >
        <div className="form-grid">
          <Field label="Denumire firma (Firmenname)">
            <input value={draft.name} onChange={(e) => set('name', e.target.value)} />
          </Field>
          <Field label="Forma juridica (Rechtsform)" hint="ex. GmbH, Einzelunternehmen">
            <input value={draft.legalForm} onChange={(e) => set('legalForm', e.target.value)} />
          </Field>
          <Field label="Land / regiune (Bundesland)">
            <input value={draft.bundesland} onChange={(e) => set('bundesland', e.target.value)} />
          </Field>
          <Field label="Domeniu autorizat (Gewerbe)">
            <input value={draft.gewerbe} onChange={(e) => set('gewerbe', e.target.value)} />
          </Field>
          <Field label="Data infiintarii (Grundungsdatum)">
            <input type="date" value={draft.foundingDate} onChange={(e) => set('foundingDate', e.target.value)} />
          </Field>
          <Field label="Fondatori (Gesellschafter)">
            <input value={draft.founders} onChange={(e) => set('founders', e.target.value)} />
          </Field>
          <Field label="Capital social EUR (Stammkapital)">
            <input
              type="number"
              value={draft.capitalEur}
              onChange={(e) => set('capitalEur', Number(e.target.value))}
            />
          </Field>
          <Field label="Angajati (Mitarbeiter)">
            <input type="number" value={draft.employees} onChange={(e) => set('employees', Number(e.target.value))} />
          </Field>
          <Field label="Cifra de afaceri estimata EUR/an (Umsatz)">
            <input
              type="number"
              value={draft.revenueEstimateEur}
              onChange={(e) => set('revenueEstimateEur', Number(e.target.value))}
            />
          </Field>
        </div>
      </Card>

      <Card title="Activitate si context">
        <div className="stack">
          <Field label="Clienti (Kunden)">
            <textarea value={draft.clients} onChange={(e) => set('clients', e.target.value)} />
          </Field>
          <Field label="Contracte / mod de lucru (Auftrage)">
            <textarea value={draft.contracts} onChange={(e) => set('contracts', e.target.value)} />
          </Field>
          <Field label="Echipamente existente (Betriebsausstattung)">
            <textarea value={draft.equipment} onChange={(e) => set('equipment', e.target.value)} />
          </Field>
          <Field label="Investitii planificate (geplante Investitionen)">
            <textarea value={draft.plannedInvestments} onChange={(e) => set('plannedInvestments', e.target.value)} />
          </Field>
          <Field label="Note interne">
            <textarea value={draft.notes} onChange={(e) => set('notes', e.target.value)} />
          </Field>
          <button className="btn btn-primary" onClick={save}>
            Salveaza profilul
          </button>
        </div>
      </Card>
    </>
  )
}
