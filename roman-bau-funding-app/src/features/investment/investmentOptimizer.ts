import type { FinancingComparison, FinancingOption, Investment } from '../../data/types'
import { amortize, effectiveAnnualRate } from '../loan/loanCalculator'

export interface OptimizerContext {
  /** Cash the company can actually deploy today without going below its safety buffer. */
  availableCashEur: number
  /** Cash the company wants to keep untouched as a liquidity buffer. */
  safetyBufferEur: number
  /** Rate assumed for a normal bank investment credit. */
  bankRatePct: number
  /** Subsidised rate assumed for aws erp-Kredit (DEMO assumption). */
  awsRatePct: number
  /** Rate agreed with the family/shareholder lender. */
  privateRatePct: number
  /** Whether a private lender still has capacity left. */
  privateLoanAvailableEur: number
}

export const DEFAULT_CONTEXT: OptimizerContext = {
  availableCashEur: 10000,
  safetyBufferEur: 6000,
  bankRatePct: 7.5,
  awsRatePct: 4.0,
  privateRatePct: 5.0,
  privateLoanAvailableEur: 30000,
}

const MONTHS_DEFAULT = 60

/** Build every financing option for one investment, with real amortization math behind each figure. */
export function buildOptions(inv: Investment, ctx: OptimizerContext): FinancingOption[] {
  const amount = inv.amountEur
  const options: FinancingOption[] = []
  const deployableCash = Math.max(0, ctx.availableCashEur - ctx.safetyBufferEur)

  // --- 1. Cash -------------------------------------------------------------
  options.push({
    method: 'cash',
    label: 'Plata cash (din lichiditati)',
    labelDe: 'Barzahlung',
    upfrontCashEur: amount,
    monthlyPaymentEur: 0,
    termMonths: 0,
    totalCostEur: amount,
    totalInterestEur: 0,
    effectiveRatePct: 0,
    ownershipAtEnd: true,
    liquidityImpact: amount,
    score: 0,
    pros: ['Zero dobanda', 'Proprietar imediat', 'Fara birocratie', 'Poate fi eligibil pentru granturi de investitii'],
    cons:
      amount > deployableCash
        ? ['NU ai lichiditatea necesara — ar consuma rezerva de siguranta', 'Risc mare de blocaj de cash']
        : ['Consuma rezerva de lichiditate', 'Banii nu mai sunt disponibili pentru capital de lucru'],
  })

  // --- 2. Bank credit ------------------------------------------------------
  const bank = amortize(amount * 0.8, ctx.bankRatePct, MONTHS_DEFAULT / 12)
  options.push({
    method: 'credit_bancar',
    label: 'Credit bancar de investitii',
    labelDe: 'Investitionskredit',
    upfrontCashEur: amount * 0.2,
    monthlyPaymentEur: bank.monthlyPayment,
    termMonths: MONTHS_DEFAULT,
    totalCostEur: amount * 0.2 + bank.totalPaid,
    totalInterestEur: bank.totalInterest,
    effectiveRatePct: ctx.bankRatePct,
    ownershipAtEnd: true,
    liquidityImpact: amount * 0.2,
    score: 0,
    pros: ['Proprietar de la inceput', 'Pastreaza lichiditatea', 'Investitie eligibila pentru granturi'],
    cons: ['Firma noua fara istoric — banca va cere garantii', 'Dobanda de piata', 'Necesita businessplan'],
  })

  // --- 3. aws erp-Kredit ---------------------------------------------------
  const aws = amortize(amount * 0.75, ctx.awsRatePct, MONTHS_DEFAULT / 12)
  options.push({
    method: 'aws_erp_kredit',
    label: 'aws erp-Kredit (DEMO/NEVERIFICAT)',
    labelDe: 'aws erp-Kredit',
    upfrontCashEur: amount * 0.25,
    monthlyPaymentEur: aws.monthlyPayment,
    termMonths: MONTHS_DEFAULT,
    totalCostEur: amount * 0.25 + aws.totalPaid,
    totalInterestEur: aws.totalInterest,
    effectiveRatePct: ctx.awsRatePct,
    ownershipAtEnd: true,
    liquidityImpact: amount * 0.25,
    score: 0,
    pros: ['Dobanda sub piata', 'Proprietar de la inceput', 'Se combina cu aws Garantie'],
    cons: [
      'STOP: trebuie depus INAINTE de comanda (Projektstart-Risiko)',
      'Se depune prin banca — dureaza saptamani',
      'Conditiile sunt DEMO si trebuie verificate la aws',
    ],
  })

  // --- 4. aws Garantie (enabler on top of a bank credit) -------------------
  options.push({
    method: 'aws_garantie',
    label: 'Credit bancar + aws Garantie (DEMO/NEVERIFICAT)',
    labelDe: 'Bankkredit mit aws Garantie',
    upfrontCashEur: amount * 0.2,
    monthlyPaymentEur: bank.monthlyPayment * 1.02,
    termMonths: MONTHS_DEFAULT,
    totalCostEur: amount * 0.2 + bank.totalPaid * 1.02,
    totalInterestEur: bank.totalInterest + bank.totalPaid * 0.02,
    effectiveRatePct: ctx.bankRatePct + 0.5,
    ownershipAtEnd: true,
    liquidityImpact: amount * 0.2,
    score: 0,
    pros: ['Face creditul POSIBIL cand nu ai garantii reale', 'Acopera pana la ~80% din riscul bancii'],
    cons: ['Comision de garantie peste dobanda', 'Birocratie dubla (banca + aws)', 'Nu iti da bani, doar acces'],
  })

  // --- 5. Leasing ----------------------------------------------------------
  // Operational leasing: ~15% down, residual value at the end, no ownership.
  const leaseDown = amount * 0.15
  const leaseFinanced = amount - leaseDown
  const leaseFactorAnnual = 0.065
  const leaseMonthly = (leaseFinanced * (1 + leaseFactorAnnual * (MONTHS_DEFAULT / 12)) * 0.85) / MONTHS_DEFAULT
  const leaseTotal = leaseDown + leaseMonthly * MONTHS_DEFAULT
  options.push({
    method: 'leasing',
    label: 'Leasing operational',
    labelDe: 'Operating-Leasing',
    upfrontCashEur: leaseDown,
    monthlyPaymentEur: leaseMonthly,
    termMonths: MONTHS_DEFAULT,
    totalCostEur: leaseTotal,
    totalInterestEur: Math.max(0, leaseTotal - amount * 0.85),
    effectiveRatePct: leaseFactorAnnual * 100,
    ownershipAtEnd: false,
    liquidityImpact: leaseDown,
    score: 0,
    pros: ['Avans mic', 'Rata integral deductibila', 'Aprobare rapida', 'Nu incarca bilantul'],
    cons: [
      'NU esti proprietar la final',
      'De regula NU este investitie eligibila pentru granturi',
      'Cost total mai mare decat creditul',
    ],
  })

  // --- 6. Mietkauf ---------------------------------------------------------
  const mkDown = amount * 0.1
  const mk = amortize(amount - mkDown, ctx.bankRatePct - 0.5, MONTHS_DEFAULT / 12)
  options.push({
    method: 'mietkauf',
    label: 'Mietkauf (inchiriere cu transfer de proprietate)',
    labelDe: 'Mietkauf',
    upfrontCashEur: mkDown,
    monthlyPaymentEur: mk.monthlyPayment,
    termMonths: MONTHS_DEFAULT,
    totalCostEur: mkDown + mk.totalPaid,
    totalInterestEur: mk.totalInterest,
    effectiveRatePct: ctx.bankRatePct - 0.5,
    ownershipAtEnd: true,
    liquidityImpact: mkDown,
    score: 0,
    pros: [
      'Avans mic ca la leasing DAR devii proprietar',
      'Utilajul se activeaza in bilant — poate fi investitie eligibila',
      'Se amortizeaza fiscal',
    ],
    cons: ['Cost total peste creditul clasic', 'Oferit doar de anumiti dealeri'],
  })

  // --- 7. Second-hand ------------------------------------------------------
  if (inv.secondHandPossible) {
    const shPrice = amount * 0.6
    options.push({
      method: 'second_hand',
      label: 'Achizitie second-hand (cash)',
      labelDe: 'Gebrauchtkauf',
      upfrontCashEur: shPrice,
      monthlyPaymentEur: 0,
      termMonths: 0,
      totalCostEur: shPrice,
      totalInterestEur: 0,
      effectiveRatePct: 0,
      ownershipAtEnd: true,
      liquidityImpact: shPrice,
      score: 0,
      pros: ['~40% mai ieftin', 'Proprietar imediat', 'Zero dobanda', 'Disponibil rapid'],
      cons: [
        'Risc de defectiuni — buget de reparatii mai mare',
        'Multe granturi NU accepta achizitii second-hand',
        'Fara garantie de producator',
      ],
    })
  }

  // --- 8. Rental -----------------------------------------------------------
  if (inv.rentalPossible) {
    const monthlyRent = amount * 0.045
    options.push({
      method: 'inchiriere',
      label: 'Inchiriere (Miete) pe termen scurt',
      labelDe: 'Anmietung',
      upfrontCashEur: 0,
      monthlyPaymentEur: monthlyRent,
      termMonths: 12,
      totalCostEur: monthlyRent * 12,
      totalInterestEur: 0,
      effectiveRatePct: 0,
      ownershipAtEnd: false,
      liquidityImpact: 0,
      score: 0,
      pros: [
        'Zero avans — zero risc de capital',
        'Platesti doar cand ai lucrare',
        'Intretinerea este a proprietarului',
        'Ideal pana cand ai contracte stabile',
      ],
      cons: ['Cel mai scump pe termen lung', 'Nu construiesti activ', 'Disponibilitate incerta in sezon'],
    })
  }

  // --- 9. Supplier financing ----------------------------------------------
  const supplierTotal = amount * 1.08
  options.push({
    method: 'finantare_furnizor',
    label: 'Finantare furnizor (plata esalonata)',
    labelDe: 'Lieferantenfinanzierung',
    upfrontCashEur: amount * 0.2,
    monthlyPaymentEur: (supplierTotal - amount * 0.2) / 24,
    termMonths: 24,
    totalCostEur: supplierTotal,
    totalInterestEur: supplierTotal - amount,
    effectiveRatePct: effectiveAnnualRate(amount, supplierTotal - amount, 2),
    ownershipAtEnd: true,
    liquidityImpact: amount * 0.2,
    score: 0,
    pros: ['Rapid, fara banca', 'Birocratie minima'],
    cons: [
      'Dobanda ascunsa in pret',
      'ATENTIE: comanda ferma = Projektstart, poti pierde grantul',
      'Termen scurt — rate mari',
    ],
  })

  // --- 10. Private loan ----------------------------------------------------
  if (ctx.privateLoanAvailableEur > 0) {
    const priv = amortize(Math.min(amount, ctx.privateLoanAvailableEur), ctx.privateRatePct, MONTHS_DEFAULT / 12)
    const covered = Math.min(amount, ctx.privateLoanAvailableEur)
    options.push({
      method: 'imprumut_privat',
      label: 'Imprumut privat / Gesellschafterdarlehen',
      labelDe: 'Gesellschafterdarlehen',
      upfrontCashEur: Math.max(0, amount - covered),
      monthlyPaymentEur: priv.monthlyPayment,
      termMonths: MONTHS_DEFAULT,
      totalCostEur: Math.max(0, amount - covered) + priv.totalPaid,
      totalInterestEur: priv.totalInterest,
      effectiveRatePct: ctx.privateRatePct,
      ownershipAtEnd: true,
      liquidityImpact: Math.max(0, amount - covered),
      score: 0,
      pros: [
        'Cel mai rapid capital disponibil',
        'Dobanda negociabila, sub banca',
        'Fara garantii reale',
        'Proprietar imediat — investitie eligibila',
      ],
      cons: [
        'Contract scris obligatoriu (dobanda de piata, fremdublich)',
        'Risc de relatie personala',
        'Capacitate limitata',
      ],
    })
  }

  return options.map((o) => ({ ...o, score: scoreOption(o, inv, ctx) }))
}

