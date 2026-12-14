import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { AppShell } from '@/components/AppShell'
import { Toaster } from '@/components/ui/sonner'
import { CreditsPage } from '@/pages/CreditsPage'
import { RosterPage } from '@/pages/RosterPage'
import { RoutePage } from '@/pages/RoutePage'
import { SideQuestsPage } from '@/pages/SideQuestsPage'

// The drop tables are a few thousand rows that only this page reads, so they load with it.
const LootPage = lazy(() => import('@/pages/LootPage').then((m) => ({ default: m.LootPage })))

const titles: Record<string, string> = {
  '/': 'Route',
  '/roster': 'Roster',
  '/side-quests': 'Side quests',
  '/loot': 'Loot',
  '/credits': 'Credits',
}

export default function App() {
  const { pathname } = useLocation()
  return (
    <>
      <title>{`${titles[pathname] ?? 'Tracker'} · Tactics Ogre: Reborn Recruitment Tracker`}</title>
      <AppShell>
        <Routes>
          <Route path="/" element={<RoutePage />} />
          <Route path="/roster" element={<RosterPage />} />
          <Route path="/side-quests" element={<SideQuestsPage />} />
          <Route
            path="/loot"
            element={
              <Suspense
                fallback={<p className="text-sm text-ink-muted">Loading the loot tables…</p>}
              >
                <LootPage />
              </Suspense>
            }
          />
          <Route path="/credits" element={<CreditsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
      <Toaster position="top-center" />
    </>
  )
}
