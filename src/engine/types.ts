export type AuditCategory =
  | 'seo'
  | 'social'
  | 'accessibility'
  | 'performance'
  | 'security';

export type AuditSeverity = 'critical' | 'warning' | 'pass';

export type AuditImpact = 'high' | 'medium' | 'low';

export type LetterGrade = 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';

export interface AuditCheck {
  id: string;
  category: AuditCategory;
  title: string;
  severity: AuditSeverity;
  impact: AuditImpact;
  weight: number;
  summary: string;
  details: string;
  count?: number;
  excerpts?: string[];
  fixSnippet?: string;
  recommendation: string;
}

export interface CategoryScore {
  category: AuditCategory;
  score: number;
  grade: LetterGrade;
  passed: number;
  warnings: number;
  critical: number;
  total: number;
}

export interface PreviewMetadata {
  url: string;
  domain: string;
  title: string;
  description: string;
  canonical: string;
  favicon: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogUrl: string;
  ogType: string;
  ogSiteName: string;
  twitterCard: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
}

export interface RuntimePerfMetrics {
  ttfbMs?: number;
  domContentLoadedMs?: number;
  loadEventMs?: number;
  transferSizeKB?: number;
}

export interface PageStats {
  htmlBytes: number;
  domNodes: number;
  wordCount: number;
  imageCount: number;
  linkCount: number;
  scriptCount: number;
  stylesheetCount: number;
  headingCounts: Record<'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6', number>;
}

export interface AuditReport {
  id: string;
  auditedAt: string;
  pageUrl: string;
  fileName?: string;
  overallScore: number;
  overallGrade: LetterGrade;
  categories: Record<AuditCategory, CategoryScore>;
  checks: AuditCheck[];
  quickWins: AuditCheck[];
  preview: PreviewMetadata;
  stats: PageStats;
  runtimePerf?: RuntimePerfMetrics;
  counts: {
    pass: number;
    warning: number;
    critical: number;
    total: number;
  };
}

export interface AgencyBranding {
  agencyName: string;
  agencyWebsite: string;
  agencyEmail: string;
  accentColor: string;
  clientName: string;
  proposalNote: string;
  logoDataUrl?: string;
  hideWatermark: boolean;
}

export interface SiteWideIssue {
  checkId: string;
  title: string;
  category: AuditCategory;
  severity: AuditSeverity;
  impact: AuditImpact;
  affectedPages: number;
  totalPages: number;
}

export interface MultiPageSummary {
  auditedAt: string;
  totalPages: number;
  averageScore: number;
  overallGrade: LetterGrade;
  totalCritical: number;
  totalWarnings: number;
  totalPassed: number;
  lowestScoringPage: AuditReport | null;
  highestScoringPage: AuditReport | null;
  categoryAverages: Record<AuditCategory, number>;
  topSiteWideIssues: SiteWideIssue[];
  reports: AuditReport[];
}
