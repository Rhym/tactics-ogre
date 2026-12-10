import { toast } from 'sonner'
import { registerSW } from 'virtual:pwa-register'

const HOUR = 60 * 60 * 1000

/**
 * Registers the service worker once the page has loaded, so its install (which downloads the whole
 * app for offline use) doesn't compete with the first paint. Toasts when a new version is ready,
 * and once when the app can work offline.
 */
export function registerServiceWorker() {
  const updateServiceWorker = registerSW({
    onOfflineReady() {
      toast.success('Ready to work offline.')
    },
    onNeedRefresh() {
      toast('A new version is available.', {
        duration: Infinity,
        action: { label: 'Reload', onClick: () => void updateServiceWorker(true) },
      })
    },
    onRegisteredSW(_url, registration) {
      // Installed PWAs can stay open for days, so check for updates hourly.
      if (registration) setInterval(() => void registration.update(), HOUR)
    },
  })
}