/**
 * Score 0-100. Weights, in order of importance for a brand-new construction GmbH:
 * feasibility (can you actually do it), liquidity preservation, total cost, ownership,
 * grant compatibility.
 */
export function scoreOption(option: FinancingOption, inv: Investment, ctx: OptimizerContext): number {
  const deployableCash = Math.max(0, ctx.availableCashEur - ctx.safetyBufferEur)
  let score = 50

  // Feasibility: an option you cannot fund is close to worthless.
  if (option.upfrontCashEur > deployableCash) {
    score -= 40
  } else if (option.upfrontCashEur > deployableCash * 0.6) {
    score -= 12
  } else {
    score += 12
  }

  // Total cost relative to the sticker price.
  const costRatio = option.totalCostEur / Math.max(1, inv.amountEur)
  if (costRatio <= 0.7) score += 18
  else if (costRatio <= 1.0) score += 12
  else if (costRatio <= 1.15) score += 4
  else if (costRatio <= 1.35) score -= 6
  else score -= 14

  // Ownership at the end of the term.
  if (option.ownershipAtEnd) score += 10
  else score -= 6

  // Monthly burden — a young firm with 60-day payment terms is fragile.
  if (option.monthlyPaymentEur > 0) {
    if (option.monthlyPaymentEur < 300) score += 6
    else if (option.monthlyPaymentEur < 600) score += 2
    else score -= 8
  }

  // Speed / bureaucracy and grant compatibility.
  if (option.method === 'aws_erp_kredit' || option.method === 'aws_garantie') score -= 6 // slow, but subsidised
  if (option.method === 'imprumut_privat') score += 8 // fast, no collateral
  if (option.method === 'inchiriere' && inv.priority !== 'critic') score += 6
  if (option.method === 'leasing') score -= 4 // usually not grant-eligible
  if (option.method === 'second_hand' && inv.amountEur < 6000) score += 6

  return Math.max(0, Math.min(100, Math.round(score)))
}

