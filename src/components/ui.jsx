import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import gsap from 'gsap'

export function Reveal({ children, delay = 0, y = 36, className = '', as = 'div' }) {
  const M = motion[as]
  return <M className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-80px' }} transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}>{children}</M>
}

export function Magnetic({ children, className = '', ...p }) {
  const ref = useRef()
  const onMove = (e) => {
    if (!window.matchMedia('(pointer:fine)').matches) return
    const r = ref.current.getBoundingClientRect()
    gsap.to(ref.current, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.4, ease: 'power3.out' })
  }
  const reset = () => gsap.to(ref.current, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1,0.4)' })
  return <a ref={ref} className={className} onMouseMove={onMove} onMouseLeave={reset} {...p}>{children}</a>
}

export function Cursor() {
  const dot = useRef(), ring = useRef()
  const [on] = useState(() => window.matchMedia('(pointer:fine)').matches)
  useEffect(() => {
    if (!on) return
    const mx = gsap.quickTo(ring.current, 'x', { duration: 0.35 }), my = gsap.quickTo(ring.current, 'y', { duration: 0.35 })
    const move = (e) => { gsap.set(dot.current, { x: e.clientX, y: e.clientY }); mx(e.clientX); my(e.clientY) }
    const over = (e) => ring.current.classList.toggle('big', !!e.target.closest('a,button,input,textarea,[data-hover]'))
    window.addEventListener('mousemove', move); window.addEventListener('mouseover', over)
    return () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseover', over) }
  }, [on])
  return on ? <><div ref={ring} className="cursor-ring" aria-hidden /><div ref={dot} className="cursor-dot" aria-hidden /></> : null
}

export function Section({ id, kicker, title, children }) {
  return (
    <section id={id} className="section" aria-labelledby={id + '-t'}>
      <div className="wrap">
        <Reveal><p className="kicker">{kicker}</p><h2 id={id + '-t'} className="h2">{title}</h2></Reveal>
        {children}
      </div>
    </section>
  )
}
