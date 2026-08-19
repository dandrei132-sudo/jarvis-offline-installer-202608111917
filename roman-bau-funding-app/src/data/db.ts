import Dexie, { type EntityTable } from 'dexie'
import type {
  ActionTask,
  AppSettings,
  Application,
  BackupPayload,
  CashFlowInputs,
  CompanyProfile,
  FundingOpportunity,
  Investment,
  RadarFinding,
  RadarSource,
  StoredDocument,
} from './types'
import { seedFunding } from './seedFunding'
import {
  seedApplications,
  seedCashFlow,
  seedCompany,
  seedInvestments,
  seedRadarSources,
  seedSettings,
  seedTasks,
} from './seedOther'

class RomanBauDb extends Dexie {
  company!: EntityTable<CompanyProfile, 'id'>
  funding!: EntityTable<FundingOpportunity, 'id'>
  investments!: EntityTable<Investment, 'id'>
  applications!: EntityTable<Application, 'id'>
  documents!: EntityTable<StoredDocument, 'id'>
  tasks!: EntityTable<ActionTask, 'id'>
  radarSources!: EntityTable<RadarSource, 'id'>
  radarFindings!: EntityTable<RadarFinding, 'id'>
  cashflow!: EntityTable<CashFlowInputs, 'id'>
  settings!: EntityTable<AppSettings, 'id'>

  constructor() {
    super('roman-bau-funding')
    this.version(1).stores({
      company: 'id',
      funding: 'id, category, relevanceScore, institution, status',
      investments: 'id, priority',
      applications: 'id, status, fundingId',
      documents: 'id, linkedApplicationId, linkedFundingId',
      tasks: 'id, status, order',
      radarSources: 'id',
      radarFindings: 'id, sourceId, foundAt',
      cashflow: 'id',
      settings: 'id',
    })
  }
}

export const db = new RomanBauDb()

/** Populate the database on first run. Idempotent — never overwrites user edits. */
export async function ensureSeeded(): Promise<void> {
  const existing = await db.settings.get('settings')
  if (existing && existing.seededVersion >= 1) return

  await db.transaction(
    'rw',
    [db.company, db.funding, db.investments, db.applications, db.tasks, db.radarSources, db.cashflow, db.settings],
    async () => {
      if ((await db.company.count()) === 0) await db.company.put(seedCompany)
      if ((await db.funding.count()) === 0) await db.funding.bulkPut(seedFunding)
      if ((await db.investments.count()) === 0) await db.investments.bulkPut(seedInvestments)
      if ((await db.applications.count()) === 0) await db.applications.bulkPut(seedApplications)
      if ((await db.tasks.count()) === 0) await db.tasks.bulkPut(seedTasks)
      if ((await db.radarSources.count()) === 0) await db.radarSources.bulkPut(seedRadarSources)
      if ((await db.cashflow.count()) === 0) await db.cashflow.put(seedCashFlow)
      await db.settings.put({ ...seedSettings, ...(existing ?? {}), seededVersion: 1 })
    },
  )
}

export async function exportBackup(): Promise<BackupPayload> {
  const [company, funding, investments, applications, tasks, radarSources, radarFindings, cashflow, settings] =
    await Promise.all([
      db.company.toArray(),
      db.funding.toArray(),
      db.investments.toArray(),
      db.applications.toArray(),
      db.tasks.toArray(),
      db.radarSources.toArray(),
      db.radarFindings.toArray(),
      db.cashflow.toArray(),
      db.settings.toArray(),
    ])

  return {
    app: 'roman-bau-funding-command-center',
    version: 1,
    exportedAt: new Date().toISOString(),
    company,
    funding,
    investments,
    applications,
    tasks,
    radarSources,
    radarFindings,
    cashflow,
    settings,
  }
}

export function downloadBackup(payload: BackupPayload): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `roman-bau-backup-${payload.exportedAt.slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function isBackup(value: unknown): value is BackupPayload {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Partial<BackupPayload>
  return candidate.app === 'roman-bau-funding-command-center' && Array.isArray(candidate.funding)
}

/** Replaces all non-document data with the backup contents. Documents (blobs) are preserved. */
export async function importBackup(raw: string): Promise<{ ok: true } | { ok: false; error: string }> {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'Fisierul nu este JSON valid.' }
  }
  if (!isBackup(parsed)) {
    return { ok: false, error: 'Fisierul nu este un backup ROMAN BAU valid (lipseste marcajul aplicatiei).' }
  }
  const data = parsed

  await db.transaction(
    'rw',
    [db.company, db.funding, db.investments, db.applications, db.tasks, db.radarSources, db.radarFindings, db.cashflow, db.settings],
    async () => {
      await Promise.all([
        db.company.clear(),
        db.funding.clear(),
        db.investments.clear(),
        db.applications.clear(),
        db.tasks.clear(),
        db.radarSources.clear(),
        db.radarFindings.clear(),
        db.cashflow.clear(),
        db.settings.clear(),
      ])
      await Promise.all([
        db.company.bulkPut(data.company ?? []),
        db.funding.bulkPut(data.funding ?? []),
        db.investments.bulkPut(data.investments ?? []),
        db.applications.bulkPut(data.applications ?? []),
        db.tasks.bulkPut(data.tasks ?? []),
        db.radarSources.bulkPut(data.radarSources ?? []),
        db.radarFindings.bulkPut(data.radarFindings ?? []),
        db.cashflow.bulkPut(data.cashflow ?? []),
        db.settings.bulkPut(data.settings ?? []),
      ])
    },
  )
  return { ok: true }
}

/** Wipes everything and re-seeds from the demo dataset. */
export async function resetToSeed(): Promise<void> {
  await Promise.all([
    db.company.clear(),
    db.funding.clear(),
    db.investments.clear(),
    db.applications.clear(),
    db.documents.clear(),
    db.tasks.clear(),
    db.radarSources.clear(),
    db.radarFindings.clear(),
    db.cashflow.clear(),
    db.settings.clear(),
  ])
  await ensureSeeded()
}
