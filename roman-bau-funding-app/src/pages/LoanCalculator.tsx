import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, Field, Kpi, PageHead, StatRow } from '../components/ui'
import { chartTooltipStyle, eurLabel, tooltipCurrency } from '../components/format'
import { compareWithBank } from '../features/loan/loanCalculator'

export default function LoanCalculator() {
  const [principal, setPrincipal] = useState(30000)
  const [rate, setRate] = useState(5)
  const [years, setYears] = useState(5)
  const [bankRate, setBankRate] = useState(7.5)
  const [showAll, setShowAll] = useState(false)

  const cmp = useMemo(
    () => compareWithBank(principal, rate, bankRate, years),
    [principal, rate, bankRate, years],
  )
  const loan = cmp.privateLoan

  const balanceData = loan.schedule.map((r) => ({
    name: r.label,
    Sold: Math.round(r.balance),
    Banca: Math.round(cmp.bankLoan.schedule[r.period - 1]?.balance ?? 0),
  }))

  const yearlyData = loan.yearly.map((y) => ({
    name: `An ${y.year}`,
    Dobanda: Math.round(y.interest),
    Principal: Math.round(y.principal),
  }))

  const visibleRows = showAll ? loan.schedule : loan.schedule.slice(0, 12)

  return (
    <>
      <PageHead title="Calculator imprumut privat">
        Amortizare reala (Annuitatendarlehen) pentru un imprumut de la familie sau asociat, comparat cu un credit
        bancar.
      </PageHead>

      <Card title="Parametri">
        <div className="form-grid">
          <Field label="Suma imprumutata EUR">
            <input type="number" value={principal} onChange={(e) => setPrincipal(Number(e.target.value))} />
          </Field>
          <Field label="Dobanda privata % / an" hint="Trebuie sa fie la nivel de piata (fremdublich)">
            <input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} />
          </Field>
          <Field label="Durata (ani)">
            <input type="number" value={years} onChange={(e) => setYears(Number(e.target.value))} />
          </Field>
          <Field label="Dobanda banca % / an" hint="Pentru comparatie">
            <input type="number" step="0.1" value={bankRate} onChange={(e) => setBankRate(Number(e.target.value))} />
          </Field>
        </div>
      </Card>

      <div className="grid" style={{ marginBottom: '1rem' }}>
        <Kpi label="Rata lunara" value={eurLabel(loan.monthlyPayment, 2)} hint={`${years * 12} rate`} />
        <Kpi label="Dobanda totala" value={eurLabel(loan.totalInterest)} accent="var(--warn)" />
        <Kpi label="Total rambursat" value={eurLabel(loan.totalPaid)} />
        <Kpi
          label="Cost fata de suma"
          value={`${((loan.totalInterest / principal) * 100).toFixed(1)}%`}
          hint="dobanda / principal"
        />
        <Kpi label="Economie vs banca" value={eurLabel(cmp.totalSavings)} accent="var(--ok)" hint="pe toata durata" />
        <Kpi label="Economie lunara" value={eurLabel(cmp.monthlySavings, 2)} accent="var(--ok)" />
      </div>

      <Card title="Comparatie: imprumut privat vs credit bancar">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Indicator</th>
                <th className="num">Imprumut privat ({rate}%)</th>
                <th className="num">Credit bancar ({bankRate}%)</th>
                <th className="num">Diferenta</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Rata lunara</td>
                <td className="num">{eurLabel(loan.monthlyPayment, 2)}</td>
                <td className="num">{eurLabel(cmp.bankLoan.monthlyPayment, 2)}</td>
                <td className="num" style={{ color: 'var(--ok)' }}>
                  {eurLabel(cmp.monthlySavings, 2)}
                </td>
              </tr>
              <tr>
                <td>Dobanda totala</td>
                <td className="num">{eurLabel(loan.totalInterest)}</td>
                <td className="num">{eurLabel(cmp.bankLoan.totalInterest)}</td>
                <td className="num" style={{ color: 'var(--ok)' }}>
                  {eurLabel(cmp.bankLoan.totalInterest - loan.totalInterest)}
                </td>
              </tr>
              <tr>
                <td>Total rambursat</td>
                <td className="num">{eurLabel(loan.totalPaid)}</td>
                <td className="num">{eurLabel(cmp.bankLoan.totalPaid)}</td>
                <td className="num" style={{ color: 'var(--ok)' }}>
                  {eurLabel(cmp.totalSavings)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="alert alert-info small" style={{ marginTop: '1rem' }}>
          Imprumutul privat este mai ieftin si mult mai rapid, dar necesita <strong>contract scris</strong> cu suma,
          dobanda de piata, scadentar si transfer bancar. Fara aceste elemente, fiscul poate recalifica suma ca aport
          de capital sau ca venit. Creditul bancar in schimb construieste istoric bancar, util pentru finantari
          viitoare.
        </div>
      </Card>

      <Card title="Evolutia soldului datorat">
        <div style={{ width: '100%', height: 280 }}>
          <ResponsiveContainer>
            <LineChart data={balanceData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" stroke="var(--text-3)" fontSize={11} interval={Math.max(0, Math.floor(loan.schedule.length / 8))} />
              <YAxis stroke="var(--text-3)" fontSize={12} width={70} />
              <Tooltip
                contentStyle={chartTooltipStyle}
                formatter={tooltipCurrency}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="Sold" name="Imprumut privat" stroke="#c8102e" dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="Banca" name="Credit bancar" stroke="#2563eb" dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card title="Dobanda vs principal, pe an">
        <div style={{ width: '100%', height: 260 }}>
          <ResponsiveContainer>
            <BarChart data={yearlyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" stroke="var(--text-3)" fontSize={12} />
              <YAxis stroke="var(--text-3)" fontSize={12} width={70} />
              <Tooltip
                contentStyle={chartTooltipStyle}
                formatter={tooltipCurrency}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Principal" stackId="a" fill="#2563eb" />
              <Bar dataKey="Dobanda" stackId="a" fill="#c8102e" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="divider" />
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>An</th>
                <th className="num">Dobanda platita</th>
                <th className="num">Principal rambursat</th>
                <th className="num">Sold ramas</th>
              </tr>
            </thead>
            <tbody>
              {loan.yearly.map((y) => (
                <tr key={y.year}>
                  <td>An {y.year}</td>
                  <td className="num">{eurLabel(y.interest, 2)}</td>
                  <td className="num">{eurLabel(y.principal, 2)}</td>
                  <td className="num">{eurLabel(y.balance, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card
        title="Scadentar lunar (Tilgungsplan)"
        actions={
          <button className="btn btn-sm" onClick={() => setShowAll((s) => !s)}>
            {showAll ? 'Arata primele 12' : `Arata toate ${loan.schedule.length} ratele`}
          </button>
        }
      >
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Rata</th>
                <th className="num">Plata</th>
                <th className="num">Dobanda</th>
                <th className="num">Principal</th>
                <th className="num">Sold ramas</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((r) => (
                <tr key={r.period}>
                  <td>{r.period}</td>
                  <td className="num">{eurLabel(r.payment, 2)}</td>
                  <td className="num">{eurLabel(r.interest, 2)}</td>
                  <td className="num">{eurLabel(r.principal, 2)}</td>
                  <td className="num">{eurLabel(r.balance, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="divider" />
        <StatRow label="Verificare: suma principalului rambursat" value={eurLabel(
          loan.schedule.reduce((s, r) => s + r.principal, 0), 2)} strong />
        <StatRow label="Sold final (trebuie sa fie 0)" value={eurLabel(loan.schedule[loan.schedule.length - 1]?.balance ?? 0, 2)} strong />
      </Card>
    </>
  )
}
