import { useEffect, useRef, useState } from 'react'
import { animate, useInView } from 'framer-motion'

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function TypeRoles({ roles }) {
  const [t, setT] = useState(calm() ? roles[0] : '')
  useEffect(() => {
    if (calm()) return
    let i = 0, n = 0, del = false, id
    const tick = () => {
      const w = roles[i]
      n += del ? -1 : 1; setT(w.slice(0, n))
      let d = del ? 35 : 70
      if (!del && n === w.length) { del = true; d = 1600 } else if (del && n === 0) { del = false; i = (i + 1) % roles.length; d = 350 }
      id = setTimeout(tick, d)
    }
    id = setTimeout(tick, 1400); return () => clearTimeout(id)
  }, [roles])
  return <span className="typed" aria-label={roles.join(', ')}><span aria-hidden>{t}</span><i className="caret" aria-hidden /></span>
}

const CODE = [
  ['k', 'const '], ['v', 'developer'], ['p', ' = {\n  '], ['n', 'name'], ['p', ': '], ['s', "'Asif Mostofa Md. Nishat'"], ['p', ',\n  '],
  ['n', 'role'], ['p', ': '], ['s', "'Software Engineer'"], ['p', ',\n  '], ['n', 'stack'], ['p', ': ['], ['s', "'Laravel'"], ['p', ', '], ['s', "'PHP'"], ['p', ', '],
  ['s', "'Python'"], ['p', ', '], ['s', "'React'"], ['p', '],\n  '], ['n', 'building'], ['p', ': '], ['s', "'ERP · E-commerce · AI'"], ['p', ',\n}']
]
export function Terminal() {
  const total = CODE.reduce((a, [, s]) => a + s.length, 0)
  const [n, setN] = useState(calm() ? total : 0)
  useEffect(() => {
    if (calm()) return
    let c = 0; const id = setTimeout(function go() { c += 2; setN(c); if (c < total) setTimeout(go, 28) }, 1700)
    return () => clearTimeout(id)
  }, [total])
  let left = n
  return (
    <div className="terminal" aria-hidden>
      <div className="t-bar"><i /><i /><i /><span>developer.js</span></div>
      <pre>{CODE.map(([k, s], i) => { const part = s.slice(0, Math.max(0, left)); left -= s.length; return part ? <span key={i} className={'c-' + k}>{part}</span> : null })}<i className="caret" /></pre>
    </div>
  )
}

export function Marquee({ items }) {
  const row = items.concat(items)
  return (
    <div className="marquee" aria-hidden>
      <div className="m-track">{row.map((t, i) => <span key={i}>{t}<b>✦</b></span>)}</div>
    </div>
  )
}

export function OrbitRing({ items }) {
  return (
    <div className="orbit" aria-hidden>
      <div className="tilt">
        <div className="ring" style={{ '--n': items.length }}>
          {items.map((t, i) => <span key={t} style={{ '--i': i }}>{t}</span>)}
        </div>
      </div>
      <div className="core" />
    </div>
  )
}

export function Counter({ to, suffix = '', label }) {
  const ref = useRef(), inView = useInView(ref, { once: true })
  const [v, setV] = useState(0)
  useEffect(() => { if (inView) { const a = animate(0, to, { duration: 1.6, ease: 'easeOut', onUpdate: x => setV(Math.round(x)) }); return () => a.stop() } }, [inView, to])
  return <div className="stat" ref={ref}><b>{v}{suffix}</b><span>{label}</span></div>
}
