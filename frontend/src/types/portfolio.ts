export type AvailabilityState = 'available' | 'selective' | 'unavailable';

export interface SiteSettings {
  availabilityStatus: string;
  availabilityState: AvailabilityState;
  resumeDriveUrl: string;
  resumeFileId: string;
  resumeDownloadUrl: string;
  resumePreviewUrl: string;
  resumeVersion: string;
  resumeDownloadsCount: number;
  updatedAt?: string | null;
}

export interface ProjectItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  tagline: string;
  summary: string;
  role: string;
  timeline: string;
  techStack: string[];
  highlights: string[];
  architectureNotes: string;
  impactMetrics: string[];
  imageUrl: string;
  liveUrl?: string;
  repoUrl?: string;
  displayOrder: number;
  featured: boolean;
  isPublished: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export type InquiryType =
  | 'Full-Time Role'
  | 'Freelance / Consulting'
  | 'Technical Collaboration'
  | 'General Inquiry';

export type InquiryStatus = 'New' | 'Contacted' | 'Closed';

export interface ContactMessage {
  id: string;
  senderName: string;
  senderEmail: string;
  inquiryType: InquiryType;
  message: string;
  status: InquiryStatus;
  createdAt: string;
  updatedAt?: string | null;
}

export interface SkillGroup {
  id: string;
  title: string;
  subtitle: string;
  skills: {
    name: string;
    detail: string;
  }[];
}

export interface TimelineEntry {
  id: string;
  period: string;
  role: string;
  organization: string;
  location: string;
  type: 'Experience' | 'Education';
  summary: string;
  deliverables: string[];
}

export type DataSourceMode = 'backend' | 'firestore' | 'fallback';

export interface PortfolioPayload {
  settings: SiteSettings;
  projects: ProjectItem[];
  source: DataSourceMode;
}
