import { useRef, useState } from 'react'
import { Card, Empty, Field, PageHead } from '../components/ui'
import { useApplications, useDocuments, useFunding } from '../hooks/useAppData'
import { db } from '../data/db'
import { aggregateDocuments } from '../features/funding/fundingEngine'
import type { StoredDocument } from '../data/types'

const formatSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export default function Documents() {
  const documents = useDocuments()
  const applications = useApplications()
  const funding = useFunding()
  const fileRef = useRef<HTMLInputElement>(null)
  const [linkApp, setLinkApp] = useState('')
  const [busy, setBusy] = useState(false)

  // Checklist built from the funding records that actually have an application in flight.
  const activeFundingIds = new Set(applications.map((a) => a.fundingId).filter(Boolean))
  const activeFunding = funding.filter((f) => activeFundingIds.has(f.id))
  const checklist = aggregateDocuments(activeFunding.length > 0 ? activeFunding : funding.filter((f) => f.relevanceScore === 'A'))

  const onUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setBusy(true)
    try {
      for (const file of Array.from(files)) {
        const doc: StoredDocument = {
          id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          mime: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          blob: file,
          linkedApplicationId: linkApp || null,
          linkedFundingId: null,
          uploadedAt: new Date().toISOString(),
          notes: '',
        }
        await db.documents.put(doc)
      }
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const download = (doc: StoredDocument) => {
    const url = URL.createObjectURL(doc.blob)
    const a = document.createElement('a')
    a.href = url
    a.download = doc.name
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const uploadedNames = documents.map((d) => d.name.toLowerCase())

  return (
    <>
      <PageHead title="Documente">
        Fisierele sunt stocate local in IndexedDB pe acest dispozitiv. Nu se incarca nicaieri pe internet.
      </PageHead>

      <Card title="Incarca documente">
        <div className="stack">
          <Field label="Leaga de o cerere (optional)">
            <select value={linkApp} onChange={(e) => setLinkApp(e.target.value)}>
              <option value="">— fara legatura —</option>
              {applications.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
          </Field>
          <input ref={fileRef} type="file" multiple onChange={(e) => onUpload(e.target.files)} disabled={busy} />
          {busy && <span className="small muted">Se salveaza...</span>}
        </div>
      </Card>

      <Card title={`Fisiere salvate (${documents.length})`}>
        {documents.length === 0 ? (
          <Empty>Niciun document incarcat.</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Denumire</th>
                  <th>Tip</th>
                  <th className="num">Marime</th>
                  <th>Cerere</th>
                  <th>Incarcat</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {documents.map((d) => (
                  <tr key={d.id}>
                    <td>{d.name}</td>
                    <td className="tiny muted">{d.mime}</td>
                    <td className="num">{formatSize(d.sizeBytes)}</td>
                    <td className="tiny">
                      {applications.find((a) => a.id === d.linkedApplicationId)?.title ?? '—'}
                    </td>
                    <td className="tiny muted">{d.uploadedAt.slice(0, 10)}</td>
                    <td>
                      <div className="btn-group">
                        <button className="btn btn-sm" onClick={() => download(d)}>
                          Descarca
                        </button>
                        <button className="btn btn-sm btn-danger" onClick={() => db.documents.delete(d.id)}>
                          Sterge
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Checklist documente necesare">
        <p className="small muted">
          Generat automat din programele pentru care ai cereri deschise. Un document bifat inseamna ca exista un fisier
          incarcat cu un nume similar — verifica manual continutul.
        </p>
        <div className="list">
          {checklist.map((item) => {
            const needle = item.label.toLowerCase().split(/[\s/(]/)[0]
            const have = uploadedNames.some((n) => needle.length > 3 && n.includes(needle))
            return (
              <div key={item.label} className="list-item">
                <div className="spread">
                  <span className="small">
                    {have ? '☑' : '☐'} {item.label}
                  </span>
                  <span className={`badge ${have ? 'badge-ok' : 'badge-neutral'}`}>
                    {have ? 'incarcat' : 'lipseste'}
                  </span>
                </div>
                <span className="tiny muted">Cerut de: {item.sources.join(', ')}</span>
              </div>
            )
          })}
        </div>
      </Card>
    </>
  )
}
