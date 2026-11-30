export const NAME = 'Asif Mostofa Md. Nishat'
export const TITLE = 'Software Engineer | Full Stack Developer'
export const EMAIL = 'asif.mostofa2014@gmail.com'
export const GITHUB = 'https://github.com/Asif20121'
export const LINKEDIN = 'https://www.linkedin.com/in/asif-mostofa-md-nishat-457189353'
export const LOCATION = 'Mirpur, Dhaka, Bangladesh'
export const SITE = 'https://asif20121.github.io/asif-portfolio/'
export const FORM_ENDPOINT = `https://formsubmit.co/ajax/${EMAIL}`
export const base = import.meta.env.BASE_URL
export const CV = base + 'Asif_Mostofa_Md_Nishat_CV.pdf'

export const filters = [
  ['all', 'All Projects'], ['erp', 'ERP & Business Software'], ['inventory', 'Inventory Management'],
  ['web', 'E-commerce & Web Applications'], ['ai', 'AI & Automation'], ['site', 'Business Websites']
]

export const skillGroups = [
  { cat: 'Programming Languages', icon: 'Code2', items: ['PHP', 'JavaScript', 'Python', 'C++', 'C#'] },
  { cat: 'Frameworks & Libraries', icon: 'Layers', items: ['Laravel', 'Vue.js', 'Flask', '.NET', '.NET Core'] },
  { cat: 'Frontend Development', icon: 'Monitor', items: ['HTML', 'CSS', 'JavaScript', 'Vue.js', 'React (project experience)', 'Responsive Web Design'] },
  { cat: 'Backend Development', icon: 'Server', items: ['PHP', 'Laravel', 'Python', 'Flask', 'Node.js', 'Express.js', 'REST API', 'Web API'] },
  { cat: 'Database Management', icon: 'Database', items: ['MySQL', 'SQLite', 'Database Design', 'Data Management'] },
  { cat: 'ERP & Business Software', icon: 'Boxes', items: ['ERP Development', 'ERP Implementation', 'ERP Software', 'Inventory Management', 'Stock Management', 'Business Applications'] },
  { cat: 'AI & Automation', icon: 'Bot', items: ['AI Development', 'AI Integration', 'AI Image Processing', 'Background Removal', 'Document Processing', 'Automation'] },
  { cat: 'IT Support & Networking', icon: 'Network', items: ['CCTV', 'CCTV Maintenance', 'Cisco'] }
]

// Facts below come from the owner's CV and brief. Only the Document Intelligence entry was checked against source code.
// `mock: true` marks a designed illustrative preview (not a real screenshot); delete it and the preview file once a real screenshot is added.
// Screenshots: drop real images into src/assets/projects/<slug>/ — no code change needed (see src/images.js). `demo` / `repo`: add only verified URLs.
export const projects = [
  { id: 'inventory-management', slug: 'inventory-management', mock: true, icon: 'Package', title: 'Laravel Inventory Management Software', cats: ['erp', 'inventory'], category: 'ERP / Inventory / Business Software',
    short: 'A Laravel-based stock and product management system for centralised business inventory.',
    overview: 'A Laravel-based inventory management application designed to help businesses manage products and stock through a centralised system.',
    stack: ['PHP', 'Laravel'] },
  { id: 'ecommerce', slug: 'ecommerce', mock: true, icon: 'ShoppingCart', title: 'E-commerce Website', cats: ['web'], category: 'E-commerce / Web Application',
    short: 'An online shopping and order management platform built with Laravel.',
    overview: 'An online shopping website providing customers with a digital shopping experience and supporting order management.',
    stack: ['PHP', 'Laravel'] },
  { id: 'grocery-ecommerce', slug: 'grocery-ecommerce', mock: true, icon: 'ShoppingBasket', title: 'Grocery E-commerce Website', cats: ['web'], category: 'Online Grocery / E-commerce',
    short: 'An independent online-grocery project inspired by the grocery shopping experience of Chaldal.',
    overview: 'An independent grocery e-commerce project that explores how an online grocery business can organise products and categories and give customers a convenient shopping experience.',
    note: 'Independent project inspired by Chaldal’s shopping experience. It is not an official Chaldal product and has no affiliation with Chaldal.',
    stack: [] },
  { id: 'background-remover', slug: 'background-remover', mock: true, icon: 'Sparkles', title: 'AI Background Remover (BGR)', cats: ['ai'], category: 'Artificial Intelligence / Image Processing',
    short: 'A Python-based application for removing image and video backgrounds with AI models.',
    overview: 'An AI-powered application for removing image and video backgrounds using machine-learning-based processing.',
    problem: 'Manually cutting subjects out of images and video is slow and repetitive.',
    solution: 'An AI-based pipeline that removes the background automatically, with a React front end and a Flask back end.',
    stack: ['Python', 'Flask', 'React', 'rembg', 'MODNet'] },
  { id: 'document-intelligence', slug: 'document-intelligence', icon: 'ScanText', title: 'AI-Powered Document Intelligence System', cats: ['ai'], category: 'AI / Document Processing / Automation',
    short: 'Upload invoices in PDF, image or spreadsheet form, extract the data, verify it and search it.',
    overview: 'An AI-powered system that processes business documents (PDF, JPG, PNG, TIFF, XLSX, XLS, CSV), extracts invoice data, validates and cross-verifies it, and makes it searchable.',
    problem: 'Business documents arrive in many formats and need accurate, checkable data extraction.',
    solution: 'A pipeline of text-layer parsing and OCR, LLM-assisted extraction with a regex fallback, a grounding check that discards values not found in the source text, rule-based validation, cross-document verification and searchable indexing.',
    features: ['Multi-format upload: PDF, JPG, PNG, TIFF, XLSX, XLS, CSV', 'OCR (Tesseract, OpenCV pre-processing) only for pages without a text layer', 'Structured invoice extraction with source-text grounding', 'Validation and cross-document verification', 'Keyword and embedding-based search', 'REST API with FastAPI, background jobs with Celery and Redis', 'Automated test suite (76 tests in the repository’s recorded results)'],
    stack: ['Python', 'FastAPI', 'Celery', 'Redis', 'Tesseract OCR', 'OpenCV', 'pandas', 'Next.js'],
    status: 'Working prototype. Accuracy has been evaluated on synthetic data only; per-user authentication is not implemented.',
    repo: 'https://github.com/Asif20121/document-intelligence',
    imageNote: 'Screenshots are from the running application, captured locally with the repository’s synthetic test invoices (no real business data).' },
  { id: 'seafood-erp', slug: 'seafood-erp', mock: true, icon: 'Factory', title: 'Seafood ERP & Costing System', cats: ['erp'], category: 'ERP / Seafood Industry / Automation',
    short: 'An automated seafood costing and pricing system for business operations.',
    overview: 'A business application that automates seafood product costing and supports pricing decisions.',
    problem: 'Seafood costing and pricing involve repetitive calculations that are error-prone when done by hand.',
    solution: 'An application that automates the costing and pricing calculations.',
    stack: ['React', 'Vite', 'Node.js', 'Express.js', 'SQLite'],
    status: 'A migration to Python/Flask is planned and is not part of the current implementation.' },
  { id: 'news-portal', slug: 'news-portal', mock: true, icon: 'Newspaper', title: 'Dynamic News Portal', cats: ['web'], category: 'Content Management / Web Development',
    short: 'A dynamic news publishing and content management website built with Laravel.',
    overview: 'A dynamic news publishing website for managing and publishing online news content through a content management system.',
    stack: ['PHP', 'Laravel'] },
  { id: 'azmost-it', slug: 'azmost-it', mock: true, icon: 'Globe', title: 'Azmost IT — Business Website', cats: ['site'], category: 'Business Website / Web Development',
    short: 'A business website providing a professional online presence for digital services.',
    overview: 'A business website project providing a professional online presence for digital business services.',
    stack: ['React', 'Vite'], status: 'A FastAPI back end and PostgreSQL database are planned future development, not current features.',
    demo: 'https://azmostits.com/' }
]

