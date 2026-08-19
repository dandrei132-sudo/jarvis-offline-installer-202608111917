import { differenceInCalendarDays, parseISO } from 'date-fns'
import type { CompanyProfile, FundingCategory, FundingOpportunity, RelevanceScore } from '../../data/types'

export const CATEGORY_LABELS: Record<FundingCategory, string> = {
  NERAMBURSABIL: 'Nerambursabil (Zuschuss)',
  CREDIT: 'Credit (Kredit)',
  GARANTII: 'Garantii (Garantie)',
  CAPITAL_PRIVAT: 'Capital privat (Beteiligung)',
  LEASING: 'Leasing / Mietkauf',
  FISCAL: 'Avantaj fiscal (Steuervorteil)',
}

export const CATEGORY_ORDER: FundingCategory[] = [
  'NERAMBURSABIL',
  'CREDIT',
  'GARANTII',
  'CAPITAL_PRIVAT',
  'LEASING',
  'FISCAL',
]

export const SCORE_LABELS: Record<RelevanceScore, string> = {
  A: 'A — prioritate maxima, aplica acum',
  B: 'B — relevant, de pregatit',
  C: 'C — posibil, conditii de indeplinit',
  D: 'D — putin probabil in faza actuala',
  X: 'X — nepotrivit pentru profilul firmei',
}

/** Days remaining until the deadline. null when there is no deadline. */
export function daysUntilDeadline(f: FundingOpportunity, today = new Date()): number | null {
  if (!f.deadline) return null
  try {
    return differenceInCalendarDays(parseISO(f.deadline), today)
  } catch {
    return null
  }
}

export function isExpiringSoon(f: FundingOpportunity, withinDays = 90, today = new Date()): boolean {
  const days = daysUntilDeadline(f, today)
  return days !== null && days >= 0 && days <= withinDays
}

export function isExpired(f: FundingOpportunity, today = new Date()): boolean {
  const days = daysUntilDeadline(f, today)
  return days !== null && days < 0
}

/**
 * Recomputes a relevance score from the company profile.
 * The seed score is a starting point; this keeps it honest when the profile changes.
 */
export function computeRelevance(f: FundingOpportunity, company: CompanyProfile | undefined): RelevanceScore {
  if (!company) return f.relevanceScore
  let points = 0

  const isNew = company.foundingDate ? differenceInCalendarDays(new Date(), parseISO(company.foundingDate)) < 730 : true
  if (isNew && !f.newCompanyEligible) points -= 3
  if (company.legalForm.toLowerCase().includes('gmbh') && !f.gmbhEligible) points -= 4

  const region = f.region.toLowerCase()
  if (region.includes('ober') || region.includes('austria') || region.includes('oo')) points += 2
  else points -= 2

  if (f.zuschuss) points += 2
  if (f.garantie) points += 1
  if (f.steuervorteil) points += 1
  if (f.beteiligung) points -= 2

  if (isExpired(f)) points -= 4
  if (f.status === 'inchis') points -= 4

  if (f.amountMax >= 20000) points += 1
  if (f.amountMin > company.revenueEstimateEur * 0.5) points -= 2

  if (points >= 5) return 'A'
  if (points >= 3) return 'B'
  if (points >= 1) return 'C'
  if (points >= -2) return 'D'
  return 'X'
}

export interface FundingFilters {
  search: string
  category: FundingCategory | 'ALL'
  score: RelevanceScore | 'ALL'
  onlyBeforeStart: boolean
  onlyExpiringSoon: boolean
}

export const EMPTY_FILTERS: FundingFilters = {
  search: '',
  category: 'ALL',
  score: 'ALL',
  onlyBeforeStart: false,
  onlyExpiringSoon: false,
}

export type SortKey = 'score' | 'amount' | 'deadline' | 'name'

const SCORE_RANK: Record<RelevanceScore, number> = { A: 0, B: 1, C: 2, D: 3, X: 4 }

