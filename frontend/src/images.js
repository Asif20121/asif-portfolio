// Drop real screenshots into src/assets/projects/<project-slug>/ (png, jpg, webp). They are picked up automatically,
// optimised/hashed by Vite and shown in file-name order (use 1-, 2-, 3- prefixes to control the order).
const files = import.meta.glob('./assets/projects/*/*.{png,jpg,jpeg,webp}', { eager: true, query: '?url', import: 'default' })
export const shots = {}
Object.entries(files).sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true })).forEach(([path, url]) => {
  const slug = path.split('/')[3]; (shots[slug] ||= []).push(url)
})
