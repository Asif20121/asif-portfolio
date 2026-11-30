import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import * as D from '../data.js'
import { api, apiEnabled, ORIGIN } from '../services/api.js'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const fmt = (iso) => { const [y, m, d] = iso.split('-'); return `${d} ${MONTHS[+m - 1]} ${y}` }
const link = (list, name) => list.find(s => s.platform.toLowerCase() === name)?.url

export const staticData = {
  source: 'static', NAME: D.NAME, TITLE: D.TITLE, EMAIL: D.EMAIL, GITHUB: D.GITHUB, LINKEDIN: D.LINKEDIN, LOCATION: D.LOCATION, CV: D.CV,
  profile: D.staticProfile, about: D.staticAbout, filters: D.filters, skillGroups: D.skillGroups, projects: D.projects,
  experience: D.experience, education: D.education, training: D.training, testimonials: [], settings: {}
}

// Convert the API bundle into the exact shapes the existing components already render.
export function fromApi(b) {
  const p = b.profile, links = b.social_links || []
  return {
    source: 'api',
    NAME: p?.full_name || D.NAME, TITLE: p?.title || D.TITLE, EMAIL: p?.email || D.EMAIL, LOCATION: p?.location || D.LOCATION,
    GITHUB: link(links, 'github') || D.GITHUB, LINKEDIN: link(links, 'linkedin') || D.LINKEDIN,
    CV: b.resume_url ? ORIGIN + b.resume_url : D.CV,
    profile: { headline: p?.headline || '', tagline: p?.tagline || '', avatar_url: p?.avatar_url || '' },
    about: b.about || { heading: '', lead: '', paragraphs: [], interests: [] },
    filters: [['all', 'All Projects'], ...(b.project_categories || []).map(c => [c.key, c.label])],
    skillGroups: b.skill_groups || [],
    projects: (b.projects || []).map(x => ({
      id: x.slug, slug: x.slug, icon: x.icon, title: x.title, cats: x.categories, category: x.category_label, short: x.short, overview: x.overview,
      problem: x.problem, solution: x.solution, status: x.status, note: x.note, features: x.features?.length ? x.features : undefined,
      stack: x.technologies, repo: x.repo_url || undefined, demo: x.demo_url || undefined, mock: x.is_mock, imageNote: x.image_note, apiImages: x.images
    })),
    experience: (b.experience || []).map(e => ({
      when: `${fmt(e.start_date)} — ${e.is_current || !e.end_date ? 'Present' : fmt(e.end_date)}`, title: e.title,
      org: e.organization + (e.location ? ' · ' + e.location : ''), text: e.description, tags: e.tags || []
    })),
    education: (b.education || []).map(e => ({ degree: e.degree, school: e.institution, result: e.result, year: e.year, extra: e.details })),
    training: (b.certifications || []).map(c => ({ title: c.title, org: c.issuer + (c.location ? ' · ' + c.location : ''), meta: c.issued_label })),
    testimonials: b.testimonials || [], settings: b.settings || {}
  }
}

const Ctx = createContext(staticData)
export const usePortfolio = () => useContext(Ctx)

export function PortfolioProvider({ children }) {
  const [data, setData] = useState(staticData)
  useEffect(() => {
    if (!apiEnabled) return
    let live = true
    api.portfolio().then(b => { if (live) setData(fromApi(b)) }).catch(() => { /* keep static content: site must never break */ })
    return () => { live = false }
  }, [])
  useEffect(() => {
    const s = data.settings || {}
    if (s.seo_title) document.title = s.seo_title
    if (s.meta_description) document.querySelector('meta[name="description"]')?.setAttribute('content', s.meta_description)
  }, [data])
  return <Ctx.Provider value={useMemo(() => data, [data])}>{children}</Ctx.Provider>
}
