import { CATEGORY_COLORS } from '../../domain/colors'
import type { Category } from '../../domain/types'
import { useSaveCategory } from '../../data/queries'
import { Icon } from '../../ui/Icon'
import { IconPicker } from '../../ui/IconPicker'
import { Sheet } from '../../ui/Sheet'
import { colorOf } from '../palette'
import s from './settings.module.css'

/** Bottom sheet to pick a category's icon and colour; every tap saves at once. */
export function CategoryAppearance({ category, index, onClose }: { category: Category | null; index: number; onClose: () => void }) {
  const save = useSaveCategory()
  const color = category ? colorOf(category, index) : CATEGORY_COLORS[0]
  return (
    <Sheet open={category != null} onClose={onClose} title="Aparência">
      {category && (
        <div className={s.appearance}>
          <span className={s.preview} style={{ background: color }}>
            <Icon name={category.icon} size={26} />
          </span>
          <IconPicker value={category.icon} onChange={(icon) => save.mutate({ ...category, icon })} />
          <div role="radiogroup" aria-label="Cor" className={s.colorRow}>
            {CATEGORY_COLORS.map((c, i) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={color.toUpperCase() === c}
                aria-label={`Cor ${i + 1}`}
                className={s.swatch}
                style={{ background: c }}
                onClick={() => save.mutate({ ...category, color: c })}
              />
            ))}
          </div>
        </div>
      )}
    </Sheet>
  )
}
