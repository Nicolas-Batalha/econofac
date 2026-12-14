import type { SVGProps } from 'react'

/** Hand-drawn 24×24 stroke icons. Paths only; stroke comes from currentColor. */
const paths = {
  house: <><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 9.8V20h13V9.8" /><path d="M10 20v-5.5h4V20" /></>,
  car: <><path d="M5 17H3.5v-4.2l2-4.6A2 2 0 0 1 7.3 7h9.4a2 2 0 0 1 1.8 1.2l2 4.6V17H19" /><path d="M3.5 12.5h17" /><path d="M9 17h6" /><circle cx="7" cy="17" r="2" /><circle cx="17" cy="17" r="2" /></>,
  license: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><circle cx="8.5" cy="10.5" r="2" /><path d="M5.8 15.5c.6-1.3 1.6-2 2.7-2s2.1.7 2.7 2" /><path d="M14 10h4M14 13.5h3" /></>,
  sofa: <><path d="M4.5 11V8.5a3 3 0 0 1 3-3h9a3 3 0 0 1 3 3V11" /><path d="M2.5 13.2a2 2 0 0 1 4 0V15h11v-1.8a2 2 0 0 1 4 0V18h-19z" /><path d="M5 18v2M19 18v2" /></>,
  rings: <><circle cx="9" cy="14.2" r="5.2" /><circle cx="15.2" cy="15" r="5" /><path d="M6.6 6.2 8 4.2h2l1.4 2L9 8.6z" /></>,
  plane: <><path d="M10.6 13.4 3.2 11l1.4-1.4 7.8.9 3.9-4.3a2 2 0 0 1 2.9 2.9l-4.3 3.9.9 7.8-1.4 1.4-2.4-7.4z" /></>,
  piggy: <><path d="M19.5 11.5c0-3.4-3.2-6-7.2-6-1 0-1.9.2-2.8.5L6.3 4.5v3.4A5.9 5.9 0 0 0 5.2 10.5H3v3.4h2.4a7 7 0 0 0 2.6 3V20h3v-1.8h2.8V20h3v-3.2c1.6-1.2 2.7-3 2.7-5.3z" /><path d="M10 8.6h3" /><circle cx="15.6" cy="10.4" r=".4" fill="currentColor" /></>,
  cart: <><path d="M3 4h2.2l2.3 10.3a1 1 0 0 0 1 .7h8.8a1 1 0 0 0 1-.7L20.2 8H6.1" /><circle cx="9.5" cy="19" r="1.4" /><circle cx="16.5" cy="19" r="1.4" /></>,
  bolt: <><path d="M13 3 5.5 13.5H11L10 21l7.5-10.5H12z" /></>,
  party: <><path d="M4 20 8.6 7.4l8 8z" /><path d="M7 13.3l3.7 3.7" /><path d="M13.5 4v2M19.8 6.4l-1.6 1.2M20 12h-2M15.5 9.3c1-1 2.4-1 3.2-.6" /></>,
  bus: <><rect x="4.5" y="3" width="15" height="14" rx="3" /><path d="M4.5 10.5h15" /><path d="M7.5 17v3M16.5 17v3" /><circle cx="8.3" cy="13.8" r=".6" fill="currentColor" /><circle cx="15.7" cy="13.8" r=".6" fill="currentColor" /></>,
  dots: <><circle cx="5.5" cy="12" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="18.5" cy="12" r="1.3" fill="currentColor" /></>,
  food: <><path d="M4 11h16a8 8 0 0 1-16 0z" /><path d="M9.5 3.5c-.8.9-.8 2.1 0 3M13.5 3.5c-.8.9-.8 2.1 0 3" /><path d="M8 21h8" /></>,
  fuel: <><path d="M5 20V5.5A1.5 1.5 0 0 1 6.5 4h6A1.5 1.5 0 0 1 14 5.5V20" /><path d="M3.5 20h12" /><path d="M7.5 8h4" /><path d="M14 11h1.5a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 0 3 0V8.5L17.5 6" /></>,
  health: <><rect x="3.5" y="3.5" width="17" height="17" rx="4" /><path d="M12 8v8M8 12h8" /></>,
  pet: <><circle cx="6" cy="10" r="1.8" /><circle cx="9.6" cy="6" r="1.8" /><circle cx="14.4" cy="6" r="1.8" /><circle cx="18" cy="10" r="1.8" /><path d="M12 11.5c-2.6 0-5 3.6-5 5.8 0 1.6 1.2 2.2 2.6 2.2 1 0 1.6-.5 2.4-.5s1.4.5 2.4.5c1.4 0 2.6-.6 2.6-2.2 0-2.2-2.4-5.8-5-5.8z" /></>,
  shirt: <><path d="M8.5 4 4 6.5l1.8 4L8 9.6V20h8V9.6l2.2.9 1.8-4L15.5 4c-.6 1.4-1.9 2.2-3.5 2.2S9.1 5.4 8.5 4z" /></>,
  gift: <><rect x="3.5" y="8.5" width="17" height="4" rx="1" /><path d="M5 12.5V20h14v-7.5M12 8.5V20" /><path d="M12 8.5C10.5 5 6.8 4.6 6.8 6.7c0 1.5 2.4 1.8 5.2 1.8zM12 8.5c1.5-3.5 5.2-3.9 5.2-1.8 0 1.5-2.4 1.8-5.2 1.8z" /></>,
  book: <><path d="M4 5.5C6.8 4.5 9.6 4.8 12 6.5v13c-2.4-1.7-5.2-2-8-1z" /><path d="M20 5.5c-2.8-1-5.6-.7-8 1v13c2.4-1.7 5.2-2 8-1z" /></>,
  phone: <><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M10.5 18.5h3" /></>,
  makeup: <><path d="M9 21h6v-8.5H9z" /><path d="M9.8 12.5V8.8L13.5 5a.8.8 0 0 1 1.3.6v6.9" /><path d="M8 21h8" /></>,
  external: <><path d="M14 4h6v6" /><path d="M20 4 11 13" /><path d="M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" /></>,
  pie: <><path d="M12 3.5v8.5h8.5A8.5 8.5 0 1 1 12 3.5z" /><path d="M15 3.8A8.5 8.5 0 0 1 20.2 9H15z" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  home: <><path d="M3.5 11 12 4l8.5 7" /><path d="M6 9.5V20h12V9.5" /></>,
  target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  list: <><path d="M9 6.5h11M9 12h11M9 17.5h11" /><circle cx="4.8" cy="6.5" r=".9" fill="currentColor" /><circle cx="4.8" cy="12" r=".9" fill="currentColor" /><circle cx="4.8" cy="17.5" r=".9" fill="currentColor" /></>,
  sliders: <><path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="12" r="2" /><circle cx="17" cy="17" r="2" /></>,
  arrowDown: <><path d="M12 5v14M6 13l6 6 6-6" /></>,
  arrowUp: <><path d="M12 19V5M6 11l6-6 6 6" /></>,
  moveIn: <><path d="M4 12h11M11 8l4 4-4 4" /><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /></>,
  moveOut: <><path d="M20 12H9M13 8l-4 4 4 4" /><path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3" /></>,
  check: <><path d="M5 12.5 9.5 17 19 7.5" /></>,
  close: <><path d="M6 6l12 12M18 6 6 18" /></>,
  trash: <><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></>,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>,
  logout: <><path d="M14 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8" /><path d="M10 12h10M16.5 8.5 20 12l-3.5 3.5" /></>,
  copy: <><rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5" /><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5" /></>,
  chevronLeft: <><path d="M15 5l-7 7 7 7" /></>,
  chevronRight: <><path d="M9 5l7 7-7 7" /></>,
  warning: <><path d="M12 4 2.8 19.5h18.4z" /><path d="M12 10v4.5" /><circle cx="12" cy="17" r=".5" fill="currentColor" /></>,
  heart: <><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" /></>,
} as const

export type IconName = keyof typeof paths

interface Props extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName
  size?: number
  /** Accessible name; omit for decorative icons. */
  label?: string
}

export function Icon({ name, size = 24, label, strokeWidth = 1.8, ...rest }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      {...rest}
    >
      {paths[name]}
    </svg>
  )
}