export const experience = [
  { when: '01 Sep 2022 — Present', title: 'Software Engineer', org: 'TechKnowGram Limited · Dhanmondi, Dhaka',
    text: 'Software engineering and digital marketing responsibilities (CMO-related). Work covers software and application development, website development and business software solutions, alongside digital marketing.',
    tags: ['Software Development', 'Digital Marketing'] },
  { when: '16 Jan 2022 — 15 May 2022', title: 'Intern', org: 'Janata Bank Limited',
    text: 'Four-month internship in data management, supporting data analysis and database-related work.', tags: ['Data Management', 'Database'] }
]

export const education = [
  { degree: 'BSc in Computer Science & Engineering', school: 'American International University–Bangladesh (AIUB)', result: 'CGPA 3.07 / 4.00', year: '2022', extra: '4-year programme' },
  { degree: 'Higher Secondary Certificate (HSC) — Science', school: 'Cambrian School and College', result: 'GPA 3.33 / 5.00', year: '2018' },
  { degree: 'Secondary School Certificate (SSC) — Science', school: 'B.C.S.I.R. High School', result: 'GPA 4.06 / 5.00', year: '2015' }
]

export const training = [
  { title: 'Website Design — E-commerce Website', org: 'Creative IT · Uttara, Dhaka', meta: '2023 · 4 months' },
  { title: 'Digital Marketing Course', org: 'Creative IT · Uttara, Dhaka', meta: '2022 · 6 months' },
  { title: 'Professional Qualification: CSE', org: 'American International University–Bangladesh', meta: '26 Sep 2018 — 17 Jul 2022' }
]

// Static fallback copy for profile/about (same text the backend is seeded with). Used when the API is not configured or unreachable.
export const staticProfile = {
  headline: 'Building Smart Software Solutions for Real-World Business Challenges.',
  tagline: 'I develop modern web applications, ERP systems, e-commerce platforms, and AI-powered software solutions.',
  avatar_url: ''
}
export const staticAbout = {
  heading: 'Building digital solutions that solve real business problems.',
  lead: 'I am a Software Engineer with professional experience in software development, full-stack web development, ERP applications, database management, and digital marketing.',
  paragraphs: [
    'I have developed business-oriented software, including inventory management systems, e-commerce websites, content management systems, seafood costing applications, and AI-powered applications. My technical interests include Laravel development, PHP, JavaScript, Python, API integration, database-driven applications, and AI-powered automation.',
    'I enjoy building practical software that helps businesses improve their operations, manage information, automate workflows, and provide better digital experiences.'
  ],
  interests: ['Full Stack Development', 'ERP Software', 'Inventory Systems', 'E-commerce', 'AI Integration', 'Business Automation']
}
