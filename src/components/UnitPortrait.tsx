import { cva, type VariantProps } from 'class-variance-authority'
import { useState } from 'react'
import { portraitUrl } from '@/lib/art'
import { cn } from '@/lib/utils'
import type { Unit } from '@/data'

/** Sizes are widths; height follows the guide's 82:114 portrait shape. */
const portraitVariants = cva('relative aspect-[82/114] shrink-0 transition-[filter] duration-200', {
  variants: {
    size: { sm: 'w-9', md: 'w-12', lg: 'w-20' },
    /** Not recruited yet (roster): faded and grey. */
    muted: { true: 'opacity-60 grayscale' },
    /** Ticked off on the route: grey, but still at full strength. */
    grayscale: { true: 'grayscale' },
  },
  defaultVariants: { size: 'md', muted: false, grayscale: false },
})

/**
 * Portraits come from the game's avatar sheet (see scripts/portraits.ts), shown whole at
 * their tall 82:114 proportions, with their drop shadow already baked into the file. Falls
 * back to initials in a frame if the file is missing.
 */
export function UnitPortrait({
  unit,
  size,
  muted,
  grayscale,
  className,
}: VariantProps<typeof portraitVariants> & {
  unit: Unit
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const src = portraitUrl(unit.id)

  return (
    <div className={cn(portraitVariants({ size, muted, grayscale }), className)}>
      {failed || !src ? (
        <span
          aria-hidden
          className="grid size-full place-items-center rounded-md border-2 border-slate/80 bg-stone-sunk font-heading text-sm text-ink-muted uppercase"
        >
          {unit.name.slice(0, 2)}
        </span>
      ) : (
        <img
          draggable={false}
          src={src}
          alt=""
          width={164}
          height={228}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="size-full object-contain object-bottom"
        />
      )}
    </div>
  )
}
