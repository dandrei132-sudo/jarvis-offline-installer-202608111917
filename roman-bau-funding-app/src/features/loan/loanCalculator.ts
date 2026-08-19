import type { AmortizationRow, LoanResult } from '../../data/types'

/**
 * Standard annuity payment (Annuitatendarlehen).
 * P = principal, i = periodic rate, n = number of periods.
 * Handles i = 0 (interest-free family loan) as a straight division.
 */
export function annuityPayment(principal: number, periodicRate: number, periods: number): number {
  if (periods <= 0) return 0
  if (periodicRate === 0) return principal / periods
  const factor = Math.pow(1 + periodicRate, periods)
  return (principal * periodicRate * factor) / (factor - 1)
}

/** Full monthly amortization schedule with the final row forced to close the balance at exactly 0. */
export function amortize(principal: number, annualRatePct: number, years: number): LoanResult {
  const periods = Math.round(years * 12)
  const monthlyRate = annualRatePct / 100 / 12
  const payment = annuityPayment(principal, monthlyRate, periods)

  const schedule: AmortizationRow[] = []
  let balance = principal
  let totalInterest = 0
  let totalPaid = 0

  for (let period = 1; period <= periods; period++) {
    const interest = balance * monthlyRate
    let principalPart = payment - interest
    let actualPayment = payment

    // Final period: clear any rounding residue so the balance lands exactly on zero.
    if (period === periods) {
      principalPart = balance
      actualPayment = balance + interest
    }

    balance = Math.max(0, balance - principalPart)
    totalInterest += interest
    totalPaid += actualPayment

    schedule.push({
      period,
      label: `Luna ${period}`,
      payment: actualPayment,
      interest,
      principal: principalPart,
      balance,
    })
  }

  const yearly: LoanResult['yearly'] = []
  for (let year = 1; year <= Math.ceil(periods / 12); year++) {
    const rows = schedule.filter((r) => r.period > (year - 1) * 12 && r.period <= year * 12)
    if (rows.length === 0) continue
    yearly.push({
      year,
      interest: rows.reduce((sum, r) => sum + r.interest, 0),
      principal: rows.reduce((sum, r) => sum + r.principal, 0),
      balance: rows[rows.length - 1].balance,
    })
  }

  return {
    principal,
    annualRatePct,
    years,
    monthlyPayment: payment,
    totalPaid,
    totalInterest,
    schedule,
    yearly,
  }
}

/** Compares a private/family loan against a bank credit on the same principal and term. */
export function compareWithBank(
  principal: number,
  privateRatePct: number,
  bankRatePct: number,
  years: number,
): {
  privateLoan: LoanResult
  bankLoan: LoanResult
  monthlySavings: number
  totalSavings: number
} {
  const privateLoan = amortize(principal, privateRatePct, years)
  const bankLoan = amortize(principal, bankRatePct, years)
  return {
    privateLoan,
    bankLoan,
    monthlySavings: bankLoan.monthlyPayment - privateLoan.monthlyPayment,
    totalSavings: bankLoan.totalPaid - privateLoan.totalPaid,
  }
}

/** Effective annual cost of a financing arrangement, derived from total interest over the term. */
export function effectiveAnnualRate(principal: number, totalInterest: number, years: number): number {
  if (principal <= 0 || years <= 0) return 0
  return (totalInterest / principal / years) * 100
}
