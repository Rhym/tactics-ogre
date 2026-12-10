import { registerSW } from 'virtual:pwa-register'

const HOUR = 60 * 60 * 1000

/**
 * Registers the service worker once the page has loaded, so its install (which downloads the whole
 * app for offline use) doesn't compete with the first paint. It says nothing about any of it: a
 * new version waits in the background and takes over the next time the app is opened from closed.
 */
export function registerServiceWorker() {
  registerSW({
    onRegisteredSW(_url, registration) {
      // Installed PWAs can stay open for days, so check for updates hourly.
      if (registration) setInterval(() => void registration.update(), HOUR)
    },
  })
}
