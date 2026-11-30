import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { adm, api, apiEnabled, ApiError, ORIGIN, session } from '../services/api.js'
import './admin.css'

const NAV = [['', 'Dashboard'], ['profile', 'Profile'], ['about', 'About'], ['skills', 'Skills'], ['experience', 'Experience'], ['education', 'Education'], ['projects', 'Projects'],
  ['certifications', 'Certifications'], ['testimonials', 'Testimonials'], ['messages', 'Messages'], ['resume', 'Resume'], ['settings', 'Settings'], ['account', 'Account']]
const go = (p) => { window.location.hash = '#/admin' + (p ? '/' + p : '') }
const errText = (e) => (e instanceof ApiError ? (e.details?.[0] ? `${e.details[0].field}: ${e.details[0].message}` : e.message) : 'Something went wrong')

const Ui = createContext()
const useUi = () => useContext(Ui)

function UiProvider({ children }) {
  const [toasts, setToasts] = useState([]), [dlg, setDlg] = useState(null)
  const toast = useCallback((msg, kind = 'ok') => { const id = Math.random(); setToasts(t => [...t, { id, msg, kind }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4000) }, [])
  const confirm = useCallback((msg) => new Promise(res => setDlg({ msg, res })), [])
  return (
    <Ui.Provider value={{ toast, confirm }}>
      {children}
      <div className="toasts" aria-live="polite">{toasts.map(t => <div key={t.id} className={'toast ' + t.kind}>{t.msg}</div>)}</div>
      {dlg && <div className="overlay" role="dialog" aria-modal="true"><div className="dlg"><p>{dlg.msg}</p><div className="row"><button className="b ghost" onClick={() => { dlg.res(false); setDlg(null) }}>Cancel</button><button className="b danger" autoFocus onClick={() => { dlg.res(true); setDlg(null) }}>Delete</button></div></div></div>}
    </Ui.Provider>
  )
}

function Login({ onDone }) {
  const [f, setF] = useState({ email: '', password: '' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    try { await api.login(f.email, f.password); onDone(await adm.get('/auth/me')); go('') } catch (x) { setErr(errText(x)) } finally { setBusy(false) }
  }
  return (
    <div className="adm login"><form className="card" onSubmit={submit}>
      <h1>Admin sign in</h1><p className="muted">Portfolio dashboard</p>
      <label>Email<input type="email" required autoComplete="username" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></label>
      <label>Password<input type="password" required autoComplete="current-password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} /></label>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="b" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form></div>
  )
}

function Field({ f, v, set, opts }) {
  const id = 'f-' + f.k
  if (f.t === 'bool') return <label className="chk"><input type="checkbox" checked={!!v} onChange={e => set(e.target.checked)} /> {f.label}</label>
  if (f.t === 'multi') return <fieldset><legend>{f.label}</legend><div className="chips">{(opts[f.opts] || []).map(o => <label key={o.value} className="chk"><input type="checkbox" checked={(v || []).includes(o.value)} onChange={e => set(e.target.checked ? [...(v || []), o.value] : v.filter(x => x !== o.value))} /> {o.label}</label>)}</div></fieldset>
  if (f.t === 'images') return <ImagesField f={f} v={v || []} set={set} />
  let input
  if (f.t === 'area' || f.t === 'lines') input = <textarea id={id} rows={f.t === 'lines' ? 4 : 3} value={v ?? ''} required={f.req} onChange={e => set(e.target.value)} />
  else if (f.t === 'select') input = <select id={id} required={f.req} value={v ?? ''} onChange={e => set(e.target.value)}><option value="">Select…</option>{(opts[f.opts] || []).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
  else if (f.t === 'enum') input = <select id={id} value={v ?? ''} onChange={e => set(e.target.value)}>{f.values.map(o => <option key={o}>{o}</option>)}</select>
  else input = <input id={id} type={f.t === 'num' ? 'number' : f.t === 'date' ? 'date' : 'text'} required={f.req} value={v ?? ''} onChange={e => set(e.target.value)} />
  return <label htmlFor={id}>{f.label}{input}{f.t === 'tags' && <small>Comma separated</small>}{f.t === 'lines' && <small>One per line</small>}</label>
}

function ImagesField({ f, v, set }) {
  const { toast } = useUi(), [busy, setBusy] = useState(false)
  const add = async (e) => {
    setBusy(true)
    try { const out = []; for (const file of e.target.files) out.push(await adm.upload('/admin/upload/image', file)); set([...v, ...out]) } catch (x) { toast(errText(x), 'err') } finally { setBusy(false); e.target.value = '' }
  }
  return (
    <fieldset><legend>{f.label}</legend>
      <div className="thumbs">{v.map((im, i) => <div key={im.id} className="th"><img src={im.url} alt="" /><div>
        <button type="button" className="mini" disabled={i === 0} onClick={() => { const n = [...v]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; set(n) }} aria-label="Move earlier">←</button>
        <button type="button" className="mini" onClick={() => set(v.filter(x => x.id !== im.id))} aria-label="Remove image">✕</button></div></div>)}</div>
      <input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={add} disabled={busy} />{busy && <small>Uploading…</small>}
    </fieldset>
  )
}

const toForm = (row, fields) => Object.fromEntries(fields.map(f => {
  let v = row?.[f.k]
  if (f.t === 'tags') v = (v || []).join(', ')
  else if (f.t === 'lines') v = (v || []).join('\n')
  else if (f.t === 'images') v = (row?.image_ids || []).map((id, i) => ({ id, url: row.images[i] }))
  else if (f.t === 'bool') v = v ?? f.def ?? false
  else if (f.t === 'multi') v = row?.categories || v || []
  else if (v == null) v = f.def ?? ''
  return [f.k, v]
}))
const fromForm = (vals, fields) => Object.fromEntries(fields.map(f => {
  let v = vals[f.k]
  if (f.t === 'tags') v = v.split(',').map(s => s.trim()).filter(Boolean)
  else if (f.t === 'lines') v = v.split('\n').map(s => s.trim()).filter(Boolean)
  else if (f.t === 'num') v = Number(v || 0)
  else if (f.t === 'date') v = v || null
  else if (f.t === 'select') v = Number(v)
  else if (f.t === 'images') return ['image_ids', v.map(x => x.id)]
  return [f.k === 'categories' ? 'category_keys' : f.k, v]
}))

function Form({ fields, init, onSave, onCancel, opts = {}, submitLabel = 'Save' }) {
  const [vals, setVals] = useState(() => toForm(init, fields)), [busy, setBusy] = useState(false)
  return (
    <form className="form" onSubmit={async e => { e.preventDefault(); setBusy(true); try { await onSave(fromForm(vals, fields)) } finally { setBusy(false) } }}>
      {fields.map(f => <Field key={f.k} f={f} v={vals[f.k]} set={v => setVals(s => ({ ...s, [f.k]: v }))} opts={opts} />)}
      <div className="row"><button className="b" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>{onCancel && <button type="button" className="b ghost" onClick={onCancel}>Cancel</button>}</div>
    </form>
  )
}

function Page({ title, actions, children }) { return <section><header className="ph"><h1>{title}</h1><div>{actions}</div></header>{children}</section> }
const Empty = ({ children }) => <div className="empty">{children}</div>

function Single({ title, get, put, fields, def = {} }) {
  const { toast } = useUi(), [data, setData] = useState(null), [err, setErr] = useState('')
  useEffect(() => { adm.get(get).then(setData).catch(e => e.status === 404 ? setData(def) : setErr(errText(e))) }, [get])
  if (err) return <Page title={title}><p className="err">{err}</p></Page>
  if (!data) return <Page title={title}><p className="muted">Loading…</p></Page>
  return <Page title={title}><div className="card"><Form fields={fields} init={data} onSave={async v => { try { setData(await adm.put(put, v)); toast('Saved') } catch (e) { toast(errText(e), 'err') } }} /></div></Page>
}

function Manager({ cfg }) {
  const { toast, confirm } = useUi()
  const [rows, setRows] = useState(null), [total, setTotal] = useState(0), [page, setPage] = useState(1), [q, setQ] = useState(''), [err, setErr] = useState(''), [edit, setEdit] = useState(null), [opts, setOpts] = useState({})
  const load = useCallback(async () => {
    setErr('')
    try {
      if (cfg.paged) { const r = await adm.get(`${cfg.list}?page=${page}&page_size=10&q=${encodeURIComponent(q)}`); setRows(r.items); setTotal(r.total) } else setRows(await adm.get(cfg.list))
    } catch (e) { setErr(errText(e)) }
  }, [cfg, page, q])
  useEffect(() => { load() }, [load])
  useEffect(() => { (cfg.options || []).forEach(async ([key, path, map]) => { try { const v = map(await adm.get(path)); setOpts(o => ({ ...o, [key]: v })) } catch { /* options optional */ } }) }, [cfg])
  const save = async (v) => {
    try { edit.id ? await adm.put(`${cfg.path}/${edit.id}`, v) : await adm.post(cfg.path, v); toast('Saved'); setEdit(null); load() } catch (e) { toast(errText(e), 'err') }
  }
  const del = async (r) => { if (await confirm(`Delete “${cfg.label(r)}”? This cannot be undone.`)) try { await adm.del(`${cfg.path}/${r.id}`); toast('Deleted'); load() } catch (e) { toast(errText(e), 'err') } }
  const shown = cfg.paged || !q ? rows : rows?.filter(r => JSON.stringify(r).toLowerCase().includes(q.toLowerCase()))
  if (edit) return <Page title={(edit.id ? 'Edit ' : 'New ') + cfg.single}><div className="card"><Form fields={cfg.fields} init={edit} opts={opts} onSave={save} onCancel={() => setEdit(null)} /></div></Page>
  return (
    <Page title={cfg.title} actions={<button className="b" onClick={() => setEdit({})}>+ Add {cfg.single}</button>}>
      <input className="search" placeholder="Search…" value={q} onChange={e => { setQ(e.target.value); setPage(1) }} aria-label="Search" />
      {err ? <p className="err">{err} <button className="mini" onClick={load}>Retry</button></p> : !shown ? <p className="muted">Loading…</p> : shown.length === 0 ? <Empty>Nothing here yet. Click “Add {cfg.single}” to create one.</Empty> : (
        <div className="tw"><table><thead><tr>{cfg.cols.map(c => <th key={c[0]}>{c[0]}</th>)}<th /></tr></thead><tbody>{shown.map(r => (
          <tr key={r.id}>{cfg.cols.map(c => <td key={c[0]}>{c[1](r)}</td>)}<td className="act"><button className="mini" onClick={() => setEdit(r)}>Edit</button><button className="mini danger" onClick={() => del(r)}>Delete</button></td></tr>))}</tbody></table></div>)}
      {cfg.paged && total > 10 && <div className="pager"><button className="mini" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button><span>Page {page} of {Math.ceil(total / 10)}</span><button className="mini" disabled={page * 10 >= total} onClick={() => setPage(page + 1)}>Next</button></div>}
    </Page>
  )
}

const pub = ['Published', r => (r.is_published ? '✔' : '—')]
const F = {
  num: { k: 'position', label: 'Display order', t: 'num', def: 0 }, pub: { k: 'is_published', label: 'Published', t: 'bool', def: true },
}
const RES = {
  skills: { title: 'Skills', single: 'skill', list: '/admin/skills', path: '/skills', label: r => r.name, options: [['cats', '/admin/skill-categories', l => l.map(c => ({ value: c.id, label: c.name }))]],
    cols: [['Name', r => r.name], ['Category', r => r.category?.name], ['Order', r => r.position], pub], fields: [{ k: 'name', label: 'Name', t: 'text', req: true }, { k: 'category_id', label: 'Category', t: 'select', opts: 'cats', req: true }, F.num, F.pub] },
  experience: { title: 'Experience', single: 'experience', list: '/admin/experience', path: '/experience', label: r => r.title,
    cols: [['Title', r => r.title], ['Organization', r => r.organization], ['From', r => r.start_date], ['To', r => (r.is_current ? 'Present' : r.end_date)], pub],
    fields: [{ k: 'title', label: 'Title', t: 'text', req: true }, { k: 'organization', label: 'Organization', t: 'text', req: true }, { k: 'location', label: 'Location', t: 'text' }, { k: 'start_date', label: 'Start date', t: 'date', req: true }, { k: 'end_date', label: 'End date', t: 'date' }, { k: 'is_current', label: 'Current position', t: 'bool' }, { k: 'description', label: 'Responsibilities', t: 'area' }, { k: 'tags', label: 'Tags', t: 'tags' }, F.num, F.pub] },
  education: { title: 'Education', single: 'qualification', list: '/admin/education', path: '/education', label: r => r.degree,
    cols: [['Degree', r => r.degree], ['Institution', r => r.institution], ['Result', r => r.result], ['Year', r => r.year], pub],
    fields: [{ k: 'degree', label: 'Degree', t: 'text', req: true }, { k: 'institution', label: 'Institution', t: 'text', req: true }, { k: 'result', label: 'Result (e.g. CGPA 3.07 / 4.00)', t: 'text' }, { k: 'year', label: 'Passing year', t: 'text' }, { k: 'details', label: 'Details', t: 'text' }, F.num, F.pub] },
  certifications: { title: 'Certifications & training', single: 'item', list: '/admin/certifications', path: '/certifications', label: r => r.title,
    cols: [['Title', r => r.title], ['Issuer', r => r.issuer], ['Type', r => r.kind], ['When', r => r.issued_label], pub],
    fields: [{ k: 'title', label: 'Title', t: 'text', req: true }, { k: 'issuer', label: 'Issuer', t: 'text' }, { k: 'location', label: 'Location', t: 'text' }, { k: 'kind', label: 'Type', t: 'enum', values: ['training', 'certificate', 'qualification'], def: 'training' }, { k: 'issued_label', label: 'Date / duration', t: 'text' }, F.num, F.pub] },
  testimonials: { title: 'Testimonials', single: 'testimonial', list: '/admin/testimonials', path: '/testimonials', label: r => r.author,
    cols: [['Author', r => r.author], ['Company', r => r.company], pub],
    fields: [{ k: 'author', label: 'Author', t: 'text', req: true }, { k: 'role', label: 'Role', t: 'text' }, { k: 'company', label: 'Company', t: 'text' }, { k: 'quote', label: 'Quote', t: 'area', req: true }, F.num, { ...F.pub, def: false }] },
  projects: { title: 'Projects', single: 'project', list: '/admin/projects', path: '/projects', paged: true, label: r => r.title, options: [['cats', '/project-categories', l => l.map(c => ({ value: c.key, label: c.label }))]],
    cols: [['Title', r => r.title], ['Slug', r => r.slug], ['Featured', r => (r.is_featured ? '★' : '—')], pub, ['Preview', r => (r.is_mock ? 'mockup' : r.images.length ? 'real' : '—')]],
    fields: [{ k: 'title', label: 'Title', t: 'text', req: true }, { k: 'slug', label: 'Slug (lowercase-with-dashes)', t: 'text', req: true }, { k: 'category_label', label: 'Category label', t: 'text' }, { k: 'icon', label: 'Icon (Lucide name)', t: 'text', def: 'Code2' }, { k: 'short', label: 'Short description', t: 'text' }, { k: 'overview', label: 'Overview', t: 'area' }, { k: 'problem', label: 'Problem', t: 'area' }, { k: 'solution', label: 'Solution', t: 'area' }, { k: 'features', label: 'Features', t: 'lines' }, { k: 'technologies', label: 'Technologies', t: 'tags' }, { k: 'categories', label: 'Categories', t: 'multi', opts: 'cats' }, { k: 'status', label: 'Status', t: 'area' }, { k: 'note', label: 'Note', t: 'area' }, { k: 'repo_url', label: 'GitHub URL', t: 'text' }, { k: 'demo_url', label: 'Live demo URL', t: 'text' }, { k: 'images', label: 'Screenshots', t: 'images' }, { k: 'is_mock', label: 'Images are illustrative mockups (shows an “Illustrative preview” tag)', t: 'bool' }, { k: 'image_note', label: 'Image caption', t: 'text' }, F.num, { k: 'is_featured', label: 'Featured', t: 'bool' }, { ...F.pub, def: false }] }
}

function Dashboard() {
  const [s, setS] = useState(null), [act, setAct] = useState([]), [err, setErr] = useState('')
  useEffect(() => { Promise.all([adm.get('/admin/dashboard/stats'), adm.get('/admin/dashboard/recent-activity')]).then(([a, b]) => { setS(a); setAct(b) }).catch(e => setErr(errText(e))) }, [])
  if (err) return <Page title="Dashboard"><p className="err">{err}</p></Page>
  if (!s) return <Page title="Dashboard"><p className="muted">Loading…</p></Page>
  const cards = [['Projects', s.projects, 'projects'], ['Skills', s.skills, 'skills'], ['Experience', s.experience, 'experience'], ['Messages', s.messages, 'messages'], ['Unread messages', s.unread_messages, 'messages']]
  return (
    <Page title="Dashboard">
      <div className="stats">{cards.map(([l, n, p]) => <a key={l} className="card stat" href={'#/admin/' + p}><b>{n}</b><span>{l}</span></a>)}</div>
      <h2>Recent activity</h2>
      {act.length === 0 ? <Empty>No activity yet.</Empty> : <ul className="log">{act.map(a => <li key={a.id}><b>{a.action}</b> {a.entity} {a.detail && <em>“{a.detail}”</em>}<time>{new Date(a.created_at).toLocaleString()}</time></li>)}</ul>}
    </Page>
  )
}

function Messages() {
  const { toast, confirm } = useUi()
  const [d, setD] = useState(null), [q, setQ] = useState(''), [read, setRead] = useState(''), [from, setFrom] = useState(''), [to, setTo] = useState(''), [page, setPage] = useState(1), [sel, setSel] = useState(null), [err, setErr] = useState('')
  const load = useCallback(async () => {
    const p = new URLSearchParams({ page, page_size: 10, q }); if (read) p.set('is_read', read); if (from) p.set('date_from', from); if (to) p.set('date_to', to)
    try { setD(await adm.get('/admin/messages?' + p)); setErr('') } catch (e) { setErr(errText(e)) }
  }, [q, read, from, to, page])
  useEffect(() => { load() }, [load])
  const open = async (m) => { setSel(m); if (!m.is_read) { try { await adm.patch(`/admin/messages/${m.id}`, { is_read: true }); load() } catch { /* ignore */ } } }
  const del = async (m) => { if (await confirm(`Delete the message from ${m.name}?`)) try { await adm.del(`/admin/messages/${m.id}`); setSel(null); toast('Deleted'); load() } catch (e) { toast(errText(e), 'err') } }
  return (
    <Page title="Messages">
      <div className="filters"><input className="search" placeholder="Search name, email, text…" value={q} onChange={e => { setQ(e.target.value); setPage(1) }} aria-label="Search messages" />
        <select value={read} onChange={e => { setRead(e.target.value); setPage(1) }} aria-label="Read status"><option value="">All</option><option value="false">Unread</option><option value="true">Read</option></select>
        <input type="date" value={from} onChange={e => setFrom(e.target.value)} aria-label="From date" /><input type="date" value={to} onChange={e => setTo(e.target.value)} aria-label="To date" /></div>
      {err ? <p className="err">{err}</p> : !d ? <p className="muted">Loading…</p> : d.items.length === 0 ? <Empty>No messages match.</Empty> : (
        <div className="split"><ul className="msgs">{d.items.map(m => <li key={m.id} className={(m.is_read ? '' : 'unread ') + (sel?.id === m.id ? 'on' : '')}><button onClick={() => open(m)}><b>{m.name}</b><span>{m.subject || m.message.slice(0, 60)}</span><time>{new Date(m.created_at).toLocaleDateString()}</time></button></li>)}</ul>
          <div className="card detail">{sel ? <><h3>{sel.subject || '(no subject)'}</h3><p className="muted">{sel.name} · <a href={'mailto:' + sel.email}>{sel.email}</a> · {new Date(sel.created_at).toLocaleString()} · email notification: {sel.email_status}</p><p className="body">{sel.message}</p>
            <div className="row"><a className="b" href={`mailto:${sel.email}?subject=Re: ${encodeURIComponent(sel.subject || '')}`}>Reply</a><button className="b ghost" onClick={async () => { await adm.patch(`/admin/messages/${sel.id}`, { is_read: false }); setSel(null); load() }}>Mark unread</button><button className="b danger" onClick={() => del(sel)}>Delete</button></div></> : <p className="muted">Select a message.</p>}</div></div>)}
      {d && d.total > 10 && <div className="pager"><button className="mini" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button><span>Page {page} of {Math.ceil(d.total / 10)}</span><button className="mini" disabled={page * 10 >= d.total} onClick={() => setPage(page + 1)}>Next</button></div>}
    </Page>
  )
}

function Resume() {
  const { toast, confirm } = useUi(), [has, setHas] = useState(null), [busy, setBusy] = useState(false)
  const check = useCallback(() => api.portfolio().then(b => setHas(!!b.resume_url)).catch(() => setHas(false)), [])
  useEffect(() => { check() }, [check])
  const upload = async (e) => {
    const file = e.target.files[0]; if (!file) return; setBusy(true)
    try { await adm.upload('/admin/resume', file); toast('Resume uploaded'); check() } catch (x) { toast(errText(x), 'err') } finally { setBusy(false); e.target.value = '' }
  }
  return (
    <Page title="Resume"><div className="card">
      <p>{has === null ? 'Checking…' : has ? 'A resume is live. The “Download CV” buttons on your site now point to it.' : 'No resume uploaded. The site falls back to its built-in CV file.'}</p>
      <label className="file">Upload / replace PDF (max 10 MB)<input type="file" accept="application/pdf" onChange={upload} disabled={busy} /></label>
      <div className="row">{has && <a className="b ghost" href={ORIGIN + '/api/v1/resume'} target="_blank" rel="noreferrer">Download current</a>}{has && <button className="b danger" onClick={async () => { if (await confirm('Remove the uploaded resume?')) { try { await adm.del('/admin/resume'); toast('Removed'); check() } catch (x) { toast(errText(x), 'err') } } }}>Remove</button>}</div>
    </div></Page>
  )
}

function Account({ user }) {
  const { toast } = useUi(), [f, setF] = useState({ current_password: '', new_password: '' })
  return (
    <Page title="Account"><div className="card"><p className="muted">{user.email} · role: {user.role}</p>
      <form className="form" onSubmit={async e => { e.preventDefault(); try { await adm.post('/auth/change-password', f); toast('Password changed. Please sign in again.'); await api.logout(); go('login') } catch (x) { toast(errText(x), 'err') } }}>
        <label>Current password<input type="password" required autoComplete="current-password" value={f.current_password} onChange={e => setF({ ...f, current_password: e.target.value })} /></label>
        <label>New password<input type="password" required minLength={12} autoComplete="new-password" value={f.new_password} onChange={e => setF({ ...f, new_password: e.target.value })} /><small>At least 12 characters with upper-case, lower-case and a digit.</small></label>
        <button className="b">Change password</button></form></div></Page>
  )
}

const PROFILE = [{ k: 'full_name', label: 'Full name', t: 'text', req: true }, { k: 'title', label: 'Professional title', t: 'text' }, { k: 'headline', label: 'Hero headline', t: 'text' }, { k: 'tagline', label: 'Hero supporting text', t: 'area' }, { k: 'bio', label: 'Short biography', t: 'area' }, { k: 'location', label: 'Location', t: 'text' }, { k: 'email', label: 'Public email', t: 'text' }, { k: 'phone', label: 'Phone', t: 'text' }, { k: 'show_phone', label: 'Show phone publicly', t: 'bool' }, { k: 'avatar_url', label: 'Profile image URL (leave blank for the default photo)', t: 'text' }]
const ABOUT = [{ k: 'heading', label: 'Section heading', t: 'text' }, { k: 'lead', label: 'Introduction', t: 'area' }, { k: 'paragraphs', label: 'Paragraphs', t: 'lines' }, { k: 'interests', label: 'Interest chips', t: 'tags' }]
const SETTINGS = [{ k: 'seo_title', label: 'SEO title', t: 'text' }, { k: 'meta_description', label: 'Meta description', t: 'area' }, { k: 'og_image_url', label: 'Social sharing image URL', t: 'text' }, { k: 'favicon_url', label: 'Favicon URL', t: 'text' }, { k: 'maintenance_mode', label: 'Maintenance mode (hides the public site)', t: 'bool' }, { k: 'maintenance_message', label: 'Maintenance message', t: 'text' }]

export default function Admin() {
  const [page, setPage] = useState(window.location.hash.replace('#/admin', '').replace(/^\//, ''))
  const [user, setUser] = useState(undefined), [menu, setMenu] = useState(false)
  useEffect(() => { const h = () => { setPage(window.location.hash.replace('#/admin', '').replace(/^\//, '')); setMenu(false) }; window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h) }, [])
  useEffect(() => { const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex,nofollow'; document.head.appendChild(m); document.title = 'Admin'; return () => m.remove() }, [])
  useEffect(() => {
    if (!apiEnabled) return
    if (!session.get()) { setUser(null); return }
    adm.get('/auth/me').then(setUser).catch(() => { session.clear(); setUser(null) })
  }, [])
  if (!apiEnabled) return <div className="adm login"><div className="card"><h1>Backend not configured</h1><p className="muted">Set <code>VITE_API_BASE_URL</code> when building the frontend to enable the admin dashboard.</p></div></div>
  if (user === undefined) return <div className="adm-boot">Loading…</div>
  if (!user) { if (page !== 'login') { go('login'); return null } return <UiProvider><Login onDone={setUser} /></UiProvider> }
  if (page === 'login') { go(''); return null }
  const body = page === '' ? <Dashboard /> : page === 'profile' ? <Single title="Profile" get="/profile" put="/profile" fields={PROFILE} def={{ full_name: '' }} />
    : page === 'about' ? <Single title="About" get="/about" put="/about" fields={ABOUT} def={{ paragraphs: [], interests: [] }} />
      : page === 'settings' ? <Single title="Website settings" get="/settings" put="/admin/settings" fields={SETTINGS} />
        : page === 'messages' ? <Messages /> : page === 'resume' ? <Resume /> : page === 'account' ? <Account user={user} />
          : RES[page] ? <Manager key={page} cfg={RES[page]} /> : <Empty>Page not found.</Empty>
  return (
    <UiProvider><div className="adm shell">
      <aside className={'side' + (menu ? ' open' : '')}><b className="brand">Portfolio admin</b><nav>{NAV.map(([k, l]) => <a key={k} href={'#/admin' + (k ? '/' + k : '')} className={page === k ? 'on' : ''}>{l}</a>)}</nav></aside>
      <div className="main"><header className="top"><button className="mini burger" onClick={() => setMenu(!menu)} aria-label="Menu">☰</button><span className="muted">{user.email}</span><span><a className="mini" href="#home">View site</a> <button className="mini" onClick={async () => { await api.logout(); go('login'); setUser(null) }}>Sign out</button></span></header><main>{body}</main></div>
    </div></UiProvider>
  )
}
