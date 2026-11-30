import { lazy, Suspense, useEffect, useState } from 'react'
import { AnimatePresence, motion, useScroll, useSpring, useMotionValue, useTransform, useMotionValueEvent } from 'framer-motion'
import Lenis from 'lenis'
import * as Icons from 'lucide-react'
import { Github, Linkedin, Mail, Download, ArrowUpRight, ArrowUp, X, ExternalLink, Menu, MapPin, Briefcase, GraduationCap, Award } from 'lucide-react'
import { Reveal, Magnetic, Cursor, Section } from './components/ui.jsx'
import { TypeRoles, Terminal, Marquee, OrbitRing, Counter } from './components/fx.jsx'
import Logo from './components/Logo.jsx'
import { shots } from './images.js'
import { base, FORM_ENDPOINT } from './data.js'
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext.jsx'
import { api, apiEnabled } from './services/api.js'

const Ico = ({ name, size = 20 }) => { const C = Icons[name] || Icons.Code2; return <C size={size} aria-hidden /> }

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
      <Logo size={76} draw />
      <div className="loader-bar"><motion.i initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 1.3, ease: 'easeInOut' }} onAnimationComplete={done} /></div>
    </motion.div>
  )
}


const NAV = ['about', 'skills', 'projects', 'experience', 'education', 'contact']

function Nav() {
  const { NAME, TITLE, EMAIL, GITHUB, LINKEDIN, LOCATION, CV, profile: P, about: A, projects, filters, skillGroups, experience, education, training, testimonials, settings } = usePortfolio()
  const [open, setOpen] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState('home')
  const { scrollY } = useScroll()
  useMotionValueEvent(scrollY, 'change', (y) => {
    const d = y - (scrollY.getPrevious() ?? 0)
    setScrolled(y > 24)
    if (y < 120 || open) setHidden(false)
    else if (d > 4) setHidden(true)
    else if (d < -4) setHidden(false)
  })
  useEffect(() => {
    const obs = new IntersectionObserver((es) => es.forEach(e => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-40% 0px -55% 0px' })
    ;['home', ...NAV].forEach(id => { const el = document.getElementById(id); el && obs.observe(el) })
    return () => obs.disconnect()
  }, [])
  const link = (id, label) => (
    <a key={id} href={'#' + id} className={active === id ? 'act' : ''} aria-current={active === id ? 'true' : undefined} onClick={() => setOpen(false)}>
      {active === id && <motion.i layoutId="navpill" className="pill-bg" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
      <span>{label}</span>
    </a>
  )
  return (
    <motion.header className={'nav' + (scrolled ? ' scrolled' : '')} animate={{ y: hidden && !open ? '-140%' : 0 }} transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }} onFocusCapture={() => setHidden(false)}>
      <a href="#home" className="brand" aria-label={NAME + ' — home'}><Logo size={34} /><span className="brand-text">{NAME.split(' ')[0]}<b>{NAME.split(' ')[1]}</b></span></a>
      <nav className={open ? 'links open' : 'links'} aria-label="Primary">
        {link('home', 'Home')}
        {NAV.map(l => link(l, l))}
        <a href={CV} download className="btn primary sm navcv" onClick={() => setOpen(false)}><Download size={14} /> Download CV</a>
      </nav>
      <button className="burger" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>{open ? <X size={20} /> : <Menu size={20} />}</button>
    </motion.header>
  )
}

function Hero({ show3D }) {
  const { NAME, TITLE, EMAIL, GITHUB, LINKEDIN, LOCATION, CV, profile: P, about: A, projects, filters, skillGroups, experience, education, training, testimonials, settings } = usePortfolio()
  const words = NAME.split(' '), mid = Math.ceil(words.length / 2)
  const lines = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')].filter(Boolean)
  let n = 0
  return (
    <section id="home" className="hero" onMouseMove={e => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--sx", e.clientX - r.left + "px"); e.currentTarget.style.setProperty("--sy", e.clientY - r.top + "px") }}>
      <div className="floor" aria-hidden />
      <div className="hero-bg" aria-hidden>{show3D ? <Suspense fallback={null}><Hero3D lite={window.innerWidth < 800} /></Suspense> : <div className="orb" />}</div>
      <div className="hero-copy">
        <motion.p className="kicker" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>{TITLE}</motion.p>
        <h1 className="hero-title" aria-label={NAME}>
          {lines.map((l, li) => (
            <span key={li} className="word">{[...l].map((c, i) => (
              <motion.span key={i} className="char" aria-hidden initial={{ y: '110%', opacity: 0 }} animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.15 + (n++) * 0.04, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>{c === ' ' ? '\u00a0' : c}</motion.span>))}</span>
          ))}
        </h1>
        <motion.p className="headline" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }}>{P.headline}</motion.p>
        <motion.p className="roleline" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}><span>I build</span> <TypeRoles roles={['Laravel applications', 'ERP & inventory software', 'e-commerce platforms', 'AI-powered automation']} /></motion.p>
        <motion.p className="tagline" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.05 }}>{P.tagline}</motion.p>
        <motion.div className="cta" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }}>
          <Magnetic href="#projects" className="btn primary">View My Projects <ArrowUpRight size={16} /></Magnetic>
          <Magnetic href={CV} download className="btn ghost"><Download size={16} /> Download CV</Magnetic>
          <Magnetic href="#contact" className="btn ghost">Contact Me</Magnetic>
        </motion.div>
        <motion.div className="socials" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 }}>
          <a href={GITHUB} target="_blank" rel="noreferrer" aria-label="GitHub"><Github size={18} /></a>
          <a href={LINKEDIN} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin size={18} /></a>
          <a href={'mailto:' + EMAIL} aria-label="Email"><Mail size={18} /></a>
        </motion.div>
      </div>
      <motion.div className="term-wrap" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6, duration: 0.8 }}><Terminal /></motion.div>
      <div className="scroll-hint" aria-hidden><i /></div>
    </section>
  )
}

