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
