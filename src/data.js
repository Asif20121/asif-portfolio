export const EMAIL = 'asif.mostofa2014@gmail.com'
export const GITHUB = 'https://github.com/Asif20121'
export const LINKEDIN = 'https://www.linkedin.com/in/asif-mostofa-md-nishat-457189353'
export const base = import.meta.env.BASE_URL

export const skills = [
  { cat: 'Frontend', items: ['HTML', 'CSS', 'JavaScript', 'React'] },
  { cat: 'Backend', items: ['PHP', 'Laravel', 'Python', 'Node.js'] },
  { cat: 'Database', items: ['MySQL', 'SQLite'] },
  { cat: 'Tools', items: ['Git', 'GitHub', 'VS Code'] },
  { cat: 'Exploring', items: ['AI', 'Machine Learning', 'Automation', 'Data Science'] }
]

// No live-demo or repository URLs were provided for individual projects, so none are shown.
// Add `demo` / `repo` fields to any entry below and the buttons will appear automatically.
export const projects = [
  { id: 'bg', variant: 'bg', title: 'AI Background Remover', short: 'AI-powered background removal for images and video.',
    long: 'A Python-based tool that removes backgrounds from images and video using AI models, with a React front end talking to a Flask backend.',
    stack: ['Flask', 'React', 'Python', 'AI Models'] },
  { id: 'doc', variant: 'doc', title: 'AI Document Intelligence System', short: 'Intelligent document processing with OCR and verification.',
    long: 'An AI-focused system for extracting invoice data, cross-verifying business documents and exposing the results through searchable APIs.',
    stack: ['Python', 'OCR', 'REST API', 'Document Processing'] },
  { id: 'erp', variant: 'erp', title: 'ARK ERP / Seafood Costing', short: 'Inventory, costing and procurement management.',
    long: 'A business management application covering inventory, product costing, procurement and operational workflows for a seafood business.',
    stack: ['React', 'Node.js', 'Express', 'SQLite'] },
  { id: 'azmost', variant: 'web', title: 'Azmost IT', short: 'Web development and digital solutions platform.',
    long: 'A web presence for digital solutions and web development services.',
    stack: ['Web Development', 'Digital Solutions'] }
]

export const experience = [
  { when: 'Sep 2022 — Present', title: 'Software Engineer', org: 'TechKnowGram Limited · Dhaka',
    text: 'Full stack software development, building Laravel/PHP business applications and Python-based AI tools such as image and video background removal, alongside inventory, e-commerce and news portal systems.' },
  { when: 'Jan 2022 — May 2022', title: 'Intern — Data Management', org: 'Janata Bank PLC',
    text: 'Four-month internship working on data management and database tasks.' },
  { when: '2022', title: 'BSc, Computer Science & Engineering', org: 'American International University–Bangladesh (AIUB)',
    text: 'Interests: data science, data mining, artificial intelligence and Android development.' }
]
