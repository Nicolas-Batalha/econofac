import { CATEGORY_COLORS, NONE_COLOR } from '../domain/colors'
import type { Category } from '../domain/types'

export { CATEGORY_COLORS, NONE_COLOR }

export const categoryColor = (index: number): string => CATEGORY_COLORS[index % CATEGORY_COLORS.length]

/** The colour a category is drawn in: its own, else the palette by position; grey for "Sem categoria". */
export const colorOf = (category: Category | undefined, index: number): string =>
  category ? (category.color ?? categoryColor(index)) : NONE_COLOR
