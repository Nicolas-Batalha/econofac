import type { Member } from '../domain/types'

export function Avatar({ member, size = 32 }: { member: Pick<Member, 'name' | 'color'>; size?: number }) {
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        borderRadius: 999,
        background: member.color,
        color: '#10130c',
        display: 'inline-grid',
        placeItems: 'center',
        fontFamily: 'var(--f-display)',
        fontWeight: 700,
        fontSize: size * 0.42,
        boxShadow: '0 0 0 2px var(--c-bg)',
        flex: 'none',
      }}
    >
      {member.name.trim().charAt(0).toUpperCase()}
    </span>
  )
}
