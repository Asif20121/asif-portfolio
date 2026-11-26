import { lazy, Suspense, useEffect, useState } from 'react'
import { AnimatePresence, motion, useScroll, useSpring, useMotionValue, useTransform } from 'framer-motion'
import Lenis from 'lenis'
import { Github, Linkedin, Mail, Download, ArrowUpRight, ArrowUp, X, ExternalLink, Menu } from 'lucide-react'
import { Reveal, Magnetic, Cursor, Section } from './components/ui.jsx'
import { EMAIL, GITHUB, LINKEDIN, base, skills, projects, experience } from './data.js'

const Hero3D = lazy(() => import('./components/Hero3D.jsx'))

function canRender3D() {
  try {
    const c = document.createElement('canvas')
    const ok = !!(c.getContext('webgl2') || c.getContext('webgl'))
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    return ok && !calm && (navigator.hardwareConcurrency || 4) > 2
  } catch { return false }
}

function Loader({ done }) {
  return (
    <motion.div className="loader" exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: 0.7 }} role="status" aria-label="Loading">
      <div className="loader-mark">A<span>.</span></div>
      <div className="loader-bar"><motion.i initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 1.3, ease: 'easeInOut' }} onAnimationComplete={done} /></div>
    </motion.div>
  )
}

function Nav() {
  const [open, setOpen] = useState(false)
  const links = ['about', 'skills', 'projects', 'experience', 'contact']
  return (
    <header className="nav">
      <a href="#home" className="brand" aria-label="Home">ASIF<span>.</span></a>
      <nav className={open ? 'links open' : 'links'} aria-label="Primary">
        {links.map(l => <a key={l} href={'#' + l} onClick={() => setOpen(false)}>{l}</a>)}
      </nav>
      <button className="burger" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>{open ? <X size={20} /> : <Menu size={20} />}</button>
    </header>
  )
}

function Hero({ show3D }) {
  const name = 'ASIF MOSTOFA'
  return (
    <section id="home" className="hero">
      <div className="hero-bg" aria-hidden>{show3D ? <Suspense fallback={null}><Hero3D lite={window.innerWidth < 800} /></Suspense> : <div className="orb" />}</div>
      <div className="hero-copy">
        <motion.p className="kicker" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>Dhaka, Bangladesh</motion.p>
        <h1 className="hero-title" aria-label={name}>
          {name.split(' ').map((w, wi) => (
            <span key={wi} className="word">{[...w].map((c, i) => (
              <motion.span key={i} className="char" aria-hidden initial={{ y: '110%', opacity: 0 }} animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.15 + (wi * 6 + i) * 0.045, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>{c}</motion.span>))}</span>
          ))}
        </h1>
        <motion.p className="roles" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }}>Software Engineer <b>|</b> Full Stack Developer <b>|</b> AI &amp; Automation Enthusiast</motion.p>
        <motion.p className="tagline" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}>“Building intelligent digital experiences through code, creativity, and innovation.”</motion.p>
        <motion.div className="cta" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.25 }}>
          <Magnetic href="#projects" className="btn primary">View My Work <ArrowUpRight size={16} /></Magnetic>
          <Magnetic href={base + 'Asif_Mostofa_CV.pdf'} download className="btn ghost"><Download size={16} /> Download CV</Magnetic>
          <Magnetic href="#contact" className="btn ghost">Contact Me</Magnetic>
        </motion.div>
        <motion.div className="socials" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }}>
          <a href={GITHUB} target="_blank" rel="noreferrer" aria-label="GitHub"><Github size={18} /></a>
          <a href={LINKEDIN} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin size={18} /></a>
          <a href={'mailto:' + EMAIL} aria-label="Email"><Mail size={18} /></a>
        </motion.div>
      </div>
      <div className="scroll-hint" aria-hidden><i /></div>
    </section>
  )
}

