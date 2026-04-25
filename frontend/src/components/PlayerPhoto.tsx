import { useState } from 'react'

interface Props {
  url?: string | null
  name: string
  size: number
}

export function PlayerPhoto({ url, name, size }: Props) {
  const [errored, setErrored] = useState(false)

  const initials = name
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const circleStyle: React.CSSProperties = {
    width: size,
    height: size,
    minWidth: size,
    borderRadius: '50%',
    border: '1px solid #333',
    overflow: 'hidden',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  }

  if (url && !errored) {
    return (
      <div style={circleStyle}>
        <img
          src={url}
          alt={name}
          width={size}
          height={size}
          style={{ objectFit: 'cover', width: '100%', height: '100%' }}
          onError={() => setErrored(true)}
        />
      </div>
    )
  }

  return (
    <div
      style={{
        ...circleStyle,
        background: '#1a1a1a',
        color: '#525252',
        fontSize: Math.max(size * 0.32, 8),
        fontWeight: 700,
      }}
    >
      {initials}
    </div>
  )
}
