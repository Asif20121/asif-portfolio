# Asif Mostofa Md. Nishat — Portfolio

Vite + React + React Three Fiber + Framer Motion + GSAP + Lenis + Lucide.

## Run
```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build -> dist/
npm run preview
```

## Deploy (GitHub Pages)
Push to `main`, then set **Settings → Pages → Source: GitHub Actions**. `.github/workflows/deploy.yml` does the rest.

## Updating content
Everything lives in `src/data.js`: skills, projects, experience, education, training and links.

### Adding real screenshots (drop-in)
Copy real screenshots (png / jpg / webp, ideally under ~300 KB each) into `src/assets/projects/<slug>/` and rebuild. They appear automatically as the card thumbnail and the gallery in the project detail view, in file-name order (use `1-`, `2-`, `3-` prefixes). No code changes needed.
Slugs: `inventory-management`, `ecommerce`, `grocery-ecommerce`, `background-remover`, `document-intelligence`, `seafood-erp`, `news-portal`, `azmost-it`.
Optional caption: add `imageNote: '…'` to the project in `src/data.js`.

### Adding links / verified details
Add `demo: 'https://…'` or `repo: 'https://…'` to a project and its button appears. Add `features: [...]`, `status`, or `stack` once verified against the code.

### CV
`public/Asif_Mostofa_Md_Nishat_CV.pdf` (replace the file in place to update).
