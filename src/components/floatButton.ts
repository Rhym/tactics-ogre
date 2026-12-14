import { cva } from 'class-variance-authority'

/**
 * The round slate button that floats bottom right: back to top on a page, close on a side
 * sheet. Both keep 0.75rem from what is under them on a phone: the page's button from the nav
 * bar, the sheet's (a sheet covers the nav) from the bottom of the screen, clear of the home
 * indicator. On desktop both sit 1.5rem from the corner. On a page it is fixed; on a sheet it is
 * placed in the sheet.
 */
export const floatButtonVariants = cva(
  'right-3 grid size-11 place-items-center rounded-full border border-slate-ink/15 bg-slate bg-(image:--stone-tex-dark) text-slate-ink shadow-[0_2px_8px_oklch(0_0_0/0.35)] transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.25,1,0.5,1)] outline-none hover:brightness-110 focus-visible:ring-3 focus-visible:ring-ring/50 active:brightness-95 md:right-6 md:bottom-6',
  {
    variants: {
      anchor: {
        page: 'fixed bottom-[calc(4rem+0.75rem)] z-20',
        sheet: 'absolute bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-10',
      },
      shown: {
        true: 'translate-y-0 opacity-100',
        false: 'pointer-events-none translate-y-2 opacity-0',
      },
    },
    defaultVariants: { anchor: 'page', shown: true },
  },
)
