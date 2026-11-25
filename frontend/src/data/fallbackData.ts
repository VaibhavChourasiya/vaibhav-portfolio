import type {
  ContactMessage,
  ProjectItem,
  SiteSettings,
  SkillGroup,
  TimelineEntry,
} from '../types/portfolio';

export const HERO_WORKSPACE_IMAGE = '/src/assets/images/hero_engineering_workspace_1795206700284.jpg';

export const FALLBACK_SITE_SETTINGS: SiteSettings = {
  availabilityStatus: 'Available for Full-Stack Developer & IT/MIS Roles',
  availabilityState: 'available',
  resumeDriveUrl: '',
  resumeFileId: '',
  resumeDownloadUrl: '',
  resumePreviewUrl: '',
  resumeVersion: 'v2026.2',
  resumeDownloadsCount: 48,
  updatedAt: '2026-11-18T09:30:00.000Z',
};

export const FALLBACK_PROJECTS: ProjectItem[] = [
  {
    id: 'buildcore-cms',
    title: 'BuildCore CMS',
    slug: 'buildcore-cms',
    category: 'Enterprise ERP',
    tagline:
      '15-module construction office management & ERP platform with FIFO inventory, procurement, contractor billing, and automated MIS reporting.',
    summary:
      'Architected an end-to-end construction operations ERP replacing scattered spreadsheets with a unified, role-governed web application. BuildCore CMS coordinates purchase requisitions, Goods Received Notes (GRN), site-level FIFO material consumption, contractor running bills, and executive PDF/Excel MIS report generation across concurrent project sites.',
    role: 'Lead Full-Stack Engineer',
    timeline: '2026',
    techStack: [
      'React',
      'TypeScript',
      'Vite',
      'Tailwind CSS',
      'Node.js',
      'Express',
      'MySQL',
      'PDFKit',
      'ExcelJS',
    ],
    highlights: [
      'Designed 15 interconnected operational modules spanning procurement, vendor management, GRN verification, store ledger, and site consumption.',
      'Engineered an exact FIFO (First-In, First-Out) inventory valuation engine in MySQL + Express to track material batch costing across multiple active job sites.',
      'Built contractor payment workflows with milestone approvals, retention deductions, and audit trails protected by granular Role-Based Access Control (RBAC).',
      'Automated boardroom-ready PDF vouchers and multi-sheet Excel MIS workbooks via PDFKit and ExcelJS, cutting manual reconciliation time drastically.',
    ],
    architectureNotes:
      'Normalized relational MySQL schema enforcing transactional consistency across purchase orders, GRN stock-in entries, and FIFO consumption ledgers. The Node.js + Express API validates role permissions per module and streams generated PDFKit/ExcelJS binaries directly to authorized managers.',
    impactMetrics: [
      '15 Integrated ERP Modules',
      'Real-Time FIFO Batch Valuation',
      'Automated PDF & Excel MIS Exports',
      'Granular Multi-Role RBAC',
    ],
    imageUrl: '/src/assets/images/project_buildcore_cms_1795206701152.jpg',
    liveUrl: '',
    repoUrl: '',
    displayOrder: 1,
    featured: true,
    isPublished: true,
    createdAt: '2026-06-15T10:00:00.000Z',
    updatedAt: '2026-10-12T14:20:00.000Z',
  },
  {
    id: 'chourasiya-pan-bhandar',
    title: 'Chourasiya Pan Bhandar',
    slug: 'chourasiya-pan-bhandar',
    category: 'E-Commerce',
    tagline:
      'Multi-platform e-commerce ecosystem across web, desktop, and mobile featuring dedicated Customer, Seller, and Admin portals.',
    summary:
      'Engineered a scalable commerce platform modernizing specialty retail operations with synchronized inventory, role-separated operational portals, and responsive checkout experiences. Powered by Next.js and Supabase PostgreSQL with row-level data isolation across storefront buyers, merchant fulfillment staff, and platform administrators.',
    role: 'Full-Stack Architect',
    timeline: '2026',
    techStack: ['Next.js', 'Supabase', 'PostgreSQL', 'Tailwind CSS', 'Shadcn UI', 'TypeScript'],
    highlights: [
      'Built three purpose-built portals — Customer Storefront, Seller Order & Stock Desk, and Admin Governance Console — sharing a unified PostgreSQL data layer.',
      'Delivered seamless responsive layouts optimized for web browsers, desktop counter workstations, and mobile ordering workflows.',
      'Implemented PostgreSQL schema constraints and Supabase authentication to govern catalog pricing, order fulfillment transitions, and merchant permissions.',
      'Crafted an accessible, high-contrast UI component system with Tailwind CSS and Shadcn UI for rapid SKU browsing and order status tracking.',
    ],
    architectureNotes:
      'Next.js App Router frontend backed by Supabase PostgreSQL and Auth. Role-scoped routes separate buyer cart/order sessions from seller fulfillment queues and administrative catalog controls, keeping pricing and revenue ledgers consistent across all client form factors.',
    impactMetrics: [
      '3 Role-Separated Portals',
      'Web, Desktop & Mobile Support',
      'Unified PostgreSQL Catalog & Orders',
      'Real-Time Order Fulfillment Tracking',
    ],
    imageUrl: '/src/assets/images/project_chourasiya_pan_bhandar_1795206699073.jpg',
    liveUrl: '',
    repoUrl: '',
    displayOrder: 2,
    featured: true,
    isPublished: true,
    createdAt: '2026-08-20T11:30:00.000Z',
    updatedAt: '2026-11-05T16:45:00.000Z',
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: 'fullstack',
    title: 'Full-Stack Development',
    subtitle: 'End-to-end production web applications, REST APIs, and modular UI engineering.',
    skills: [
      { name: 'React & Next.js', detail: 'SPA architecture, App Router, modular component systems' },
      { name: 'TypeScript & JavaScript', detail: 'Strict domain modeling across client and API layers' },
      { name: 'Node.js & Express', detail: 'REST services, RBAC middleware, authentication flows' },
      { name: 'Vite & Tailwind CSS', detail: 'Fast build tooling, responsive design systems, Shadcn UI' },
    ],
  },
  {
    id: 'databases',
    title: 'Databases & Cloud',
    subtitle: 'Relational ERP schemas, transactional integrity, and managed cloud deployments.',
    skills: [
      { name: 'MySQL & PostgreSQL', detail: 'Normalized schemas, FIFO inventory ledgers, indexed queries' },
      { name: 'Firebase & Firestore', detail: 'Auth, security rules, Hosting, Admin SDK integration' },
      { name: 'Supabase', detail: 'Managed Postgres, Auth policies, multi-portal state sync' },
      { name: 'Cloud Deployment', detail: 'Firebase Hosting, Render Node services, CI/CD env governance' },
    ],
  },
  {
    id: 'mis-automation',
    title: 'MIS, Data & Automation',
    subtitle: 'Executive operational reporting, spreadsheet engineering, and automated document pipelines.',
    skills: [
      { name: 'MS Excel (Advanced MIS)', detail: 'Financial reconciliations, dynamic models, operational trackers' },
      { name: 'Power BI', detail: 'KPI dashboards, procurement & consumption trend analytics' },
      { name: 'PDFKit', detail: 'Programmatic vouchers, contractor invoices, formatted PDF reports' },
      { name: 'ExcelJS', detail: 'Automated multi-sheet workbook generation from live SQL data' },
    ],
  },
];

