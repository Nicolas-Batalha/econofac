import { CATEGORY_COLORS } from '../../domain/colors'
import { CATEGORY_ICONS, type Category, type CategoryIcon } from '../../domain/types'
import { useSaveCategory } from '../../data/queries'
import { Icon } from '../../ui/Icon'
import { Sheet } from '../../ui/Sheet'
import { colorOf } from '../palette'
import s from './settings.module.css'

const ICON_LABEL: Record<CategoryIcon, string> = {
  cart: 'Mercado',
  food: 'Comida',
  bolt: 'Contas',
  house: 'Casa',
  bus: 'Transporte',
  fuel: 'Combustível',
  health: 'Saúde',
  pet: 'Pet',
  shirt: 'Roupas',
  party: 'Lazer',
  gift: 'Presentes',
  book: 'Estudos',
  phone: 'Celular',
  makeup: 'Maquiagem',
  dots: 'Outros',
}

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
          <div role="radiogroup" aria-label="Ícone" className={s.iconGrid}>
            {CATEGORY_ICONS.map((icon) => (
              <button
                key={icon}
                type="button"
                role="radio"
                aria-checked={category.icon === icon}
                aria-label={ICON_LABEL[icon]}
                className={s.pick}
                onClick={() => save.mutate({ ...category, icon })}
              >
                <Icon name={icon} size={22} />
              </button>
            ))}
          </div>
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
