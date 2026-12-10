import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { AppShell } from '@/components/AppShell'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { APP_SCROLL_ID } from '@/lib/dom'
import { RosterPage } from '@/pages/RosterPage'
import { RoutePage } from '@/pages/RoutePage'
import { SideQuestsPage } from '@/pages/SideQuestsPage'

const titles: Record<string, string> = {
  '/': 'Route',
  '/roster': 'Roster',
  '/side-quests': 'Side quests',
}

function useDocumentTitle() {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = `${titles[pathname] ?? 'Tracker'} · Tactics Ogre: Reborn Recruitment Tracker`
    // Desktop scrolls the window; phones scroll the shell's <main>.
    window.scrollTo({ top: 0 })
    const scroller = document.getElementById(APP_SCROLL_ID)
    if (scroller) scroller.scrollTop = 0
  }, [pathname])
}

export default function App() {
  useDocumentTitle()
  return (
    <TooltipProvider>
      <AppShell>
        <Routes>
          <Route path="/" element={<RoutePage />} />
          <Route path="/roster" element={<RosterPage />} />
          <Route path="/side-quests" element={<SideQuestsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
      <Toaster position="top-center" />
    </TooltipProvider>
  )
}
