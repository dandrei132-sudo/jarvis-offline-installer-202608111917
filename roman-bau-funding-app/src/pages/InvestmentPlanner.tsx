import { useMemo, useState } from 'react'
import { Card, DemoNotice, Empty, Field, PageHead, StatRow } from '../components/ui'
import { eurLabel } from '../components/format'
import { useCashFlowInputs, useInvestments } from '../hooks/useAppData'
import { db } from '../data/db'
import { DEFAULT_CONTEXT, compareFinancing, type OptimizerContext } from '../features/investment/investmentOptimizer'
import type { Investment, InvestmentPriority } from '../data/types'

const PRIORITIES: InvestmentPriority[] = ['critic', 'important', 'optional']

export default function InvestmentPlanner() {
  const investments = useInvestments()
  const cashflow = useCashFlowInputs()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [ctxOverride, setCtxOverride] = useState<Partial<OptimizerContext>>({})

  const ctx: OptimizerContext = useMemo(
    () => ({
      ...DEFAULT_CONTEXT,
      availableCashEur: cashflow
        ? cashflow.initialCashEur + cashflow.privateLoanEur + cashflow.creditsEur
        : DEFAULT_CONTEXT.availableCashEur,
      privateLoanAvailableEur: cashflow?.privateLoanEur ?? DEFAULT_CONTEXT.privateLoanAvailableEur,
      ...ctxOverride,
    }),
    [cashflow, ctxOverride],
  )

  const selected = investments.find((i) => i.id === selectedId) ?? investments[0]
  const comparison = useMemo(() => (selected ? compareFinancing(selected, ctx) : null), [selected, ctx])

  const total = investments.reduce((sum, i) => sum + i.amountEur, 0)

  const addInvestment = async () => {
    const inv: Investment = {
      id: `inv-${Date.now()}`,
      name: 'Investitie noua',
      amountEur: 5000,
      category: 'Utilaj',
      priority: 'important',
      neededFrom: null,
      secondHandPossible: true,
      rentalPossible: false,
      notes: '',
    }
    await db.investments.put(inv)
    setSelectedId(inv.id)
  }

  const update = async (inv: Investment, patch: Partial<Investment>) => {
    await db.investments.put({ ...inv, ...patch })
  }

  return (
    <>
      <PageHead title="Planificator investitii">
        Compara variantele de finantare pentru fiecare utilaj, cu amortizare reala si scor de recomandare.
      </PageHead>

      <DemoNotice>
        Dobanzile si conditiile folosite in comparatie sunt ipoteze DEMO (banca {ctx.bankRatePct}%, aws{' '}
        {ctx.awsRatePct}%, privat {ctx.privateRatePct}%). Inlocuieste-le cu oferte reale inainte de a decide.
      </DemoNotice>

      <Card
        title={`Investitii planificate — total ${eurLabel(total)}`}
        actions={
          <button className="btn btn-primary btn-sm" onClick={addInvestment}>
            + Adauga investitie
          </button>
        }
      >
        {investments.length === 0 ? (
          <Empty>Nicio investitie inregistrata.</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Denumire</th>
                  <th className="num">Suma EUR</th>
                  <th>Prioritate</th>
                  <th>Second-hand</th>
                  <th>Inchiriabil</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {investments.map((inv) => (
                  <tr key={inv.id}>
                    <td>
                      <input value={inv.name} onChange={(e) => update(inv, { name: e.target.value })} />
                      <div className="tiny muted">{inv.notes}</div>
                    </td>
                    <td className="num">
                      <input
                        type="number"
                        value={inv.amountEur}
                        onChange={(e) => update(inv, { amountEur: Number(e.target.value) })}
                        style={{ minWidth: '90px' }}
                      />
                    </td>
                    <td>
                      <select
                        value={inv.priority}
                        onChange={(e) => update(inv, { priority: e.target.value as InvestmentPriority })}
                      >
                        {PRIORITIES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="center">
                      <input
                        type="checkbox"
                        checked={inv.secondHandPossible}
                        onChange={(e) => update(inv, { secondHandPossible: e.target.checked })}
                      />
                    </td>
                    <td className="center">
                      <input
                        type="checkbox"
                        checked={inv.rentalPossible}
                        onChange={(e) => update(inv, { rentalPossible: e.target.checked })}
                      />
                    </td>
                    <td>
                      <div className="btn-group">
                        <button className="btn btn-sm" onClick={() => setSelectedId(inv.id)}>
                          Analizeaza
                        </button>
                        <button className="btn btn-sm btn-danger" onClick={() => db.investments.delete(inv.id)}>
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

      <Card title="Ipoteze de finantare">
        <div className="form-grid">
          <Field label="Lichiditate disponibila EUR">
            <input
              type="number"
              value={ctx.availableCashEur}
              onChange={(e) => setCtxOverride((c) => ({ ...c, availableCashEur: Number(e.target.value) }))}
            />
          </Field>
          <Field label="Rezerva de siguranta EUR" hint="Cash pe care NU vrei sa-l atingi">
            <input
              type="number"
              value={ctx.safetyBufferEur}
              onChange={(e) => setCtxOverride((c) => ({ ...c, safetyBufferEur: Number(e.target.value) }))}
            />
          </Field>
          <Field label="Dobanda banca %">
            <input
              type="number"
              step="0.1"
              value={ctx.bankRatePct}
              onChange={(e) => setCtxOverride((c) => ({ ...c, bankRatePct: Number(e.target.value) }))}
            />
          </Field>
          <Field label="Dobanda aws %">
            <input
              type="number"
              step="0.1"
              value={ctx.awsRatePct}
              onChange={(e) => setCtxOverride((c) => ({ ...c, awsRatePct: Number(e.target.value) }))}
            />
          </Field>
          <Field label="Dobanda imprumut privat %">
            <input
              type="number"
              step="0.1"
              value={ctx.privateRatePct}
              onChange={(e) => setCtxOverride((c) => ({ ...c, privateRatePct: Number(e.target.value) }))}
            />
          </Field>
          <Field label="Imprumut privat disponibil EUR">
            <input
              type="number"
              value={ctx.privateLoanAvailableEur}
              onChange={(e) => setCtxOverride((c) => ({ ...c, privateLoanAvailableEur: Number(e.target.value) }))}
            />
          </Field>
        </div>
      </Card>

      {comparison && (
        <>
          <Card title={`Recomandare: ${comparison.investmentName}`}>
            <div className="alert alert-ok" style={{ marginBottom: '1rem' }}>
              <strong>
                {comparison.recommended.label} — scor {comparison.recommended.score}/100
              </strong>
              <div className="row small">
                <span>Avans: {eurLabel(comparison.recommended.upfrontCashEur)}</span>
                <span>Rata: {eurLabel(comparison.recommended.monthlyPaymentEur)}/luna</span>
                <span>Cost total: {eurLabel(comparison.recommended.totalCostEur)}</span>
              </div>
            </div>
            <h3 className="small">Rationament</h3>
            <ul className="bullets">
              {comparison.reasoning.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </Card>

          <Card title="Comparatie completa a variantelor">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Scor</th>
                    <th>Varianta</th>
                    <th className="num">Avans</th>
                    <th className="num">Rata/luna</th>
                    <th className="num">Durata</th>
                    <th className="num">Cost total</th>
                    <th className="num">Dobanda</th>
                    <th>Proprietar</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.options.map((o) => (
                    <tr key={o.method}>
                      <td>
                        <strong>{o.score}</strong>
                      </td>
                      <td>
                        <strong className="small">{o.label}</strong>
                        <div className="tiny muted">{o.labelDe}</div>
                      </td>
                      <td className="num">{eurLabel(o.upfrontCashEur)}</td>
                      <td className="num">{o.monthlyPaymentEur > 0 ? eurLabel(o.monthlyPaymentEur) : '—'}</td>
                      <td className="num">{o.termMonths > 0 ? `${o.termMonths} luni` : '—'}</td>
                      <td className="num">{eurLabel(o.totalCostEur)}</td>
                      <td className="num">{eurLabel(o.totalInterestEur)}</td>
                      <td>
                        {o.ownershipAtEnd ? (
                          <span className="badge badge-ok">Da</span>
                        ) : (
                          <span className="badge badge-warn">Nu</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid-2">
            {comparison.options.slice(0, 4).map((o) => (
              <Card key={o.method} title={o.label}>
                <StatRow label="Scor" value={`${o.score}/100`} strong />
                <StatRow label="Cost total" value={eurLabel(o.totalCostEur)} strong />
                <div className="divider" />
                <h3 className="small">Avantaje</h3>
                <ul className="bullets">
                  {o.pros.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <h3 className="small">Dezavantaje</h3>
                <ul className="bullets">
                  {o.cons.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </>
      )}
    </>
  )
}