export const TIMELINE_ENTRIES: TimelineEntry[] = [
  {
    id: 'oasis-infobyte',
    period: 'Oct 2026',
    role: 'Web Development Intern',
    organization: 'Oasis Infobyte',
    location: 'Remote',
    type: 'Experience',
    summary:
      'Delivered responsive full-stack web interfaces and interactive frontend modules with clean component architecture and reliable API integration.',
    deliverables: [
      'Engineered reusable UI modules with semantic HTML, modern CSS/Tailwind, and modular JavaScript/TypeScript.',
      'Collaborated on feature delivery milestones, code reviews, and responsive cross-device verification.',
    ],
  },
  {
    id: 'sukoon-group',
    period: 'Feb 2026 – Aug 2026',
    role: 'IT & MIS Management Trainee',
    organization: 'Sukoon Group',
    location: 'On-site',
    type: 'Experience',
    summary:
      'Bridged operational reporting and internal software engineering — automating management information pipelines, procurement/inventory tracking, and IT systems.',
    deliverables: [
      'Built structured MIS reporting workflows in MS Excel and Power BI for leadership visibility into project spend and material flow.',
      'Translated real construction-office operational bottlenecks into automated digital workflows, RBAC processes, and PDF/Excel report exports.',
    ],
  },
  {
    id: 'btech-mechanical',
    period: '2021',
    role: 'B.Tech in Mechanical Engineering',
    organization: 'Bachelor of Technology',
    location: 'India',
    type: 'Education',
    summary:
      'Built a strong analytical foundation in systems modeling, engineering mathematics, process optimization, and industrial operations.',
    deliverables: [
      'Applied structured engineering problem-solving and quantitative rigor directly to enterprise ERP design and MIS data systems.',
    ],
  },
];

export const FALLBACK_INQUIRIES: ContactMessage[] = [
  {
    id: 'preview-msg-1',
    senderName: 'Ananya Deshmukh',
    senderEmail: 'ananya.deshmukh@example.com',
    inquiryType: 'Full-Time Role',
    message:
      'Hi Vaibhav, we reviewed BuildCore CMS and your MIS automation work. We are hiring a Full-Stack Engineer for our internal operations ERP team and would love to schedule an intro call.',
    status: 'New',
    createdAt: '2026-11-19T11:20:00.000Z',
  },
  {
    id: 'preview-msg-2',
    senderName: 'Rohan Kulkarni',
    senderEmail: 'rohan.k@example.com',
    inquiryType: 'Freelance / Consulting',
    message:
      'Looking for an engineer experienced with Node.js, MySQL, and ExcelJS/PDFKit reporting to modernize our warehouse GRN and inventory reconciliation workflow.',
    status: 'Contacted',
    createdAt: '2026-11-15T15:45:00.000Z',
  },
];