function About() {
  const { NAME, TITLE, EMAIL, GITHUB, LINKEDIN, LOCATION, CV, profile: P, about: A, projects, filters, skillGroups, experience, education, training, testimonials, settings } = usePortfolio()
  const x = useMotionValue(0), y = useMotionValue(0)
  const rx = useTransform(y, [-1, 1], [8, -8]), ry = useTransform(x, [-1, 1], [-8, 8])
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); x.set((e.clientX - r.left) / r.width * 2 - 1); y.set((e.clientY - r.top) / r.height * 2 - 1) }
  return (
    <Section id="about" kicker="01 — About" title={A.heading}>
      <div className="about">
        <Reveal className="portrait-wrap">
          <motion.div className="portrait" style={{ rotateX: rx, rotateY: ry }} onMouseMove={move} onMouseLeave={() => { x.set(0); y.set(0) }}>
            <img src={P.avatar_url || base + 'profile/profile.jpg'} srcSet={P.avatar_url ? undefined : `${base}profile/profile-480.jpg 480w, ${base}profile/profile.jpg 800w`} sizes="(max-width: 860px) 300px, 380px" alt={'Portrait of ' + NAME} width="800" height="1000" loading="lazy" decoding="async" />
            <span className="frame" aria-hidden />
            {["Laravel", "AI", "ERP"].map((t, i) => <span key={t} className={"badge b" + i} aria-hidden>{t}</span>)}
          </motion.div>
        </Reveal>
        <div className="about-copy">
          <Reveal><p className="lead">{A.lead}</p></Reveal>
          {A.paragraphs.map((t, i) => <Reveal key={i} delay={0.08 + i * 0.06}><p>{t}</p></Reveal>)}
          <Reveal delay={0.2}>
            <div className="stats"><Counter to={Math.max(0, Math.floor((Date.now() - new Date(experience.find(e => e.when.includes('Present')) ? '2022-09-01' : Date.now())) / 31557600000))} suffix="+" label="Years in software" /><Counter to={projects.length} label="Featured projects" /><Counter to={projects.filter(p => p.cats.includes('ai')).length} label="AI-powered projects" /></div>
            <ul className="facts">
              {experience[0] && <li><Briefcase size={16} /> {experience[0].title}, {experience[0].org.split(' · ')[0]}</li>}
              {education[0] && <li><GraduationCap size={16} /> {education[0].degree} · {education[0].year}</li>}
              <li><MapPin size={16} /> {LOCATION}</li>
            </ul>
            <div className="chips">{A.interests.map(t => <span key={t} className="chip">{t}</span>)}</div>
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
    el.style.transform = `perspective(900px) rotateY(${px * 6}deg) rotateX(${-py * 6}deg)`
    el.style.setProperty('--mx', px * 100 + 50 + '%'); el.style.setProperty('--my', py * 100 + 50 + '%')
  }
  return <div className={className} onMouseMove={onMove} onMouseLeave={e => (e.currentTarget.style.transform = '')}>{children}</div>
}

