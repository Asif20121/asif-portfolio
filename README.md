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

### Adding real screenshots
Put images in `public/projects/<slug>/` and list the file names in that project's `images: []` array (first = card thumbnail, rest = gallery).
Screenshots wanted:
- `inventory-management/`: dashboard, product management, inventory list, stock management, reports/transaction history
- `ecommerce/`: homepage, product listing, product details, cart, admin dashboard
- `grocery-ecommerce/`: homepage, categories, product listing, cart/checkout
- `background-remover/`: dashboard, genuine before/after
- `document-intelligence/`: upload screen, extraction result, search
- `seafood-erp/`: costing interface, product management
- `news-portal/`, `azmost-it/`: homepage, admin (if any)

### Adding links / verified details
Add `demo: 'https://…'` or `repo: 'https://…'` to a project and its button appears. Add `features: [...]`, `status`, or `stack` once verified against the code.

### CV
`public/Asif_Mostofa_Md_Nishat_CV.pdf` (replace the file in place to update).
