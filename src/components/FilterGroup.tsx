import type { ReactNode } from 'react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'

/** A filter chip: outlined on stone, slate once it's on. */
export const filterChipClass =
  'h-9 px-3 text-sm data-[state=on]:border-slate data-[state=on]:bg-slate data-[state=on]:text-slate-ink'

/** A row of chips where exactly one is on. */
export function FilterGroup<T extends string>({
  label,
  value,
  onChange,
  options,
  icon,
  className,
}: {
  label: string
  value: T
  onChange: (v: T) => void
  options: [T, string][]
  /** Something to draw before an option's text. */
  icon?: (v: T) => ReactNode
  className?: string
}) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      aria-label={label}
      variant="outline"
      className={cn('flex-wrap', className)}
    >
      {options.map(([v, text]) => (
        <ToggleGroupItem key={v} value={v} className={filterChipClass}>
          {icon?.(v)}
          {text}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
