import { useId } from 'react'
export default function Logo({ size = 36, draw = false }) {
  const id = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Asif Mostofa logo" className={draw ? 'logo draw' : 'logo'}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5a67ff" /><stop offset="1" stopColor="#9a6bff" /></linearGradient></defs>
      <rect width="64" height="64" rx="18" fill={`url(#${id})`} />
      <rect x="1" y="1" width="62" height="62" rx="17" fill="none" stroke="#fff" strokeOpacity=".25" strokeWidth="2" />
      <path className="lp" pathLength="1" d="M16 47 32 15 48 47M23 37h18" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="48" cy="47" r="4.2" fill="#38d5ff" />
    </svg>
  )
}
