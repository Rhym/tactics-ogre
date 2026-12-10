import type { ReactNode } from 'react'
import type { Route } from '@/data'
import { cn } from '@/lib/utils'
import { alignmentNames, RouteEmblem } from './RouteEmblem'

export function SectionBar({
  children,
  aside,
  as: Tag = 'h3',
  route,
  className,
}: {
  children: ReactNode
  /** Shows the alignment emblem before the title. */
  route?: Route
  aside?: ReactNode
  as?: 'h2' | 'h3'
  className?: string
}) {
  return (
    <div className={cn('section-bar flex items-center justify-between gap-3', className)}>
      <Tag className="flex min-w-0 items-center gap-2">
        {route && route !== 'any' && (
          <RouteEmblem route={route} label={`${alignmentNames[route]} route:`} />
        )}
        <span className="truncate">{children}</span>
      </Tag>
      {aside && (
        <span className="font-sans text-xs font-semibold tracking-normal normal-case tabular-nums opacity-85">
          {aside}
        </span>
      )}
    </div>
  )
}
