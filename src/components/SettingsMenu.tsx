import { DownloadIcon, RotateCcwIcon, SettingsIcon, UploadIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useProgress } from '@/store/progress'

export function SettingsMenu() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  async function exportProgress() {
    const { createBackup, downloadBackup } = await import('@/lib/exportImport')
    const backup = createBackup(useProgress.getState().checked)
    downloadBackup(backup)
    toast.success(`Exported ${backup.checked.length} checked tasks.`)
  }

  async function importProgress(file: File) {
    try {
      const { parseBackup } = await import('@/lib/exportImport')
      const { checked, unknown } = parseBackup(await file.text())
      useProgress.getState().replace(checked)
      toast.success(
        `Imported ${checked.length} checked tasks.` +
          (unknown.length ? ` Skipped ${unknown.length} the app no longer knows about.` : ''),
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Couldn’t read that file.')
    }
  }

  function reset() {
    const before = useProgress.getState().checked
    useProgress.getState().reset()
    setConfirmReset(false)
    toast('Progress cleared.', {
      action: { label: 'Undo', onClick: () => useProgress.getState().replace(Object.keys(before)) },
    })
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Settings"
            className="size-10 text-slate-ink hover:bg-slate-ink/10 hover:text-slate-ink"
          >
            <SettingsIcon className="size-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onSelect={() => void exportProgress()}>
            <DownloadIcon /> Export backup
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => fileRef.current?.click()}>
            <UploadIcon /> Import backup…
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmReset(true)}>
            <RotateCcwIcon /> Reset progress…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void importProgress(file)
          e.target.value = ''
        }}
      />

      <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
        <DialogContent className="bg-stone-page">
          <DialogHeader>
            <DialogTitle>Reset all progress?</DialogTitle>
            <DialogDescription className="text-ink-muted">
              This unticks every task on this device. Export a backup first if you might want it
              back.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Keep progress</Button>
            </DialogClose>
            <Button variant="destructive" onClick={reset}>
              Reset progress
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