function Skills() {
  const { NAME, TITLE, EMAIL, GITHUB, LINKEDIN, LOCATION, CV, profile: P, about: A, projects, filters, skillGroups, experience, education, training, testimonials, settings } = usePortfolio()
  return (
    <Section id="skills" kicker="02 — Skills" title="Technologies I work with.">
      {skillGroups.length > 0 && <OrbitRing items={[...new Set(skillGroups.slice(0, 5).flatMap(g => g.items))].filter(t => !t.includes('(')).slice(0, 12)} />}
      <div className="skills">
        {skillGroups.map((g, i) => (
          <Reveal key={g.cat} delay={(i % 4) * 0.06}>
            <TiltCard className="skill-card">
              <div className="sk-head"><span className="sk-ico"><Ico name={g.icon} /></span><h3>{g.cat}</h3></div>
              <ul>{g.items.map(s => <li key={s}>{s}</li>)}</ul>
            </TiltCard>
          </Reveal>
        ))}
      </div>
      <p className="note">Technologies listed reflect professional or project use. No proficiency percentages are claimed.</p>
    </Section>
  )
}

const imgsOf = (p) => (p.apiImages?.length ? p.apiImages : shots[p.slug] || [])

function Thumb({ p, big, idx = 0 }) {
  const img = imgsOf(p)[idx]
  return (
    <div className={'thumb' + (big ? ' big' : '')}>
      {img ? <img src={img} alt={p.mock ? 'Illustrative UI preview of ' + p.title : p.title + ' screenshot'} loading="lazy" /> :
        <div className="ph-tile" aria-hidden><span className="ph-glow" /><Ico name={p.icon} size={big ? 56 : 46} /></div>}
    {p.mock && img && <span className="mockpill">Illustrative preview</span>}
    </div>
  )
}

function Links({ p }) {
  return <>
    {p.demo && <a className="btn primary sm" href={p.demo} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Live Demo</a>}
    {p.repo && <a className="btn ghost sm" href={p.repo} target="_blank" rel="noreferrer"><Github size={14} /> GitHub</a>}
  </>
}

function Projects() {
  const { NAME, TITLE, EMAIL, GITHUB, LINKEDIN, LOCATION, CV, profile: P, about: A, projects, filters, skillGroups, experience, education, training, testimonials, settings } = usePortfolio()
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(null)
  const [shot, setShot] = useState(0)
  useEffect(() => setShot(0), [open])
  useEffect(() => {
    const sync = () => { const h = location.hash; setOpen(h.startsWith('#project-') ? h.slice(9) : null) }
    sync(); window.addEventListener('hashchange', sync)
    const k = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('hashchange', sync); window.removeEventListener('keydown', k) }
  }, [])
  const close = () => { history.replaceState(null, '', location.pathname + location.search + '#projects'); setOpen(null) }
  const show = projects.filter(p => filter === 'all' || p.cats.includes(filter))
  const p = projects.find(x => x.id === open)
  return (
    <Section id="projects" kicker="03 — Projects" title="Featured projects.">
      <div className="filters" role="group" aria-label="Filter projects">
        {filters.map(([k, label]) => <button key={k} className={'fbtn' + (filter === k ? ' on' : '')} aria-pressed={filter === k} onClick={() => setFilter(k)}>{label}</button>)}
      </div>
      {show.length === 0 && <p className="note">No projects to show here yet.</p>}
      <motion.div layout className="projects">
        <AnimatePresence mode="popLayout">
          {show.map(pr => (
            <motion.article layout key={pr.id} className="project-wrap" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.35 }}>
              <TiltCard className="project">
                <Thumb p={pr} />
                <div className="p-body">
                  <p className="p-cat">{pr.category}</p>
                  <h3>{pr.title}</h3><p>{pr.short}</p>
                  {pr.stack.length > 0 && <div className="tags">{pr.stack.slice(0, 5).map(s => <span key={s}>{s}</span>)}</div>}
                  <div className="p-actions"><a className="btn ghost sm" href={'#project-' + pr.id}>View Details <ArrowUpRight size={14} /></a><Links p={pr} /></div>
                </div>
              </TiltCard>
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>
      <p className="note">Demo and repository links are shown only where available.</p>
      <AnimatePresence>
        {p && (
          <motion.div className="modal-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
            <motion.div className="modal" role="dialog" aria-modal="true" aria-label={p.title} initial={{ y: 40, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, opacity: 0 }} onClick={e => e.stopPropagation()}>
              <button className="close" onClick={close} aria-label="Close"><X size={18} /></button>
              <Thumb p={p} big idx={shot} />
              {imgsOf(p).length > 1 && <div className="gallery">{imgsOf(p).map((im, i) => <button key={im} className={i === shot ? 'on' : ''} onClick={() => setShot(i)} aria-label={'Show screenshot ' + (i + 1)}><img src={im} alt="" loading="lazy" /></button>)}</div>}
              {p.mock && <p className="cap">Illustrative UI preview — a designed mockup of the project, not a screenshot of the live application.</p>}
              {!p.mock && imgsOf(p).length > 0 && p.imageNote && <p className="cap">{p.imageNote}</p>}
              <p className="p-cat">{p.category}</p>
              <h3>{p.title}</h3>
              <p>{p.overview}</p>
              {p.note && <p className="callout">{p.note}</p>}
              {p.problem && <><h4>Problem</h4><p>{p.problem}</p></>}
              {p.solution && <><h4>Solution</h4><p>{p.solution}</p></>}
              {p.features && <><h4>Features</h4><ul className="feat">{p.features.map(f => <li key={f}>{f}</li>)}</ul></>}
              {p.stack.length > 0 && <><h4>Technology</h4><div className="tags">{p.stack.map(s => <span key={s}>{s}</span>)}</div></>}
              {p.status && <><h4>Status</h4><p>{p.status}</p></>}
              <div className="p-actions"><Links p={p} /></div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Section>
  )
}

function Experience() {
  const { NAME, TITLE, EMAIL, GITHUB, LINKEDIN, LOCATION, CV, profile: P, about: A, projects, filters, skillGroups, experience, education, training, testimonials, settings } = usePortfolio()
  return (
    <Section id="experience" kicker="04 — Experience" title="Professional experience.">
      <div className="timeline">
        <motion.span className="tl-line" initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, ease: 'easeOut' }} aria-hidden />
        {experience.map((e, i) => (
          <Reveal key={e.title + e.when} delay={i * 0.1} className="tl-item">
            <span className="dot" aria-hidden /><p className="when">{e.when}</p><h3>{e.title}</h3><p className="org">{e.org}</p><p>{e.text}</p>
            <div className="tags">{e.tags.map(t => <span key={t}>{t}</span>)}</div>
          </Reveal>
        ))}
      </div>
    </Section>
  )
}

