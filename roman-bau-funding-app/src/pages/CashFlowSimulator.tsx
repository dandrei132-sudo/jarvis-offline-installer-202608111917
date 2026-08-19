import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, Field, Kpi, PageHead, StatRow } from '../components/ui'
import { chartTooltipStyle, eurLabel, tooltipCurrency } from '../components/format'
import { useCashFlowInputs } from '../hooks/useAppData'
import { db } from '../data/db'
import { SCENARIOS, simulateAllScenarios, simulateCashFlow } from '../features/cashflow/cashFlowEngine'
import type { CashFlowInputs, ScenarioKey } from '../data/types'

const HORIZONS = [3, 6, 12, 24]

const SCENARIO_COLORS: Record<ScenarioKey, string> = {
  optimist: '#0f7b46',
  realist: '#2563eb',
  conservator: '#b45309',
  stress: '#c8102e',
}

export default function CashFlowSimulator() {
  // Inputs persist to Dexie on every change, so the stored record is the single
  // source of truth — no local draft copy and no syncing effect.
  const draft = useCashFlowInputs()
  const [scenario, setScenario] = useState<ScenarioKey>('realist')
  const [horizon, setHorizon] = useState(12)

  const result = useMemo(() => (draft ? simulateCashFlow(draft, scenario, horizon) : null), [draft, scenario, horizon])
  const all = useMemo(() => (draft ? simulateAllScenarios(draft, horizon) : null), [draft, horizon])

  if (!draft || !result || !all) return <p className="muted">Se incarca datele de cash flow...</p>

  const set = <K extends keyof CashFlowInputs>(key: K, value: CashFlowInputs[K]) => {
    void db.cashflow.put({ ...draft, [key]: value })
  }

  const num = (key: keyof CashFlowInputs, label: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <input type="number" value={draft[key] as number} onChange={(e) => set(key, Number(e.target.value) as never)} />
    </Field>
  )

  const chartData = result.months.map((m) => ({
    name: m.label,
    Sold: Math.round(m.balance),
    Incasari: Math.round(m.revenueCollected),
    Costuri: Math.round(-(m.costs + m.debtService)),
    Net: Math.round(m.netFlow),
  }))

  const compareData = all.realist.months.map((_, idx) => ({
    name: `L${idx + 1}`,
    Optimist: Math.round(all.optimist.months[idx].balance),
    Realist: Math.round(all.realist.months[idx].balance),
    Conservator: Math.round(all.conservator.months[idx].balance),
    'Stress-test': Math.round(all.stress.months[idx].balance),
  }))

  const activeScenario = SCENARIOS.find((s) => s.key === scenario)!

  return (
    <>
      <PageHead title="Simulator Cash Flow">
        Modeleaza lichiditatea reala: veniturile se incaseaza dupa termenul de plata, nu cand facturezi.
      </PageHead>

      <Card title="Scenariu si orizont">
        <div className="stack">
          <div className="btn-group">
            {SCENARIOS.map((s) => (
              <button
                key={s.key}
                className={`chip ${scenario === s.key ? 'active' : ''}`}
                onClick={() => setScenario(s.key)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <p className="small muted">{activeScenario.description}</p>
          <div className="btn-group">
            {HORIZONS.map((h) => (
              <button key={h} className={`chip ${horizon === h ? 'active' : ''}`} onClick={() => setHorizon(h)}>
                {h} luni
              </button>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid" style={{ marginBottom: '1rem' }}>
        <Kpi
          label="Sold final"
          value={eurLabel(result.endBalanceEur)}
          hint={`dupa ${horizon} luni`}
          accent={result.endBalanceEur < 0 ? 'var(--danger)' : 'var(--ok)'}
        />
        <Kpi
          label="Sold minim"
          value={eurLabel(result.minBalanceEur)}
          hint="punctul cel mai critic"
          accent={result.minBalanceEur < 0 ? 'var(--danger)' : 'var(--warn)'}
        />
        <Kpi
          label="Runway"
          value={result.runwayMonths === Infinity ? 'Stabil' : `${result.runwayMonths} luni`}
          hint="pana la sold negativ"
        />
        <Kpi label="Burn rate" value={eurLabel(result.burnRateEur)} hint="pierdere medie/luna negativa" />
        <Kpi label="Prag de rentabilitate" value={eurLabel(result.breakEvenRevenueEur)} hint="venit lunar minim" />
        <Kpi
          label="Capital de lucru necesar"
          value={eurLabel(result.workingCapitalNeedEur)}
          hint="acoperirea golului de incasare"
          accent="var(--info)"
        />
        <Kpi label="Costuri lunare" value={eurLabel(result.monthlyCostTotal)} hint="operationale" />
        <Kpi label="Serviciul datoriei" value={eurLabel(result.monthlyDebtService)} hint="leasing + rate" />
      </div>

      {result.warnings.length > 0 && (
        <Card title="Avertismente">
          <div className="list">
            {result.warnings.map((w) => (
              <div key={w} className="alert alert-warn small">
                {w}
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card title={`Evolutia soldului — scenariu ${activeScenario.label}`}>
        <div style={{ width: '100%', height: 280 }}>
          <ResponsiveContainer>
            <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="soldFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#c8102e" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#c8102e" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" stroke="var(--text-3)" fontSize={12} />
              <YAxis stroke="var(--text-3)" fontSize={12} width={70} />
              <Tooltip
                contentStyle={chartTooltipStyle}
                formatter={tooltipCurrency}
              />
              <ReferenceLine y={0} stroke="var(--danger)" strokeDasharray="4 4" />
              <Area type="monotone" dataKey="Sold" stroke="#c8102e" strokeWidth={2} fill="url(#soldFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card title="Comparatie scenarii (sold lunar)">
        <div style={{ width: '100%', height: 280 }}>
          <ResponsiveContainer>
            <LineChart data={compareData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" stroke="var(--text-3)" fontSize={12} />
              <YAxis stroke="var(--text-3)" fontSize={12} width={70} />
              <Tooltip
                contentStyle={chartTooltipStyle}
                formatter={tooltipCurrency}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <ReferenceLine y={0} stroke="var(--danger)" strokeDasharray="4 4" />
              <Line type="monotone" dataKey="Optimist" stroke={SCENARIO_COLORS.optimist} dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="Realist" stroke={SCENARIO_COLORS.realist} dot={false} strokeWidth={2} />
              <Line
                type="monotone"
                dataKey="Conservator"
                stroke={SCENARIO_COLORS.conservator}
                dot={false}
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="Stress-test"
                stroke={SCENARIO_COLORS.stress}
                dot={false}
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="divider" />
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Scenariu</th>
                <th className="num">Sold final</th>
                <th className="num">Sold minim</th>
                <th className="num">Runway</th>
                <th className="num">Burn rate</th>
              </tr>
            </thead>
            <tbody>
              {SCENARIOS.map((s) => {
                const r = all[s.key]
                return (
                  <tr key={s.key}>
                    <td>
                      <strong className="small">{s.label}</strong>
                      <div className="tiny muted">{s.description}</div>
                    </td>
                    <td className="num">{eurLabel(r.endBalanceEur)}</td>
                    <td className="num" style={{ color: r.minBalanceEur < 0 ? 'var(--danger)' : undefined }}>
                      {eurLabel(r.minBalanceEur)}
                    </td>
                    <td className="num">{r.runwayMonths === Infinity ? 'stabil' : `${r.runwayMonths} luni`}</td>
                    <td className="num">{eurLabel(r.burnRateEur)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Detaliu lunar">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Luna</th>
                <th className="num">Facturat</th>
                <th className="num">Incasat</th>
                <th className="num">Costuri</th>
                <th className="num">Rate</th>
                <th className="num">Flux net</th>
                <th className="num">Sold</th>
              </tr>
            </thead>
            <tbody>
              {result.months.map((m) => (
                <tr key={m.month}>
                  <td>{m.label}</td>
                  <td className="num">{eurLabel(m.revenueBilled)}</td>
                  <td className="num">{eurLabel(m.revenueCollected)}</td>
                  <td className="num">{eurLabel(m.costs)}</td>
                  <td className="num">{eurLabel(m.debtService)}</td>
                  <td className="num" style={{ color: m.netFlow < 0 ? 'var(--danger)' : 'var(--ok)' }}>
                    {eurLabel(m.netFlow)}
                  </td>
                  <td className="num" style={{ color: m.balance < 0 ? 'var(--danger)' : undefined, fontWeight: 600 }}>
                    {eurLabel(m.balance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Capital si venituri">
        <div className="form-grid">
          {num('initialCashEur', 'Cash initial EUR')}
          {num('equityEur', 'Capital propriu EUR')}
          {num('privateLoanEur', 'Imprumut privat EUR')}
          {num('creditsEur', 'Credite bancare EUR')}
          {num('monthlyRevenueEur', 'Venit lunar facturat EUR')}
          {num('clientPaymentTermDays', 'Termen de plata client (zile)', 'Cate zile trec pana incasezi factura')}
        </div>
      </Card>

      <Card title="Costuri lunare">
        <div className="form-grid">
          {num('fuelEur', 'Combustibil EUR')}
          {num('salariesEur', 'Salarii EUR')}
          {num('svsEur', 'SVS (asigurari sociale) EUR')}
          {num('insuranceEur', 'Asigurari EUR')}
          {num('materialsEur', 'Materiale EUR')}
          {num('repairsEur', 'Reparatii EUR')}
          {num('accountingEur', 'Contabilitate EUR')}
          {num('otherCostsEur', 'Alte costuri EUR')}
          {num('leasingMonthlyEur', 'Rata leasing EUR')}
          {num('loanRatesEur', 'Rate credite EUR')}
        </div>
        <div className="divider" />
        <StatRow label="Total costuri lunare" value={eurLabel(result.monthlyCostTotal)} strong />
        <StatRow label="Total serviciul datoriei" value={eurLabel(result.monthlyDebtService)} strong />
        <StatRow
          label="Necesar lunar total"
          value={eurLabel(result.monthlyCostTotal + result.monthlyDebtService)}
          strong
        />
      </Card>
    </>
  )
}
