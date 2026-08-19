// ROMAN BAU Funding Command Center — domain types

export type RelevanceScore = 'A' | 'B' | 'C' | 'D' | 'X'

export type FundingCategory =
  | 'NERAMBURSABIL'
  | 'CREDIT'
  | 'GARANTII'
  | 'CAPITAL_PRIVAT'
  | 'LEASING'
  | 'FISCAL'

export type FundingStatus =
  | 'activ'
  | 'inchis'
  | 'necunoscut'
  | 'permanent'

export interface FundingOpportunity {
  id: string
  name: string
  institution: string
  category: FundingCategory
  zuschuss: boolean
  kredit: boolean
  garantie: boolean
  leasing: boolean
  steuervorteil: boolean
  beteiligung: boolean
  amountMin: number
  amountMax: number
  fundedPercent: number
  deadline: string | null
  status: FundingStatus
  region: string
  branche: string
  newCompanyEligible: boolean
  gmbhEligible: boolean
  eligibleInvestments: string[]
  ineligibleCosts: string[]
  deMinimis: boolean
  combinable: string
  mustApplyBeforeStart: boolean
  requiredDocuments: string[]
  officialUrl: string
  lastChecked: string | null
  notes: string
  relevanceScore: RelevanceScore
  /** ALWAYS false for seed/demo data. Only a human may flip this after checking the source. */
  verified: boolean
}

export interface CompanyProfile {
  id: string
  name: string
  legalForm: string
  bundesland: string
  gewerbe: string
  foundingDate: string
  founders: string
  capitalEur: number
  employees: number
  revenueEstimateEur: number
  clients: string
  contracts: string
  equipment: string
  plannedInvestments: string
  notes: string
}

export type InvestmentPriority = 'critic' | 'important' | 'optional'

export interface Investment {
  id: string
  name: string
  amountEur: number
  category: string
  priority: InvestmentPriority
  neededFrom: string | null
  secondHandPossible: boolean
  rentalPossible: boolean
  notes: string
}

export type FinancingMethod =
  | 'cash'
  | 'credit_bancar'
  | 'aws_erp_kredit'
  | 'aws_garantie'
  | 'leasing'
  | 'mietkauf'
  | 'second_hand'
  | 'inchiriere'
  | 'finantare_furnizor'
  | 'imprumut_privat'

export interface FinancingOption {
  method: FinancingMethod
  label: string
  labelDe: string
  upfrontCashEur: number
  monthlyPaymentEur: number
  termMonths: number
  totalCostEur: number
  totalInterestEur: number
  effectiveRatePct: number
  ownershipAtEnd: boolean
  liquidityImpact: number
  score: number
  pros: string[]
  cons: string[]
}

export interface FinancingComparison {
  investmentId: string
  investmentName: string
  amountEur: number
  options: FinancingOption[]
  recommended: FinancingOption
  reasoning: string[]
}

export type PipelineStatus =
  | 'Identificat'
  | 'De analizat'
  | 'Eligibil'
  | 'Pregatire documente'
  | 'Gata de depunere'
  | 'Depus'
  | 'In verificare'
  | 'Aprobat'
  | 'Respins'
  | 'Platit'

export const PIPELINE_STATUSES: PipelineStatus[] = [
  'Identificat',
  'De analizat',
  'Eligibil',
  'Pregatire documente',
  'Gata de depunere',
  'Depus',
  'In verificare',
  'Aprobat',
  'Respins',
  'Platit',
]

export interface Application {
  id: string
  fundingId: string | null
  title: string
  status: PipelineStatus
  amountRequestedEur: number
  responsible: string
  deadline: string | null
  notes: string
  updatedAt: string
  checklist: ChecklistItem[]
}

export interface ChecklistItem {
  label: string
  done: boolean
}

export interface StoredDocument {
  id: string
  name: string
  mime: string
  sizeBytes: number
  blob: Blob
  linkedApplicationId: string | null
  linkedFundingId: string | null
  uploadedAt: string
  notes: string
}

export type TaskStatus = 'de_facut' | 'in_lucru' | 'blocat' | 'gata'
export type TaskPriority = 'inalta' | 'medie' | 'joasa'

export interface ActionTask {
  id: string
  order: number
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  deadline: string | null
  responsible: string
  notes: string
}

export interface RadarSource {
  id: string
  name: string
  institution: string
  url: string
  cadence: string
  lastChecked: string | null
  notes: string
}

export interface RadarFinding {
  id: string
  sourceId: string
  title: string
  summary: string
  kind: 'program_nou' | 'modificare' | 'deadline' | 'nimic_nou'
  foundAt: string
  url: string
}

export interface CashFlowInputs {
  id: string
  initialCashEur: number
  equityEur: number
  privateLoanEur: number
  creditsEur: number
  leasingMonthlyEur: number
  monthlyRevenueEur: number
  clientPaymentTermDays: number
  fuelEur: number
  salariesEur: number
  svsEur: number
  insuranceEur: number
  materialsEur: number
  loanRatesEur: number
  repairsEur: number
  accountingEur: number
  otherCostsEur: number
}

export type ScenarioKey = 'optimist' | 'realist' | 'conservator' | 'stress'

export interface MonthlyCashPoint {
  month: number
  label: string
  revenueBilled: number
  revenueCollected: number
  costs: number
  debtService: number
  netFlow: number
  balance: number
}

export interface CashFlowResult {
  scenario: ScenarioKey
  months: MonthlyCashPoint[]
  monthlyCostTotal: number
  monthlyDebtService: number
  burnRateEur: number
  runwayMonths: number
  breakEvenRevenueEur: number
  workingCapitalNeedEur: number
  minBalanceEur: number
  endBalanceEur: number
  warnings: string[]
}

export interface AmortizationRow {
  period: number
  label: string
  payment: number
  interest: number
  principal: number
  balance: number
}

export interface LoanResult {
  principal: number
  annualRatePct: number
  years: number
  monthlyPayment: number
  totalPaid: number
  totalInterest: number
  schedule: AmortizationRow[]
  yearly: { year: number; interest: number; principal: number; balance: number }[]
}

export interface AppSettings {
  id: string
  theme: 'light' | 'dark'
  currency: string
  seededVersion: number
}

export interface BackupPayload {
  app: 'roman-bau-funding-command-center'
  version: number
  exportedAt: string
  company: CompanyProfile[]
  funding: FundingOpportunity[]
  investments: Investment[]
  applications: Application[]
  tasks: ActionTask[]
  radarSources: RadarSource[]
  radarFindings: RadarFinding[]
  cashflow: CashFlowInputs[]
  settings: AppSettings[]
}
