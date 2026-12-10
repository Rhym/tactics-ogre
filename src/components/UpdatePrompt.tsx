import { useEffect } from 'react'
import { toast } from 'sonner'
import { useRegisterSW } from 'virtual:pwa-register/react'

const HOUR = 60 * 60 * 1000

/** Shows a toast when a new version is ready, and once when the app can work offline. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    offlineReady: [offlineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // Installed PWAs can stay open for days — check for updates hourly.
      if (registration) setInterval(() => void registration.update(), HOUR)
    },
  })

  useEffect(() => {
    if (offlineReady) toast.success('Ready to work offline.')
  }, [offlineReady])

  useEffect(() => {
    if (!needRefresh) return
    toast('A new version is available.', {
      duration: Infinity,
      action: { label: 'Reload', onClick: () => void updateServiceWorker(true) },
    })
  }, [needRefresh, updateServiceWorker])

  return null
}
