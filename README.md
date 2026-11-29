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

### Contact form
The form posts to [FormSubmit](https://formsubmit.co) (`FORM_ENDPOINT` in `src/data.js`) and emails each message to asif.mostofa2014@gmail.com.
**One-time activation:** after publishing, send one test message from the live site. FormSubmit emails an activation link to that address — click it once, and all later messages arrive directly in your inbox. Check Spam if you don't see it.

### Illustrative previews
Projects marked `mock: true` in `src/data.js` use designed UI mockups (tagged "Illustrative preview" on the site), not real screenshots. To replace one: delete its `1-preview.jpg` in `src/assets/projects/<slug>/`, add your real screenshots, and remove `mock: true`.
