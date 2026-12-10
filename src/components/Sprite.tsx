import { dragonNames, type SpriteName } from '@/data'
import { artUrl } from '@/lib/art'
import { cn } from '@/lib/utils'

/** Cell sizes the sprites are cut to (scripts/assets.ts); each one stands on its bottom edge. */
const cells = {
  dragon: { width: 32, height: 32 },
  person: { width: 16, height: 30 },
}

/**
 * A battle sprite, one sprite pixel per CSS pixel and never smoothed. Decorative: the text
 * beside it names who it is. `max-w-none` keeps a tight column from squeezing (and blurring) it.
 */
export function Sprite({ name, className }: { name: SpriteName; className?: string }) {
  const { width, height } = cells[name.startsWith('person-') ? 'person' : 'dragon']
  return (
    <img
      draggable={false}
      src={artUrl(name)}
      alt=""
      aria-hidden
      width={width}
      height={height}
      className={cn('inline-block max-w-none shrink-0 [image-rendering:pixelated]', className)}
    />
  )
}

/** A few sprites standing side by side on one baseline. */
export function Sprites({ names, className }: { names: SpriteName[]; className?: string }) {
  return (
    <span className={cn('flex shrink-0 items-end gap-0.5', className)}>
      {names.map((name) => (
        <Sprite key={name} name={name} />
      ))}
    </span>
  )
}

/**
 * The guide's Chapter 3 line-up: one dragon of each kind Deneb asks for. On phones it's nine
 * equal columns across the card, so it can't wrap or overflow; wider screens pack it together.
 */
export function DragonLineup({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'grid w-full shrink-0 grid-cols-9 justify-items-center sm:flex sm:w-auto sm:gap-1',
        className,
      )}
    >
      {dragonNames.map((name) => (
        <Sprite key={name} name={`dragon-${name}`} />
      ))}
    </span>
  )
}
