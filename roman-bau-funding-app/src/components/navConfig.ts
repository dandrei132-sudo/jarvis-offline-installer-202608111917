// Navigation entries, kept in a plain module so Layout.tsx only exports its component.
interface NavEntry {
  to: string
  label: string
  short: string
  icon: string
  group: string
  primary?: boolean
}

export const NAV: NavEntry[] = [
  { to: '/', label: 'Dashboard', short: 'Acasa', icon: '◧', group: 'Prezentare', primary: true },
  { to: '/finantari', label: 'Baza de finantari', short: 'Finantari', icon: '☰', group: 'Prezentare', primary: true },
  { to: '/harta', label: 'Harta finantarilor', short: 'Harta', icon: '◈', group: 'Prezentare' },
  { to: '/radar', label: 'Radar finantari', short: 'Radar', icon: '◎', group: 'Prezentare' },

  { to: '/investitii', label: 'Planificator investitii', short: 'Investitii', icon: '▲', group: 'Calculatoare', primary: true },
  { to: '/cashflow', label: 'Simulator Cash Flow', short: 'Cash', icon: '∿', group: 'Calculatoare', primary: true },
  { to: '/imprumut', label: 'Calculator imprumut', short: 'Credit', icon: '%', group: 'Calculatoare' },

  { to: '/pipeline', label: 'Pipeline cereri', short: 'Pipeline', icon: '⬒', group: 'Executie', primary: true },
  { to: '/documente', label: 'Documente', short: 'Docs', icon: '❐', group: 'Executie' },
  { to: '/plan', label: 'Plan de actiune', short: 'Plan', icon: '✓', group: 'Executie' },

  { to: '/consilier', label: 'Consilier AI', short: 'Consilier', icon: '◆', group: 'Asistenta', primary: true },
  { to: '/firma', label: 'Profil firma', short: 'Firma', icon: '⌂', group: 'Asistenta' },
  { to: '/setari', label: 'Setari & Backup', short: 'Setari', icon: '⚙', group: 'Asistenta' },
]

export const GROUPS = ['Prezentare', 'Calculatoare', 'Executie', 'Asistenta']