export function filterAndSort(
  items: FundingOpportunity[],
  filters: FundingFilters,
  sortKey: SortKey,
): FundingOpportunity[] {
  const needle = filters.search.trim().toLowerCase()

  const filtered = items.filter((f) => {
    if (filters.category !== 'ALL' && f.category !== filters.category) return false
    if (filters.score !== 'ALL' && f.relevanceScore !== filters.score) return false
    if (filters.onlyBeforeStart && !f.mustApplyBeforeStart) return false
    if (filters.onlyExpiringSoon && !isExpiringSoon(f)) return false
    if (needle) {
      const haystack = [f.name, f.institution, f.branche, f.region, f.notes, ...f.eligibleInvestments]
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(needle)) return false
    }
    return true
  })

  return filtered.sort((a, b) => {
    switch (sortKey) {
      case 'amount':
        return b.amountMax - a.amountMax
      case 'deadline': {
        const da = daysUntilDeadline(a)
        const dbb = daysUntilDeadline(b)
        if (da === null && dbb === null) return 0
        if (da === null) return 1
        if (dbb === null) return -1
        return da - dbb
      }
      case 'name':
        return a.name.localeCompare(b.name)
      case 'score':
      default:
        return SCORE_RANK[a.relevanceScore] - SCORE_RANK[b.relevanceScore] || b.amountMax - a.amountMax
    }
  })
}

export interface StopAlert {
  fundingId: string
  fundingName: string
  institution: string
  message: string
  affectedInvestments: string[]
}

/**
 * The core safety feature: any programme that requires an application BEFORE the
 * project starts turns into a "do not buy yet" alert against planned investments.
 */
export function buildStopAlerts(
  funding: FundingOpportunity[],
  plannedInvestmentNames: string[],
): StopAlert[] {
  return funding
    .filter((f) => f.mustApplyBeforeStart && f.status !== 'inchis' && !isExpired(f))
    .filter((f) => f.relevanceScore === 'A' || f.relevanceScore === 'B')
    .map((f) => ({
      fundingId: f.id,
      fundingName: f.name,
      institution: f.institution,
      message:
        'Cererea trebuie depusa INAINTE de inceperea proiectului (Projektstart). Daca semnezi comanda, platesti un avans sau primesti factura inainte de aprobare, finantarea se pierde definitiv.',
      affectedInvestments: plannedInvestmentNames,
    }))
}

export interface FundingTotals {
  count: number
  potentialZuschussEur: number
  availableFundingEur: number
  requiredEquityEur: number
  aRated: number
  expiringSoon: number
  unverified: number
}

export function computeTotals(funding: FundingOpportunity[]): FundingTotals {
  const active = funding.filter((f) => f.status !== 'inchis' && !isExpired(f))
  const relevant = active.filter((f) => f.relevanceScore === 'A' || f.relevanceScore === 'B')

  const potentialZuschussEur = relevant.filter((f) => f.zuschuss).reduce((sum, f) => sum + f.amountMax, 0)
  const availableFundingEur = relevant.reduce((sum, f) => sum + f.amountMax, 0)

  // Equity typically required alongside a subsidised investment: the share not funded.
  const requiredEquityEur = relevant
    .filter((f) => f.zuschuss || f.kredit)
    .reduce((sum, f) => sum + f.amountMax * (1 - f.fundedPercent / 100), 0)

  return {
    count: funding.length,
    potentialZuschussEur,
    availableFundingEur,
    requiredEquityEur,
    aRated: funding.filter((f) => f.relevanceScore === 'A').length,
    expiringSoon: funding.filter((f) => isExpiringSoon(f)).length,
    unverified: funding.filter((f) => !f.verified).length,
  }
}

/** Documents required across a set of funding records, de-duplicated. */
export function aggregateDocuments(funding: FundingOpportunity[]): { label: string; sources: string[] }[] {
  const map = new Map<string, string[]>()
  for (const f of funding) {
    for (const doc of f.requiredDocuments) {
      const list = map.get(doc) ?? []
      list.push(f.name)
      map.set(doc, list)
    }
  }
  return [...map.entries()]
    .map(([label, sources]) => ({ label, sources }))
    .sort((a, b) => b.sources.length - a.sources.length)
}