function About() {
  const x = useMotionValue(0), y = useMotionValue(0)
  const rx = useTransform(y, [-1, 1], [8, -8]), ry = useTransform(x, [-1, 1], [-8, 8])
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); x.set((e.clientX - r.left) / r.width * 2 - 1); y.set((e.clientY - r.top) / r.height * 2 - 1) }
  return (
    <Section id="about" kicker="01 — About" title="Engineer with an eye for design.">
      <div className="about">
        <Reveal className="portrait-wrap">
          <motion.div className="portrait" style={{ rotateX: rx, rotateY: ry }} onMouseMove={move} onMouseLeave={() => { x.set(0); y.set(0) }}>
            <img src={base + 'profile.jpg'} alt="Portrait of Asif Mostofa" width="640" height="800" loading="lazy" />
            <span className="frame" aria-hidden />
          </motion.div>
        </Reveal>
        <div className="about-copy">
          <Reveal><p className="lead">I’m a Software Engineer at TechKnowGram Limited, building full stack applications with Laravel, PHP, JavaScript and Python — and increasingly exploring where AI and automation can make software smarter.</p></Reveal>
          <Reveal delay={0.1}><p>I hold a BSc in Computer Science &amp; Engineering from American International University–Bangladesh (AIUB), and began my career with a data management internship at Janata Bank PLC before joining TechKnowGram in September 2022. My work spans inventory systems, e-commerce, news portals and AI-based image and video tools.</p></Reveal>
          <Reveal delay={0.2}>
            <div className="chips">{['Artificial Intelligence', 'Machine Learning', 'Data Science', 'Automation', 'Full Stack Development'].map(t => <span key={t} className="chip" data-hover>{t}</span>)}</div>
          </Reveal>
        </div>
      </div>
    </Section>
  )
}

function TiltCard({ children, className = '' }) {
  const onMove = (e) => {
    if (!window.matchMedia('(pointer:fine)').matches) return
    const el = e.currentTarget, r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5
    el.style.transform = `perspective(800px) rotateY(${px * 10}deg) rotateX(${-py * 10}deg) translateZ(0)`
    el.style.setProperty('--mx', px * 100 + 50 + '%'); el.style.setProperty('--my', py * 100 + 50 + '%')
  }
  return <div className={className} onMouseMove={onMove} onMouseLeave={e => (e.currentTarget.style.transform = '')}>{children}</div>
}

function Skills() {
  return (
    <Section id="skills" kicker="02 — Stack" title="Tools I work with.">
      <div className="skills">
        {skills.map((g, gi) => (
          <Reveal key={g.cat} delay={gi * 0.08}>
            <TiltCard className="skill-card">
              <h3>{g.cat}</h3>
              <ul>{g.items.map((s, i) => <motion.li key={s} animate={{ y: [0, -4, 0] }} transition={{ duration: 3 + i * 0.4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 }}>{s}</motion.li>)}</ul>
            </TiltCard>
          </Reveal>
        ))}
      </div>
    </Section>
  )
}

function Visual({ v }) {
  return (
    <div className={'visual v-' + v} aria-hidden>
      <div className="win"><i /><i /><i /><em>concept visual</em></div>
      {v === 'bg' && <div className="vb"><div className="ph a" /><div className="arrow">→</div><div className="ph b" /></div>}
      {v === 'doc' && <div className="vb col"><div className="line w80" /><div className="line w60" /><div className="line w90" /><div className="tagrow"><b>Invoice #</b><b>Total</b><b>Date</b></div></div>}
      {v === 'erp' && <div className="vb bars">{[40, 70, 55, 90, 65, 80].map((h, i) => <span key={i} style={{ height: h + '%' }} />)}</div>}
      {v === 'web' && <div className="vb col"><div className="line w60 big" /><div className="line w90" /><div className="btnfake" /></div>}
    </div>
  )
}

function Projects() {
  const [open, setOpen] = useState(null)
  const p = projects.find(x => x.id === open)
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && setOpen(null)
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])
  const links = (pr) => <>{pr.demo && <a className="btn primary sm" href={pr.demo} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Live Demo</a>}{pr.repo && <a className="btn ghost sm" href={pr.repo} target="_blank" rel="noreferrer"><Github size={14} /> GitHub</a>}</>
  return (
    <Section id="projects" kicker="03 — Work" title="Selected projects.">
      <div className="projects">
        {projects.map((pr, i) => (
          <Reveal key={pr.id} delay={i * 0.07}>
            <TiltCard className="project">
              <Visual v={pr.variant} />
              <div className="p-body">
                <h3>{pr.title}</h3><p>{pr.short}</p>
                <div className="tags">{pr.stack.map(s => <span key={s}>{s}</span>)}</div>
                <div className="p-actions"><button className="btn ghost sm" onClick={() => setOpen(pr.id)}>View Project <ArrowUpRight size={14} /></button>{links(pr)}</div>
              </div>
            </TiltCard>
          </Reveal>
        ))}
      </div>
      <p className="note">Visuals are illustrative concepts, not real screenshots. Demo and repository links appear on a project once available.</p>
      <AnimatePresence>
        {p && (
          <motion.div className="modal-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(null)}>
            <motion.div className="modal" role="dialog" aria-modal="true" aria-label={p.title} initial={{ y: 40, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, opacity: 0 }} onClick={e => e.stopPropagation()}>
              <button className="close" onClick={() => setOpen(null)} aria-label="Close"><X size={18} /></button>
              <Visual v={p.variant} />
              <h3>{p.title}</h3><p>{p.long}</p>
              <div className="tags">{p.stack.map(s => <span key={s}>{s}</span>)}</div>
              <div className="p-actions">{links(p)}{!p.demo && !p.repo && <span className="muted">Demo &amp; repository links coming soon.</span>}</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Section>
  )
}

function Experience() {
  return (
    <Section id="experience" kicker="04 — Journey" title="Experience & education.">
      <div className="timeline">
        <motion.span className="tl-line" initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, ease: 'easeOut' }} aria-hidden />
        {experience.map((e, i) => (
          <Reveal key={e.title} delay={i * 0.1} className="tl-item">
            <span className="dot" aria-hidden /><p className="when">{e.when}</p><h3>{e.title}</h3><p className="org">{e.org}</p><p>{e.text}</p>
          </Reveal>
        ))}
      </div>
    </Section>
  )
}

