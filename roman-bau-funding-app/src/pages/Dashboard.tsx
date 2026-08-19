import { Link } from 'react-router-dom'
import { Card, DemoBadge, Kpi, PageHead, ScoreBadge } from '../components/ui'
import { eurLabel } from '../components/format'
import {
  useApplications,
  useCashFlowInputs,
  useCompany,
  useFunding,
  useInvestments,
} from '../hooks/useAppData'
import { buildStopAlerts, computeTotals, daysUntilDeadline, isExpiringSoon } from '../features/funding/fundingEngine'
import { simulateCashFlow } from '../features/cashflow/cashFlowEngine'
import type { PipelineStatus } from '../data/types'

const IN_PREP: PipelineStatus[] = ['Identificat', 'De analizat', 'Eligibil', 'Pregatire documente', 'Gata de depunere']
const SUBMITTED: PipelineStatus[] = ['Depus', 'In verificare']

export default function Dashboard() {
  const funding = useFunding()
  const investments = useInvestments()
  const applications = useApplications()
  const cashflow = useCashFlowInputs()
  const company = useCompany()

  const totals = computeTotals(funding)
  const stopAlerts = buildStopAlerts(
    funding,
    investments.map((i) => i.name),
  )

  const sim = cashflow ? simulateCashFlow(cashflow, 'realist', 12) : null
  const totalInvestment = investments.reduce((sum, i) => sum + i.amountEur, 0)
  const availableCash = cashflow
    ? cashflow.initialCashEur + cashflow.privateLoanEur + cashflow.creditsEur
    : (company?.capitalEur ?? 0)

  const inPrep = applications.filter((a) => IN_PREP.includes(a.status)).length
  const submitted = applications.filter((a) => SUBMITTED.includes(a.status)).length
  const approved = applications.filter((a) => a.status === 'Aprobat' || a.status === 'Platit').length
  const rejected = applications.filter((a) => a.status === 'Respins').length

  const expiring = funding
    .filter((f) => isExpiringSoon(f))
    .sort((a, b) => (daysUntilDeadline(a) ?? 0) - (daysUntilDeadline(b) ?? 0))

  const runway = sim
    ? sim.runwayMonths === Infinity
      ? 'Stabil'
      : `${sim.runwayMonths} luni`
    : '—'

  return (
    <>
      <PageHead title="Dashboard">
        Situatia finantarii pentru {company?.name ?? 'ROMAN BAU'} — {company?.bundesland ?? 'Oberosterreich'}. Toate
        datele sunt locale pe acest dispozitiv.
      </PageHead>

      {stopAlerts.length > 0 && (
        <div className="alert alert-stop" style={{ marginBottom: '1.25rem' }}>
          <div className="alert-head">STOP — NU CUMPARA INCA</div>
          <p className="small" style={{ marginBottom: '0.4rem' }}>
            {stopAlerts.length} programe cer depunerea cererii <strong>inainte</strong> de inceperea proiectului
            (Projektstart). Daca semnezi o comanda, platesti un avans sau primesti factura inainte de aprobare,
            finantarea se pierde definitiv.
          </p>
          <div className="list">
            {stopAlerts.map((a) => (
              <Link key={a.fundingId} to={`/finantari/${a.fundingId}`} className="list-item clickable">
                <div className="spread">
                  <strong className="small">{a.fundingName}</strong>
                  <DemoBadge verified={false} />
                </div>
                <span className="tiny muted">{a.institution}</span>
              </Link>
            ))}
          </div>
          {investments.length > 0 && (
            <p className="tiny muted" style={{ marginTop: '0.5rem', marginBottom: 0 }}>
              Investitii afectate: {investments.map((i) => i.name).join(', ')}.
            </p>
          )}
        </div>
      )}

      <div className="grid" style={{ marginBottom: '1rem' }}>
        <Kpi label="Finantari identificate" value={totals.count} hint={`${totals.unverified} neverificate`} />
        <Kpi
          label="Zuschuss potential"
          value={eurLabel(totals.potentialZuschussEur)}
          hint="Suma maxima nerambursabila (A/B)"
          accent="var(--ok)"
        />
        <Kpi
          label="Finantare disponibila"
          value={eurLabel(totals.availableFundingEur)}
          hint="Total plafoane programe A/B"
          accent="var(--info)"
        />
        <Kpi
          label="Capital propriu necesar"
          value={eurLabel(totals.requiredEquityEur)}
          hint="Partea neacoperita de finantare"
          accent="var(--warn)"
        />
        <Kpi label="Lichiditate disponibila" value={eurLabel(availableCash)} hint="Cash + imprumut + credite" />
        <Kpi
          label="Rate lunare estimate"
          value={eurLabel(sim?.monthlyDebtService ?? 0)}
          hint="Leasing + credite (din simulator)"
        />
        <Kpi
          label="Cash runway"
          value={runway}
          hint={sim ? `Sold minim ${eurLabel(sim.minBalanceEur)}` : 'Completeaza cash flow'}
          accent={sim && sim.minBalanceEur < 0 ? 'var(--danger)' : 'var(--ok)'}
        />
        <Kpi label="Oportunitati A" value={totals.aRated} hint="Prioritate maxima" accent="var(--ok)" />
        <Kpi
          label="Expira curand"
          value={totals.expiringSoon}
          hint="Termen sub 90 de zile"
          accent={totals.expiringSoon > 0 ? 'var(--warn)' : undefined}
        />
        <Kpi label="Investitii planificate" value={eurLabel(totalInvestment)} hint={`${investments.length} pozitii`} />
      </div>

      <div className="grid" style={{ marginBottom: '1rem' }}>
        <Kpi label="Cereri in pregatire" value={inPrep} accent="var(--info)" />
        <Kpi label="Cereri depuse" value={submitted} accent="var(--warn)" />
        <Kpi label="Cereri aprobate" value={approved} accent="var(--ok)" />
        <Kpi label="Cereri respinse" value={rejected} accent="var(--danger)" />
      </div>

      <div className="grid-2">
        <Card title="Termene apropiate">
          {expiring.length === 0 ? (
            <p className="small muted">Niciun termen sub 90 de zile in inregistrarile curente.</p>
          ) : (
            <div className="list">
              {expiring.map((f) => (
                <Link key={f.id} to={`/finantari/${f.id}`} className="list-item clickable">
                  <div className="spread">
                    <div className="row">
                      <ScoreBadge score={f.relevanceScore} />
                      <strong className="small">{f.name}</strong>
                    </div>
                    <span className="badge badge-warn">{daysUntilDeadline(f)} zile</span>
                  </div>
                  <div className="spread">
                    <span className="tiny muted">
                      {f.institution} · termen {f.deadline}
                    </span>
                    <DemoBadge verified={f.verified} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card title="Top oportunitati (scor A)">
          <div className="list">
            {funding
              .filter((f) => f.relevanceScore === 'A')
              .map((f) => (
                <Link key={f.id} to={`/finantari/${f.id}`} className="list-item clickable">
                  <div className="spread">
                    <div className="row">
                      <ScoreBadge score={f.relevanceScore} />
                      <strong className="small">{f.name}</strong>
                    </div>
                    <span className="small num">{eurLabel(f.amountMax)}</span>
                  </div>
                  <div className="spread">
                    <span className="tiny muted">{f.institution}</span>
                    <DemoBadge verified={f.verified} />
                  </div>
                </Link>
              ))}
          </div>
        </Card>
      </div>

      {sim && sim.warnings.length > 0 && (
        <Card title="Avertismente de lichiditate" className="stack">
          <div className="list">
            {sim.warnings.map((w) => (
              <div key={w} className="alert alert-warn small">
                {w}
              </div>
            ))}
          </div>
          <Link to="/cashflow" className="btn btn-sm" style={{ marginTop: '0.75rem' }}>
            Deschide simulatorul de cash flow
          </Link>
        </Card>
      )}
    </>
  )
}
