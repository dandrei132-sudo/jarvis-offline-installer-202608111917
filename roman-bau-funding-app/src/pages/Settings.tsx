import { useRef, useState } from 'react'
import { Card, PageHead, StatRow } from '../components/ui'
import { useTheme } from '../hooks/useAppData'
import {
  useApplications,
  useDocuments,
  useFunding,
  useInvestments,
  useRadarFindings,
  useTasks,
} from '../hooks/useAppData'
import { downloadBackup, exportBackup, importBackup, resetToSeed } from '../data/db'

export default function Settings() {
  const [theme, toggleTheme] = useTheme()
  const funding = useFunding()
  const applications = useApplications()
  const investments = useInvestments()
  const tasks = useTasks()
  const documents = useDocuments()
  const findings = useRadarFindings()
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const doExport = async () => {
    const payload = await exportBackup()
    downloadBackup(payload)
    setMsg({ kind: 'ok', text: 'Backup exportat. Fisierul JSON contine toate datele, mai putin fisierele incarcate.' })
  }

  const doImport = async (file: File | undefined) => {
    if (!file) return
    const text = await file.text()
    const result = await importBackup(text)
    if (result.ok) {
      setMsg({ kind: 'ok', text: 'Backup importat cu succes. Datele au fost inlocuite.' })
    } else {
      setMsg({ kind: 'err', text: result.error })
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  const doReset = async () => {
    await resetToSeed()
    setConfirmReset(false)
    setMsg({ kind: 'ok', text: 'Toate datele au fost sterse si reincarcate din setul demonstrativ.' })
  }

  const unverified = funding.filter((f) => !f.verified).length

  return (
    <>
      <PageHead title="Setari & Backup">
        Aplicatia salveaza totul local, pe acest dispozitiv. Fara backup, datele se pierd daca stergi datele
        browserului.
      </PageHead>

      <Card title="Aspect">
        <div className="spread">
          <div>
            <strong className="small">Tema</strong>
            <p className="tiny muted" style={{ margin: 0 }}>
              Actual: {theme === 'light' ? 'luminoasa' : 'intunecata'}. Preferinta se pastreaza pe acest dispozitiv.
            </p>
          </div>
          <button className="btn" onClick={toggleTheme}>
            Comuta pe tema {theme === 'light' ? 'intunecata' : 'luminoasa'}
          </button>
        </div>
      </Card>

      <Card title="Limba">
        <p className="small">
          Interfata este in <strong>romana</strong>, cu termenii oficiali germani pastrati intentionat: Zuschuss,
          Kredit, Garantie, Projektstart, Firmenbuchauszug, Gewerbeberechtigung, NeuFoG, Mietkauf, de-minimis. Motivul
          este practic: in formularele si discutiile cu aws, WKO sau banca vei intalni exact acesti termeni, iar o
          traducere ar face documentele mai greu de urmarit.
        </p>
      </Card>

      <Card title="Backup — export">
        <p className="small muted">
          Exporta toate datele intr-un fisier JSON: profilul firmei, finantarile, investitiile, cererile, planul de
          actiune, radarul si setarile de cash flow. Fisierele incarcate (documentele) NU sunt incluse, fiind stocate
          ca blob-uri binare.
        </p>
        <button className="btn btn-primary" onClick={doExport}>
          Exporta backup JSON
        </button>
      </Card>

      <Card title="Backup — import">
        <p className="small muted">
          Importul <strong>inlocuieste</strong> toate datele curente cu cele din fisier. Exporta un backup inainte,
          daca ai modificari nesalvate.
        </p>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          onChange={(e) => doImport(e.target.files?.[0])}
        />
      </Card>

      {msg && (
        <div className={`alert ${msg.kind === 'ok' ? 'alert-ok' : 'alert-warn'} small`} style={{ marginBottom: '1rem' }}>
          {msg.text}
          <button className="btn btn-sm" style={{ marginTop: '0.5rem' }} onClick={() => setMsg(null)}>
            Inchide
          </button>
        </div>
      )}

      <Card title="Continutul bazei de date">
        <div className="stack-sm">
          <StatRow label="Programe de finantare" value={funding.length} />
          <StatRow label="dintre care NEVERIFICATE" value={unverified} strong />
          <StatRow label="Investitii planificate" value={investments.length} />
          <StatRow label="Cereri in pipeline" value={applications.length} />
          <StatRow label="Pasi in planul de actiune" value={tasks.length} />
          <StatRow label="Documente incarcate" value={documents.length} />
          <StatRow label="Constatari radar" value={findings.length} />
        </div>
        {unverified > 0 && (
          <div className="alert alert-warn small" style={{ marginTop: '1rem' }}>
            {unverified} din {funding.length} programe sunt marcate DEMO / NEVERIFICAT. Sunt date ilustrative pentru
            structura aplicatiei, nu informatii oficiale. Verifica fiecare program pe site-ul institutiei inainte de a
            lua orice decizie financiara.
          </div>
        )}
      </Card>

      <Card title="Resetare date">
        <p className="small muted">
          Sterge tot ce ai introdus si reincarca setul demonstrativ initial. Actiunea este ireversibila.
        </p>
        {confirmReset ? (
          <div className="row">
            <button className="btn btn-danger" onClick={doReset}>
              Da, sterge tot si reseteaza
            </button>
            <button className="btn" onClick={() => setConfirmReset(false)}>
              Anuleaza
            </button>
          </div>
        ) : (
          <button className="btn btn-danger" onClick={() => setConfirmReset(true)}>
            Reseteaza datele
          </button>
        )}
      </Card>

      <Card title="Despre aplicatie">
        <p className="small muted">
          ROMAN BAU Funding Command Center — instrument intern pentru planificarea finantarii unei firme de
          Tiefbau/Glasfaserbau din Oberosterreich. Functioneaza integral offline, ca aplicatie instalabila (PWA).
          Datele sunt stocate in IndexedDB pe dispozitivul tau; nu exista server, cont sau transmitere de date.
        </p>
        <p className="tiny muted">
          Aplicatia nu ofera consultanta financiara, fiscala sau juridica. Deciziile de finantare se iau pe baza
          informatiilor oficiale de la institutii si, ideal, cu un consultant fiscal (Steuerberater).
        </p>
      </Card>
    </>
  )
}