function Contact() {
  const [f, setF] = useState({ name: '', email: '', message: '' })
  const submit = (e) => {
    e.preventDefault()
    const body = `${f.message}\n\n— ${f.name} (${f.email})`
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent('Portfolio enquiry from ' + f.name)}&body=${encodeURIComponent(body)}`
  }
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return (
    <Section id="contact" kicker="05 — Contact" title="Have an idea? Let’s build something extraordinary.">
      <div className="contact">
        <Reveal className="c-links">
          <p>Open to software engineering roles and interesting projects. The form below opens your email app with the message ready to send.</p>
          <a href={'mailto:' + EMAIL} className="c-row"><Mail size={18} /> {EMAIL}</a>
          <a href={GITHUB} target="_blank" rel="noreferrer" className="c-row"><Github size={18} /> github.com/Asif20121</a>
          <a href={LINKEDIN} target="_blank" rel="noreferrer" className="c-row"><Linkedin size={18} /> LinkedIn</a>
        </Reveal>
        <Reveal delay={0.1}>
          <form className="form" onSubmit={submit}>
            <label>Name<input required value={f.name} onChange={on('name')} autoComplete="name" /></label>
            <label>Email<input required type="email" value={f.email} onChange={on('email')} autoComplete="email" /></label>
            <label>Message<textarea required rows="5" value={f.message} onChange={on('message')} /></label>
            <button className="btn primary" type="submit">Send Message <ArrowUpRight size={16} /></button>
          </form>
        </Reveal>
      </div>
    </Section>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <span>© {new Date().getFullYear()} Asif Mostofa</span>
      <div className="socials">
        <a href={GITHUB} target="_blank" rel="noreferrer" aria-label="GitHub"><Github size={16} /></a>
        <a href={LINKEDIN} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin size={16} /></a>
        <a href={'mailto:' + EMAIL} aria-label="Email"><Mail size={16} /></a>
      </div>
      <a href="#home" className="totop">Back to top <ArrowUp size={14} /></a>
    </footer>
  )
}

export default function App() {
  const [loading, setLoading] = useState(true)
  const [show3D] = useState(canRender3D)
  const { scrollYProgress } = useScroll()
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 24 })
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ duration: 1.15, anchors: true })
    let id; const raf = (t) => { lenis.raf(t); id = requestAnimationFrame(raf) }
    id = requestAnimationFrame(raf)
    return () => { cancelAnimationFrame(id); lenis.destroy() }
  }, [])
  return (
    <>
      <AnimatePresence>{loading && <Loader done={() => setLoading(false)} />}</AnimatePresence>
      <motion.div className="progress" style={{ scaleX: bar }} aria-hidden />
      <Cursor />
      <a className="skip" href="#about">Skip to content</a>
      <Nav />
      <main>
        <Hero show3D={show3D} />
        <About /><Skills /><Projects /><Experience /><Contact />
      </main>
      <Footer />
    </>
  )
}
