import { cva } from 'class-variance-authority'

/**
 * An item category's colour, as a background. The hues are the drop spreadsheet's legend (red
 * relics, yellow uniques, purple cursed weapons, green recipes, blue spells, and its Misc cyan
 * for classmarks), toned for stone in src/index.css. Misc has none, so filler recedes.
 */
export const tintVariants = cva('', {
  variants: {
    category: {
      relic: 'bg-loot-relic',
      unique: 'bg-loot-unique',
      cursed: 'bg-loot-cursed',
      recipe: 'bg-loot-recipe',
      spell: 'bg-loot-spell',
      classmark: 'bg-loot-classmark',
      misc: '',
    },
  },
})

/** The stone a band takes where its item has no colour, a shade darker than the card. */
const bandStone = 'bg-[color-mix(in_oklch,var(--stone-card),var(--stone-line)_42%)]'

/**
 * A heading band's colour: a battle's is plain stone, an item's takes the colour of what the
 * item is (Misc takes the stone). The item drawer's header uses the same.
 */
export const bandTintVariants = cva('', {
  variants: {
    tone: {
      stone: bandStone,
      relic: 'bg-loot-relic',
      unique: 'bg-loot-unique',
      cursed: 'bg-loot-cursed',
      recipe: 'bg-loot-recipe',
      spell: 'bg-loot-spell',
      classmark: 'bg-loot-classmark',
      misc: bandStone,
    },
  },
})

/**
 * A link to an item's drawer: underlined at rest, quietly, since a table is full of them.
 * Its `::after` stretches over the nearest positioned box (the item's cell or band), so the
 * whole cell is the tap target, though the rows are only about 20px tall.
 */
export const itemLinkClass =
  'rounded-xs underline decoration-ink/40 underline-offset-3 outline-none after:absolute after:inset-0 hover:decoration-ink focus-visible:ring-3 focus-visible:ring-ring/50'
