import type { Route } from '@/data'
import { artUrl } from '@/lib/art'
import { cn } from '@/lib/utils'

export type Alignment = Exclude<Route, 'any'>

export const alignmentNames: Record<Alignment, string> = {
  law: 'Law',
  neutral: 'Neutral',
  chaos: 'Chaos',
}

/** The game's round L / N / C alignment emblem. Decorative unless given a label. */
export function RouteEmblem({
  route,
  label,
  className,
}: {
  route: Alignment
  label?: string
  className?: string
}) {
  return (
    <img
      draggable={false}
      src={artUrl(`emblem-${route}`)}
      alt={label ?? ''}
      aria-hidden={label ? undefined : true}
      width={18}
      height={18}
      className={cn(
        'inline-block size-[18px] shrink-0 rounded-full ring-1 ring-slate-ink/45',
        className,
      )}
    />
  )
}
