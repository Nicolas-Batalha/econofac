import { CATEGORY_ICONS, type CategoryIcon } from '../domain/types'
import { Icon } from './Icon'
import s from './IconPicker.module.css'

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

/** Radio grid of the category icons, labelled in pt-BR. */
export function IconPicker({ value, onChange, label = 'Ícone' }: { value: CategoryIcon; onChange: (icon: CategoryIcon) => void; label?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={s.grid}>
      {CATEGORY_ICONS.map((icon) => (
        <button key={icon} type="button" role="radio" aria-checked={value === icon} aria-label={ICON_LABEL[icon]} className={s.pick} onClick={() => onChange(icon)}>
          <Icon name={icon} size={22} />
        </button>
      ))}
    </div>
  )
}
