import { useId } from 'react'
import styles from './Logo.module.css'

// AgenDA brand mark: a stylised "A" on a teal tile, with a coral "agent" dot.
export function LogoMark({ size = 36 }) {
  const gid = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={styles.mark}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#14B8A6" />
          <stop offset="1" stopColor="#0E7490" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gid})`} />
      <path d="M19 47 L32 16 L45 47" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24.5 36 H39.5" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <circle cx="47" cy="17" r="5" fill="#FF7A59" />
    </svg>
  )
}

// Wordmark: "Agen" + "DA" — tone="light" for dark backgrounds.
export function Wordmark({ tone = 'dark', size = 20 }) {
  return (
    <span className={`${styles.word} ${tone === 'light' ? styles.light : ''}`} style={{ fontSize: size }}>
      Agen<span className={styles.da}>DA</span>
    </span>
  )
}

export default function Logo({ size = 36, tone = 'dark', subtitle }) {
  return (
    <span className={styles.logo}>
      <LogoMark size={size} />
      <span className={styles.text}>
        <Wordmark tone={tone} size={Math.round(size * 0.56)} />
        {subtitle && <span className={`${styles.sub} ${tone === 'light' ? styles.subLight : ''}`}>{subtitle}</span>}
      </span>
    </span>
  )
}