export function compareFinancing(inv: Investment, ctx: OptimizerContext): FinancingComparison {
  const options = buildOptions(inv, ctx).sort((a, b) => b.score - a.score)
  const recommended = options[0]
  const deployableCash = Math.max(0, ctx.availableCashEur - ctx.safetyBufferEur)

  const reasoning: string[] = []
  reasoning.push(
    `Investitie: ${inv.name} — ${fmt(inv.amountEur)} EUR. Lichiditate utilizabila (dupa rezerva de siguranta de ${fmt(ctx.safetyBufferEur)} EUR): ${fmt(deployableCash)} EUR.`,
  )
  reasoning.push(
    `Recomandat: ${recommended.label} (scor ${recommended.score}/100) — avans ${fmt(recommended.upfrontCashEur)} EUR, rata ${fmt(recommended.monthlyPaymentEur)} EUR/luna, cost total ${fmt(recommended.totalCostEur)} EUR.`,
  )

  if (inv.amountEur > deployableCash) {
    reasoning.push(
      `Plata cash este exclusa: ${fmt(inv.amountEur)} EUR depaseste lichiditatea utilizabila de ${fmt(deployableCash)} EUR.`,
    )
  }
  if (inv.rentalPossible && inv.priority !== 'critic') {
    reasoning.push(
      'Utilajul poate fi inchiriat: pana ai contracte stabile, inchirierea elimina complet riscul de capital blocat.',
    )
  }
  if (inv.secondHandPossible) {
    reasoning.push(
      'Varianta second-hand reduce pretul cu ~40%, dar multe granturi nu accepta achizitii folosite — verifica inainte de a decide.',
    )
  }
  reasoning.push(
    'STOP: daca intentionezi sa ceri un grant sau aws erp-Kredit pentru acest obiect, NU comanda si NU semna nimic inainte de aprobare — data comenzii este considerata Projektstart si pierzi finantarea.',
  )
  reasoning.push('Toate conditiile de finantare de mai sus sunt ipoteze DEMO/NEVERIFICATE. Cere oferte reale.')

  return {
    investmentId: inv.id,
    investmentName: inv.name,
    amountEur: inv.amountEur,
    options,
    recommended,
    reasoning,
  }
}

function fmt(n: number): string {
  return new Intl.NumberFormat('de-AT', { maximumFractionDigits: 0 }).format(n)
}