function Education() {
  const { NAME, TITLE, EMAIL, GITHUB, LINKEDIN, LOCATION, CV, profile: P, about: A, projects, filters, skillGroups, experience, education, training, testimonials, settings } = usePortfolio()
  return (
    <Section id="education" kicker="05 — Education" title="Education & training.">
      <div className="edu">
        {education.map((e, i) => (
          <Reveal key={e.degree} delay={i * 0.08}>
            <div className="card"><GraduationCap size={20} className="ci" aria-hidden /><p className="when">{e.year}</p><h3>{e.degree}</h3><p className="org">{e.school}</p><p className="res">{e.result}{e.extra ? ' · ' + e.extra : ''}</p></div>
          </Reveal>
        ))}
      </div>
      <h3 className="sub">Training & professional qualification</h3>
      <div className="edu">
        {training.map((t, i) => (
          <Reveal key={t.title} delay={i * 0.08}>
            <div className="card"><Award size={20} className="ci" aria-hidden /><p className="when">{t.meta}</p><h3>{t.title}</h3><p className="org">{t.org}</p></div>
          </Reveal>
        ))}
      </div>
    </Section>
  )
}

function ContactForm() {
  const { EMAIL } = usePortfolio()
  const empty = { name: '', email: '', subject: '', message: '', hp: '' }
  const [f, setF] = useState(empty)
  const [st, setSt] = useState('idle')
  const [msg, setMsg] = useState('')
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    if (f.hp) return
    setSt('sending'); setMsg('')
    try {
      if (apiEnabled) {
        await api.contact({ name: f.name, email: f.email, subject: f.subject, message: f.message, website: f.hp })
      } else {  // static fallback (no backend configured): FormSubmit email relay
        const r = await fetch(FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ name: f.name, email: f.email, message: (f.subject ? f.subject + '\n\n' : '') + f.message, _subject: 'Portfolio message from ' + f.name, _template: 'table', _captcha: 'false' }) })
        const d = await r.json().catch(() => ({}))
        if (!(r.ok && (d.success === true || d.success === 'true'))) throw new Error('failed')
      }
      setSt('ok'); setF(empty)
    } catch (err) {
      setMsg(err?.status === 429 ? 'You have sent several messages recently. Please try again later.' : err?.details?.[0]?.message ? `Please check the form: ${err.details[0].field} — ${err.details[0].message}.` : '')
      setSt('err')
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      <label>Name<input required minLength={2} value={f.name} onChange={on('name')} autoComplete="name" maxLength={120} disabled={st === 'sending'} /></label>
      <label>Email<input required type="email" value={f.email} onChange={on('email')} autoComplete="email" maxLength={255} disabled={st === 'sending'} /></label>
      <label>Subject<input value={f.subject} onChange={on('subject')} maxLength={200} disabled={st === 'sending'} /></label>
      <label>Message<textarea required minLength={10} rows="5" value={f.message} onChange={on('message')} maxLength={4000} disabled={st === 'sending'} /></label>
      <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.hp} onChange={on('hp')} />
      <button className="btn primary" type="submit" disabled={st === 'sending'}>{st === 'sending' ? 'Sending…' : <>Send Message <ArrowUpRight size={16} /></>}</button>
      <p className={'status ' + st} role="status" aria-live="polite">
        {st === 'ok' && 'Thank you! Your message has been sent. I’ll reply to your email soon.'}
        {st === 'err' && (msg || <>Sorry, the message could not be sent. Please email me directly at <a href={'mailto:' + EMAIL}>{EMAIL}</a>.</>)}
      </p>
    </form>
  )
}

