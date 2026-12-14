import { Component, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { STORAGE_KEY } from '@/store/progress'

/**
 * The ticks as they sit in storage, read without going through the store: the store, or what it
 * read, may be the thing that broke.
 */
function storedChecked(): Record<string, true> {
  try {
    const checked: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')?.state?.checked
    if (typeof checked !== 'object' || checked === null || Array.isArray(checked)) return {}
    return Object.fromEntries(
      Object.entries(checked)
        .filter(([, value]) => value === true)
        .map(([id]) => [id, true as const]),
    )
  } catch {
    return {}
  }
}

interface State {
  failed: boolean
  backup: 'idle' | 'saved' | 'failed'
}

/**
 * What the app shows in place of a blank page when rendering throws: a part of the app that
 * didn't download, or saved data it can't read. An installed app has no reload button of its
 * own, so this gives one, and a way to get the progress out first. (A class, as React has no
 * hook for catching a render error.)
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false, backup: 'idle' }

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true }
  }

  saveBackup = async () => {
    try {
      const { createBackup, downloadBackup } = await import('@/lib/exportImport')
      downloadBackup(createBackup(storedChecked()))
      this.setState({ backup: 'saved' })
    } catch {
      this.setState({ backup: 'failed' })
    }
  }

  render() {
    if (!this.state.failed) return this.props.children
    const ticked = Object.keys(storedChecked()).length
    const { backup } = this.state
    return (
      <main className="mx-auto max-w-md px-3 pt-[max(2.5rem,calc(env(safe-area-inset-top)+1rem))] pb-10">
        <div role="alert" className="stone-card space-y-3 p-4 sm:p-5">
          <h1 className="text-emboss font-heading text-base text-ink uppercase">
            Something went wrong
          </h1>
          <p className="text-pretty">This page ran into an error. Reloading usually fixes it.</p>
          {ticked > 0 && (
            <p className="text-sm text-pretty text-ink-muted">
              Your progress is still saved on this device: {ticked}{' '}
              {ticked === 1 ? 'task' : 'tasks'} ticked. To be safe, save a backup before you reload.
            </p>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <Button className="h-10 px-4" onClick={() => window.location.reload()}>
              Reload
            </Button>
            {ticked > 0 && (
              <Button
                variant="outline"
                className="h-10 px-4"
                onClick={() => void this.saveBackup()}
              >
                Save a backup
              </Button>
            )}
          </div>
          {/* Read out when it changes: the download itself says nothing in an installed app. */}
          <p className="text-sm text-ink-muted" aria-live="polite">
            {backup === 'saved' && 'Backup saved.'}
            {backup === 'failed' &&
              'Couldn’t save a backup. Reload, then use Settings and Export backup.'}
          </p>
        </div>
      </main>
    )
  }
}
