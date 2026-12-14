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
      {/*
        The installed iPhone app runs under the status bar (viewport-fit=cover), and sonner keeps
        no clear of it by itself, so the top offset is the safe area plus a little, and never
        less than sonner's own (24px, or 16px on a phone).
      */}
      <Toaster
        position="top-center"
        offset={{ top: 'max(1.5rem, calc(env(safe-area-inset-top) + 0.5rem))' }}
        mobileOffset={{ top: 'max(1rem, calc(env(safe-area-inset-top) + 0.5rem))' }}
      />
    </>
  )
}