function Contact() {
  const { NAME, TITLE, EMAIL, GITHUB, LINKEDIN, LOCATION, CV, profile: P, about: A, projects, filters, skillGroups, experience, education, training, testimonials, settings } = usePortfolio()
  const rows = [[Mail, 'Email', EMAIL, 'mailto:' + EMAIL], [Linkedin, 'LinkedIn', NAME, LINKEDIN], [Github, 'GitHub', GITHUB.replace(/^https?:\/\//, ''), GITHUB]]
  return (
    <>
    {testimonials.length > 0 && <Section id="testimonials" kicker="Kind words" title="Testimonials."><div className="edu">{testimonials.map(t => <div key={t.id} className="card"><p>“{t.quote}”</p><p className="res">{t.author}{t.role ? `, ${t.role}` : ""}{t.company ? ` · ${t.company}` : ""}</p></div>)}</div></Section>}
    <Section id="contact" kicker="06 — Contact" title="Let’s build something useful together.">
      <div className="contact">
        <div className="c-left">
          <Reveal><p className="lead">Open to software engineering opportunities and projects involving web applications, ERP and business software, e-commerce, and AI-powered automation. Send me a message and I’ll get back to you.</p></Reveal>
          <div className="c-links">
            {rows.map(([I, l, v, h], i) => <Reveal key={l} delay={i * 0.08}><a href={h} {...(h.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})} className="c-row"><I size={18} /><span><small>{l}</small>{v}</span></a></Reveal>)}
            <Reveal delay={0.24}><div className="c-row static"><MapPin size={18} /><span><small>Location</small>{LOCATION}</span></div></Reveal>
          </div>
        </div>
        <Reveal delay={0.1}><ContactForm /></Reveal>
      </div>
    </Section>
      </>
  )
}

function Footer() {
  const { NAME, TITLE, EMAIL, GITHUB, LINKEDIN, LOCATION, CV, profile: P, about: A, projects, filters, skillGroups, experience, education, training, testimonials, settings } = usePortfolio()
  return (
    <footer className="footer">
      <div className="foot-brand"><Logo size={36} /><div><strong>{NAME}</strong><br /><span>{TITLE}</span></div></div>
      <div className="socials">
        <a href={GITHUB} target="_blank" rel="noreferrer" aria-label="GitHub"><Github size={16} /></a>
        <a href={LINKEDIN} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin size={16} /></a>
        <a href={'mailto:' + EMAIL} aria-label="Email"><Mail size={16} /></a>
      </div>
      <div className="foot-r"><span>© {new Date().getFullYear()} {NAME}</span><a href="#home" className="totop">Back to top <ArrowUp size={14} /></a></div>
    </footer>
  )
}

function Site() {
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
        <Marquee items={["Laravel", "ERP Software", "Inventory Management", "E-commerce", "AI Integration", "Automation", "REST API", "Python"]} />
        <About /><Skills /><Projects /><Experience /><Education /><Contact />
      </main>
      <Footer />
    </>
  )
}

const Admin = lazy(() => import('./admin/Admin.jsx'))

function Maintenance() {
  const { settings } = usePortfolio()
  return settings.maintenance_mode ? <div className="maint"><h1>Back soon</h1><p>{settings.maintenance_message || 'The site is undergoing maintenance.'}</p></div> : null
}

export default function App() {
  const [hash, setHash] = useState(window.location.hash)
  useEffect(() => { const h = () => setHash(window.location.hash); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h) }, [])
  if (hash.startsWith('#/admin')) return <Suspense fallback={<div className="adm-boot">Loading…</div>}><Admin /></Suspense>
  return <PortfolioProvider><Maintenance /><Site /></PortfolioProvider>
}
