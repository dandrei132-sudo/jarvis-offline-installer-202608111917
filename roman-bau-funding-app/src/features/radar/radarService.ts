import type { RadarSource } from '../../data/types'

export interface UpdateCheckResult {
  sourceId: string
  checkedAt: string
  /** true only when a real fetcher actually retrieved and compared content. */
  automated: boolean
  status: 'not_implemented' | 'ok' | 'error'
  message: string
  findings: { title: string; summary: string; url: string }[]
}

/**
 * Pluggable interface for automatic monitoring of funding sources.
 *
 * The base app deliberately ships WITHOUT a live fetcher: this environment has no
 * internet access, and inventing results would violate the core rule that nothing
 * is presented as verified unless a human checked it.
 *
 * To wire real polling in later, implement this signature (server-side proxy or a
 * CORS-friendly API) and pass it to `setUpdateChecker`. Everything in the Radar UI
 * — sources, findings log, last-checked timestamps — already works against it.
 */
export type UpdateChecker = (source: RadarSource) => Promise<UpdateCheckResult>

const notImplementedChecker: UpdateChecker = async (source) => ({
  sourceId: source.id,
  checkedAt: new Date().toISOString(),
  automated: false,
  status: 'not_implemented',
  message:
    'Verificarea automata nu este activata. Aplicatia NU acceseaza internetul si NU inventeaza rezultate. Deschide sursa manual, verifica ce s-a schimbat si inregistreaza constatarea in jurnal.',
  findings: [],
})

let activeChecker: UpdateChecker = notImplementedChecker

/** Replace the stub with a real fetcher when a backend/proxy becomes available. */
export function setUpdateChecker(checker: UpdateChecker): void {
  activeChecker = checker
}

export function isAutomationEnabled(): boolean {
  return activeChecker !== notImplementedChecker
}

export async function checkForUpdates(source: RadarSource): Promise<UpdateCheckResult> {
  return activeChecker(source)
}
