import { cva } from 'class-variance-authority'

/**
 * The round slate button that floats bottom right: back to top on a page, close on a side
 * sheet. Both sit in the same place, clear of the phone's nav bar, so a sheet's close button
 * covers the page's back-to-top button exactly. On a page it is fixed; on a sheet it is placed
 * in the sheet, which fills a phone.
 */
export const floatButtonVariants = cva(
  'right-3 bottom-[calc(4rem+0.75rem)] grid size-11 place-items-center rounded-full border border-slate-ink/15 bg-slate bg-(image:--stone-tex-dark) text-slate-ink shadow-[0_2px_8px_oklch(0_0_0/0.35)] transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.25,1,0.5,1)] outline-none hover:brightness-110 focus-visible:ring-3 focus-visible:ring-ring/50 active:brightness-95 md:right-6 md:bottom-6',
  {
    variants: {
      anchor: {
        page: 'fixed z-20',
        sheet: 'absolute z-10',
      },
      shown: {
        true: 'translate-y-0 opacity-100',
        false: 'pointer-events-none translate-y-2 opacity-0',
      },
    },
    defaultVariants: { anchor: 'page', shown: true },
  },
)
