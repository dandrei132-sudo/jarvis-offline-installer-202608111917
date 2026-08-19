import { Suspense, lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import CompanyProfilePage from './pages/CompanyProfile'
import FundingDatabase from './pages/FundingDatabase'
import FundingDetail from './pages/FundingDetail'
import FundingMap from './pages/FundingMap'
import InvestmentPlanner from './pages/InvestmentPlanner'
const CashFlowSimulator = lazy(() => import('./pages/CashFlowSimulator'))
const LoanCalculator = lazy(() => import('./pages/LoanCalculator'))
import Pipeline from './pages/Pipeline'
import Documents from './pages/Documents'
import ActionPlan from './pages/ActionPlan'
import Radar from './pages/Radar'
import Advisor from './pages/Advisor'
import Settings from './pages/Settings'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <Suspense fallback={<p className="muted" style={{ padding: '1.5rem' }}>Se incarca...</p>}>
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="firma" element={<CompanyProfilePage />} />
        <Route path="finantari" element={<FundingDatabase />} />
        <Route path="finantari/:id" element={<FundingDetail />} />
        <Route path="harta" element={<FundingMap />} />
        <Route path="investitii" element={<InvestmentPlanner />} />
        <Route path="cashflow" element={<CashFlowSimulator />} />
        <Route path="imprumut" element={<LoanCalculator />} />
        <Route path="pipeline" element={<Pipeline />} />
        <Route path="documente" element={<Documents />} />
        <Route path="plan" element={<ActionPlan />} />
        <Route path="radar" element={<Radar />} />
        <Route path="consilier" element={<Advisor />} />
        <Route path="setari" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </Suspense>
  )
}
