import type { CashFlowInputs, CashFlowResult, MonthlyCashPoint, ScenarioKey } from '../../data/types'

export interface ScenarioDefinition {
  key: ScenarioKey
  label: string
  description: string
  revenueFactor: number
  costFactor: number
  fuelFactor: number
  extraPaymentDelayDays: number
  oneOffShockEur: number
  shockMonth: number
}

export const SCENARIOS: ScenarioDefinition[] = [
  {
    key: 'optimist',
    label: 'Optimist',
    description: 'Comenzi peste asteptari (+20% venit), clientii platesc la termen.',
    revenueFactor: 1.2,
    costFactor: 1.0,
    fuelFactor: 1.0,
    extraPaymentDelayDays: 0,
    oneOffShockEur: 0,
    shockMonth: 0,
  },
  {
    key: 'realist',
    label: 'Realist',
    description: 'Venitul planificat, termenele de plata declarate de clienti.',
    revenueFactor: 1.0,
    costFactor: 1.0,
    fuelFactor: 1.0,
    extraPaymentDelayDays: 0,
    oneOffShockEur: 0,
    shockMonth: 0,
  },
  {
    key: 'conservator',
    label: 'Conservator',
    description: 'Venit cu 15% sub plan, costuri cu 10% peste plan, plati intarziate cu 15 zile.',
    revenueFactor: 0.85,
    costFactor: 1.1,
    fuelFactor: 1.05,
    extraPaymentDelayDays: 15,
    oneOffShockEur: 0,
    shockMonth: 0,
  },
  {
    key: 'stress',
    label: 'Stress-test',
    description:
      'Scenariul de criza: venit -30%, combustibil +20%, clientii platesc cu 60 de zile intarziere suplimentara, defectiune de utilaj de 5.000 EUR in luna 4.',
    revenueFactor: 0.7,
    costFactor: 1.0,
    fuelFactor: 1.2,
    extraPaymentDelayDays: 60,
    oneOffShockEur: 5000,
    shockMonth: 4,
  },
]

export function getScenario(key: ScenarioKey): ScenarioDefinition {
  return SCENARIOS.find((s) => s.key === key) ?? SCENARIOS[1]
}

/** Sum of all recurring monthly operating costs, excluding debt service. */
export function monthlyOperatingCosts(i: CashFlowInputs, scenario: ScenarioDefinition): number {
  const fuel = i.fuelEur * scenario.fuelFactor
  const rest =
    i.salariesEur + i.svsEur + i.insuranceEur + i.materialsEur + i.repairsEur + i.accountingEur + i.otherCostsEur
  return fuel + rest * scenario.costFactor
}

/** Leasing instalments plus loan/credit instalments. */
export function monthlyDebtService(i: CashFlowInputs): number {
  return i.leasingMonthlyEur + i.loanRatesEur
}

/**
 * Revenue is billed in month M but collected after the payment term.
 * A 60-day term means cash arrives 2 months later; 45 days is modelled as a
 * partial split across two months so the lag is not artificially rounded away.
 */
function collectionSplit(paymentTermDays: number): { lagMonths: number; firstShare: number } {
  const lagExact = paymentTermDays / 30
  const lagMonths = Math.floor(lagExact)
  const fractional = lagExact - lagMonths
  // firstShare lands at lagMonths, the remainder one month later.
  return { lagMonths, firstShare: 1 - fractional }
}

