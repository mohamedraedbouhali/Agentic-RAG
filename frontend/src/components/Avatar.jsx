// Round avatar: the user's photo when set, otherwise their initials on a
// colour picked deterministically from their name.
const TONES = [
  ['#CCFBF1', '#0F766E'],
  ['#FFE4DC', '#C2410C'],
  ['#DBEAFE', '#1D4ED8'],
  ['#EDE9FE', '#6D28D9'],
  ['#FEF3C7', '#B45309'],
  ['#DCFCE7', '#15803D'],
]

export function initials(user) {
  return `${user?.first_name?.[0] || ''}${user?.last_name?.[0] || ''}`.toUpperCase() || '?'
}

export default function Avatar({ user, size = 34 }) {
  const label = initials(user)
  const seed = [...`${user?.first_name || ''}${user?.last_name || ''}`].reduce((a, c) => a + c.charCodeAt(0), 0)
  const [bg, fg] = TONES[seed % TONES.length]

  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        flexShrink: 0,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        background: bg,
        color: fg,
        fontWeight: 700,
        fontSize: Math.max(10, Math.round(size * 0.36)),
        letterSpacing: '0.02em',
      }}
    >
      {user?.avatar ? (
        <img src={user.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        label
      )}
    </span>
  )
}
