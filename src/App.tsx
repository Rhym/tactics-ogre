import { Navigate, Route, Routes, useLocation } from 'react-router'
import { AppShell } from '@/components/AppShell'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { CreditsPage } from '@/pages/CreditsPage'
import { RosterPage } from '@/pages/RosterPage'
import { RoutePage } from '@/pages/RoutePage'
import { SideQuestsPage } from '@/pages/SideQuestsPage'

const titles: Record<string, string> = {
  '/': 'Route',
  '/roster': 'Roster',
  '/side-quests': 'Side quests',
  '/credits': 'Credits',
}

export default function App() {
  const { pathname } = useLocation()
  return (
    <TooltipProvider>
      <title>{`${titles[pathname] ?? 'Tracker'} · Tactics Ogre: Reborn Recruitment Tracker`}</title>
      <AppShell>
        <Routes>
          <Route path="/" element={<RoutePage />} />
          <Route path="/roster" element={<RosterPage />} />
          <Route path="/side-quests" element={<SideQuestsPage />} />
          <Route path="/credits" element={<CreditsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
      <Toaster position="top-center" />
    </TooltipProvider>
  )
}
