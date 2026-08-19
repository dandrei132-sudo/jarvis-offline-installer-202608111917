import { Link, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Card, DemoBadge, PageHead, ScoreBadge, StatRow } from '../components/ui'
import { eurLabel } from '../components/format'
import { db } from '../data/db'
import { CATEGORY_LABELS, SCORE_LABELS, daysUntilDeadline } from '../features/funding/fundingEngine'
import type { PipelineStatus } from '../data/types'

export default function FundingDetail() {
  const { id } = useParams<{ id: string }>()
  const funding = useLiveQuery(() => (id ? db.funding.get(id) : undefined), [id])
  const applications = useLiveQuery(() => (id ? db.applications.where('fundingId').equals(id).toArray() : []), [id], [])

  if (!funding) {
    return (
      <>
        <PageHead title="Program negasit" />
        <Link to="/finantari" className="btn">
          Inapoi la baza de finantari
        </Link>
      </>
    )
  }

  const days = daysUntilDeadline(funding)

  const typeFlags: [boolean, string][] = [
    [funding.zuschuss, 'Zuschuss (nerambursabil)'],
    [funding.kredit, 'Kredit (credit)'],
    [funding.garantie, 'Garantie (garantie)'],
    [funding.leasing, 'Leasing'],
    [funding.steuervorteil, 'Steuervorteil (avantaj fiscal)'],
    [funding.beteiligung, 'Beteiligung (participatie)'],
  ]

  const createApplication = async () => {
    const newApp = {
      id: `app-${Date.now()}`,
      fundingId: funding.id,
      title: funding.name,
      status: 'Identificat' as PipelineStatus,
      amountRequestedEur: funding.amountMax,
      responsible: 'Fondator',
      deadline: funding.deadline,
      notes: 'Creata din baza de finantari.',
      updatedAt: new Date().toISOString(),
      checklist: funding.requiredDocuments.map((label) => ({ label, done: false })),
    }
    await db.applications.put(newApp)
  }

  return (
    <>
      <PageHead title={funding.name}>{funding.institution}</PageHead>

      <div className="row" style={{ marginBottom: '1rem' }}>
        <ScoreBadge score={funding.relevanceScore} />
        <span className="small">{SCORE_LABELS[funding.relevanceScore]}</span>
        <DemoBadge verified={funding.verified} />
      </div>

      {!funding.verified && (
        <div className="alert alert-warn" style={{ marginBottom: '1rem' }}>
          <strong className="small">DATE NEVERIFICATE</strong>
          <p className="small" style={{ margin: 0 }}>
            Aceasta inregistrare este DEMONSTRATIVA. Sumele, procentele, termenele si conditiile nu au fost confirmate
            de o sursa oficiala si pot fi complet diferite in realitate. Verifica pe{' '}
            <a href={funding.officialUrl} target="_blank" rel="noreferrer">
              {funding.officialUrl}
            </a>{' '}
            inainte de a lua orice decizie sau de a face orice cheltuiala.
          </p>
        </div>
      )}

      {funding.mustApplyBeforeStart && (
        <div className="alert alert-stop" style={{ marginBottom: '1rem' }}>
          <div className="alert-head">STOP — DEPUNE INAINTE DE PROJEKTSTART</div>
          <p className="small" style={{ margin: 0 }}>
            Cererea trebuie depusa <strong>inainte</strong> de inceperea proiectului. Prima obligatie ferma — comanda
            semnata, avans platit, contract de leasing semnat sau factura primita — conteaza ca Projektstart si duce la
            pierderea definitiva a finantarii. O simpla oferta (Angebot) este permisa si nu declanseaza Projektstart.
          </p>
        </div>
      )}

      <div className="grid-2">
        <Card title="Conditii financiare">
          <div className="stack-sm">
            <StatRow label="Suma minima" value={eurLabel(funding.amountMin)} strong />
            <StatRow label="Suma maxima" value={eurLabel(funding.amountMax)} strong />
            <StatRow label="Cota de finantare" value={`${funding.fundedPercent}%`} strong />
            <StatRow label="Categorie" value={CATEGORY_LABELS[funding.category]} />
            <StatRow
              label="Termen (Frist)"
              value={
                funding.deadline
                  ? `${funding.deadline}${days !== null ? ` (${days < 0 ? 'expirat' : `${days} zile`})` : ''}`
                  : 'Permanent / fara termen'
              }
            />
            <StatRow label="Stare" value={funding.status} />
            <StatRow label="Regiune" value={funding.region} />
            <StatRow label="Ramura (Branche)" value={funding.branche} />
          </div>
          <div className="divider" />
          <div className="row">
            {typeFlags
              .filter(([on]) => on)
              .map(([, label]) => (
                <span key={label} className="badge badge-info">
                  {label}
                </span>
              ))}
          </div>
        </Card>

        <Card title="Eligibilitate">
          <div className="stack-sm">
            <StatRow label="Firma noua eligibila" value={funding.newCompanyEligible ? 'Da' : 'Nu'} />
            <StatRow label="GmbH eligibila" value={funding.gmbhEligible ? 'Da' : 'Nu'} />
            <StatRow label="De-minimis" value={funding.deMinimis ? 'Da — intra in plafonul comun' : 'Nu'} />
            <StatRow label="Depunere inainte de start" value={funding.mustApplyBeforeStart ? 'DA — obligatoriu' : 'Nu'} />
          </div>
          <div className="divider" />
          <h3 className="small">Investitii eligibile</h3>
          <ul className="bullets">
            {funding.eligibleInvestments.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          {funding.ineligibleCosts.length > 0 && (
            <>
              <h3 className="small">Costuri NEeligibile</h3>
              <ul className="bullets">
                {funding.ineligibleCosts.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      <Card title="Combinare cu alte programe (Kumulierung)">
        <p className="small">{funding.combinable}</p>
        {funding.deMinimis && (
          <div className="alert alert-info small">
            Program de-minimis: ajutoarele de acest tip se aduna intr-un plafon comun pe firma, pe o perioada de
            referinta. Daca folosesti mai multe programe de-minimis, plafonul se poate epuiza — tine evidenta.
            <strong> Pragul concret NU este verificat in aceasta aplicatie.</strong>
          </div>
        )}
      </Card>

      <Card
        title="Documente necesare"
        actions={
          <button className="btn btn-primary btn-sm" onClick={createApplication}>
            Creeaza cerere in pipeline
          </button>
        }
      >
        <div className="list">
          {funding.requiredDocuments.map((doc) => (
            <div key={doc} className="list-item">
              <span className="small">{doc}</span>
            </div>
          ))}
        </div>
        {applications.length > 0 && (
          <>
            <div className="divider" />
            <h3 className="small">Cereri legate de acest program</h3>
            <div className="list">
              {applications.map((a) => (
                <Link key={a.id} to="/pipeline" className="list-item clickable">
                  <div className="spread">
                    <span className="small">{a.title}</span>
                    <span className="badge badge-neutral">{a.status}</span>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </Card>

      <Card title="Sursa si verificare">
        <div className="stack-sm">
          <StatRow
            label="URL oficial"
            value={
              <a href={funding.officialUrl} target="_blank" rel="noreferrer">
                {funding.officialUrl}
              </a>
            }
          />
          <StatRow label="Ultima verificare" value={funding.lastChecked ?? 'neverificat'} />
          <StatRow label="Stare verificare" value={<DemoBadge verified={funding.verified} />} />
        </div>
        <div className="divider" />
        <p className="small muted">{funding.notes}</p>
      </Card>

      <Link to="/finantari" className="btn" style={{ marginTop: '1rem' }}>
        Inapoi la baza de finantari
      </Link>
    </>
  )
}
