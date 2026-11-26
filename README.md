# Asif Mostofa — Portfolio (v2)

Vite + React + React Three Fiber + Framer Motion + GSAP + Lenis + Lucide.

## Run locally
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build -> dist/
npm run preview  # serve the production build
```

## Deploy to GitHub Pages
1. Push to `main`.
2. Repo **Settings → Pages → Source: GitHub Actions**.
3. `.github/workflows/deploy.yml` builds and publishes automatically. (`base: './'` works under `/asif-portfolio/`.)

## Edit content
- `src/data.js` — skills, projects, experience, email/social links. Add `demo` / `repo` URLs to a project and its buttons appear.
- `public/profile.jpg`, `public/Asif_Mostofa_CV.pdf` — photo and downloadable CV.
- Replace the concept visuals with real screenshots by adding images in `public/` and swapping `<Visual>` in `src/App.jsx`.

The 3D hero falls back to a CSS gradient orb on devices without WebGL, with ≤2 CPU cores, or with "reduce motion" enabled.