export function simulateCashFlow(inputs: CashFlowInputs, scenarioKey: ScenarioKey, horizonMonths: number): CashFlowResult {
  const scenario = getScenario(scenarioKey)
  const costs = monthlyOperatingCosts(inputs, scenario)
  const debtService = monthlyDebtService(inputs)
  const revenueBilled = inputs.monthlyRevenueEur * scenario.revenueFactor
  const effectiveTerm = inputs.clientPaymentTermDays + scenario.extraPaymentDelayDays
  const { lagMonths, firstShare } = collectionSplit(effectiveTerm)

  // Opening balance: cash on hand plus injected capital.
  let balance = inputs.initialCashEur + inputs.privateLoanEur + inputs.creditsEur
  const months: MonthlyCashPoint[] = []
  let minBalance = balance

  for (let m = 1; m <= horizonMonths; m++) {
    // Collect revenue billed in earlier months, according to the payment lag.
    const sourceA = m - lagMonths
    const sourceB = m - lagMonths - 1
    let collected = 0
    if (sourceA >= 1) collected += revenueBilled * firstShare
    if (sourceB >= 1) collected += revenueBilled * (1 - firstShare)

    const shock = scenario.oneOffShockEur > 0 && m === scenario.shockMonth ? scenario.oneOffShockEur : 0
    const totalCosts = costs + shock
    const netFlow = collected - totalCosts - debtService
    balance += netFlow
    if (balance < minBalance) minBalance = balance

    months.push({
      month: m,
      label: `L${m}`,
      revenueBilled,
      revenueCollected: collected,
      costs: totalCosts,
      debtService,
      netFlow,
      balance,
    })
  }

  // Burn rate = average net outflow across months that are cash-negative.
  const negativeMonths = months.filter((m) => m.netFlow < 0)
  const burnRateEur =
    negativeMonths.length > 0
      ? Math.abs(negativeMonths.reduce((sum, m) => sum + m.netFlow, 0) / negativeMonths.length)
      : 0

  // Runway: months until the balance first goes negative.
  const firstNegative = months.find((m) => m.balance < 0)
  const openingBalance = inputs.initialCashEur + inputs.privateLoanEur + inputs.creditsEur
  const runwayMonths = firstNegative
    ? firstNegative.month - 1
    : burnRateEur > 0
      ? Math.round((openingBalance / burnRateEur) * 10) / 10
      : Infinity

  // Break-even: revenue needed so that collections cover costs plus debt service.
  const breakEvenRevenueEur = costs + debtService

  // Working capital need = cost of running the business through the collection gap.
  const gapMonths = effectiveTerm / 30
  const workingCapitalNeedEur = (costs + debtService) * gapMonths

  const warnings: string[] = []
  if (minBalance < 0) {
    const monthNeg = months.find((m) => m.balance < 0)
    warnings.push(
      `INSOLVENTA TEHNICA in luna ${monthNeg?.month}: soldul devine negativ (${fmt(minBalance)} EUR la minim). Ai nevoie de capital suplimentar sau de reducerea termenului de plata.`,
    )
  } else if (minBalance < 3000) {
    warnings.push(
      `Rezerva minima scade la ${fmt(minBalance)} EUR — sub pragul de siguranta. O singura factura neincasata te blocheaza.`,
    )
  }
  if (effectiveTerm >= 60) {
    warnings.push(
      `Termen de incasare de ${effectiveTerm} zile: ai nevoie de ~${fmt(workingCapitalNeedEur)} EUR capital de lucru doar ca sa acoperi golul pana la prima incasare. Evalueaza factoring.`,
    )
  }
  if (revenueBilled < breakEvenRevenueEur) {
    warnings.push(
      `Venitul lunar (${fmt(revenueBilled)} EUR) este SUB pragul de rentabilitate (${fmt(breakEvenRevenueEur)} EUR). Firma pierde bani in fiecare luna.`,
    )
  }
  if (debtService > revenueBilled * 0.25 && debtService > 0) {
    warnings.push(
      `Serviciul datoriei (${fmt(debtService)} EUR) depaseste 25% din venitul lunar — grad de indatorare ridicat.`,
    )
  }

  return {
    scenario: scenarioKey,
    months,
    monthlyCostTotal: costs,
    monthlyDebtService: debtService,
    burnRateEur,
    runwayMonths,
    breakEvenRevenueEur,
    workingCapitalNeedEur,
    minBalanceEur: minBalance,
    endBalanceEur: months.length > 0 ? months[months.length - 1].balance : balance,
    warnings,
  }
}

/** Runs all four scenarios over the same horizon, for side-by-side comparison. */
export function simulateAllScenarios(inputs: CashFlowInputs, horizonMonths: number): Record<ScenarioKey, CashFlowResult> {
  return {
    optimist: simulateCashFlow(inputs, 'optimist', horizonMonths),
    realist: simulateCashFlow(inputs, 'realist', horizonMonths),
    conservator: simulateCashFlow(inputs, 'conservator', horizonMonths),
    stress: simulateCashFlow(inputs, 'stress', horizonMonths),
  }
}

function fmt(n: number): string {
  return new Intl.NumberFormat('de-AT', { maximumFractionDigits: 0 }).format(n)
}
