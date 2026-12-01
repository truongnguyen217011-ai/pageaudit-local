import {
  AuditCategory,
  AuditCheck,
  AuditImpact,
  AuditReport,
  AuditSeverity,
  CategoryScore,
  LetterGrade,
  MultiPageSummary,
  PageStats,
  PreviewMetadata,
  RuntimePerfMetrics,
  SiteWideIssue,
} from './types';

const CATEGORY_WEIGHTS: Record<AuditCategory, number> = {
  seo: 0.3,
  accessibility: 0.25,
  performance: 0.2,
  social: 0.15,
  security: 0.1,
};

const ALL_CATEGORIES: AuditCategory[] = [
  'seo',
  'social',
  'accessibility',
  'performance',
  'security',
];

export function computeGrade(score: number): LetterGrade {
  if (score >= 95) return 'A+';
  if (score >= 88) return 'A';
  if (score >= 76) return 'B';
  if (score >= 62) return 'C';
  if (score >= 45) return 'D';
  return 'F';
}

function truncate(str: string, max = 140): string {
  const cleaned = str.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= max) return cleaned;
  return `${cleaned.slice(0, max - 1)}…`;
}

function elementExcerpt(el: Element, max = 130): string {
  const html = el.outerHTML || el.tagName.toLowerCase();
  return truncate(html, max);
}

function getMetaContent(doc: Document, selector: string): string {
  const el = doc.querySelector(selector);
  return el?.getAttribute('content')?.trim() || '';
}

function extractCommentUrlMarker(html: string): string {
  const match = html.match(/<!--\s*PAGEAUDIT_URL:\s*([^\s>]+)\s*-->/i);
  const candidate = match ? match[1].trim() : '';
  return /^(https?|file):\/\//i.test(candidate) ? candidate : '';
}

const MAX_REASONABLE_TIMING_MS = 300_000; // 5 minutes
const MAX_REASONABLE_TRANSFER_KB = 500_000; // 500 MB

function validateTimingMs(val: unknown): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  if (val < 0 || val > MAX_REASONABLE_TIMING_MS) return undefined;
  return Math.round(val);
}

function validateTransferKB(val: unknown): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  if (val < 0 || val > MAX_REASONABLE_TRANSFER_KB) return undefined;
  return Math.round(val * 10) / 10;
}

/**
 * Strictly parses an optional `<!-- PAGEAUDIT_PERF: {...} -->` bookmarklet comment.
 * Only accepts finite, non-negative, bounded numeric metrics; silently ignores malformed
 * or untrusted payloads.
 */
export function parseRuntimePerfMarker(html: string): RuntimePerfMetrics | undefined {
  const match = html.match(/<!--\s*PAGEAUDIT_PERF:\s*(\{[\s\S]*?\})\s*-->/i);
  if (!match) return undefined;
  try {
    const parsed: unknown = JSON.parse(match[1]);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return undefined;
    }
    const obj = parsed as Record<string, unknown>;
    const ttfbMs = validateTimingMs(obj.ttfbMs);
    const domContentLoadedMs = validateTimingMs(obj.domContentLoadedMs);
    const loadEventMs = validateTimingMs(obj.loadEventMs);
    const transferSizeKB = validateTransferKB(obj.transferSizeKB);

    const result: RuntimePerfMetrics = {};
    if (ttfbMs !== undefined) result.ttfbMs = ttfbMs;
    if (domContentLoadedMs !== undefined) result.domContentLoadedMs = domContentLoadedMs;
    if (loadEventMs !== undefined) result.loadEventMs = loadEventMs;
    if (transferSizeKB !== undefined) result.transferSizeKB = transferSizeKB;

    return Object.keys(result).length > 0 ? result : undefined;
  } catch {
    return undefined;
  }
}

function formatMs(ms: number): string {
  if (ms >= 1000) {
    return `${(ms / 1000).toFixed(2)}s (${ms.toLocaleString()} ms)`;
  }
  return `${ms.toLocaleString()} ms`;
}

function safeDomainFromUrl(url: string): string {
  if (!url) return 'example.com';
  try {
    const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    return new URL(normalized).hostname;
  } catch {
    return 'example.com';
  }
}

function computeVisibleWordCount(doc: Document): number {
  const body = doc.body;
  if (!body) return 0;
  const clone = body.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('script, style, noscript, template, svg').forEach((node) => node.remove());
  const text = (clone.textContent || '').replace(/\s+/g, ' ').trim();
  if (!text) return 0;
  return text.split(' ').filter((w) => /[a-zA-Z0-9\u00C0-\u024F\u1E00-\u1EFF]/.test(w)).length;
}

function computeByteSize(str: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str).length;
  }
  return str.length;
}

function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function hasAccessibleName(el: Element, doc: Document): boolean {
  const ariaLabel = el.getAttribute('aria-label')?.trim();
  if (ariaLabel) return true;

  const ariaLabelledBy = el.getAttribute('aria-labelledby')?.trim();
  if (ariaLabelledBy) {
    const ids = ariaLabelledBy.split(/\s+/);
    const hasText = ids.some((id) => {
      const ref = doc.getElementById(id);
      return Boolean(ref?.textContent?.trim());
    });
    if (hasText) return true;
  }

  const title = el.getAttribute('title')?.trim();
  if (title) return true;

  const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
  if (text.length > 0) return true;

  const hasImgWithAlt = Array.from(el.querySelectorAll('img[alt]')).some(
    (img) => (img.getAttribute('alt') || '').trim().length > 0
  );
  if (hasImgWithAlt) return true;

  const hasSvgTitle = Array.from(el.querySelectorAll('svg title')).some(
    (svgTitle) => (svgTitle.textContent || '').trim().length > 0
  );
  if (hasSvgTitle) return true;

  return false;
}

function hasFormControlLabel(el: Element, doc: Document): boolean {
  if (el.getAttribute('aria-label')?.trim()) return true;

  const ariaLabelledBy = el.getAttribute('aria-labelledby')?.trim();
  if (ariaLabelledBy) {
    const ids = ariaLabelledBy.split(/\s+/);
    const hasText = ids.some((id) => {
      const ref = doc.getElementById(id);
      return Boolean(ref?.textContent?.trim());
    });
    if (hasText) return true;
  }

  if (el.getAttribute('title')?.trim()) return true;

  // Wrapped inside <label>
  if (el.closest('label')) {
    const labelText = (el.closest('label')?.textContent || '').trim();
    if (labelText.length > 0) return true;
  }

  // Associated <label for="id">
  const id = el.getAttribute('id')?.trim();
  if (id) {
    const labels = Array.from(doc.querySelectorAll('label[for]'));
    const match = labels.find((lbl) => lbl.getAttribute('for')?.trim() === id);
    if (match && (match.textContent || '').trim().length > 0) {
      return true;
    }
  }

  return false;
}

function severityScoreMultiplier(severity: AuditSeverity): number {
  if (severity === 'pass') return 1;
  if (severity === 'warning') return 0.45;
  return 0;
}

function impactPriority(impact: AuditImpact): number {
  if (impact === 'high') return 3;
  if (impact === 'medium') return 2;
  return 1;
}

function severityPriority(severity: AuditSeverity): number {
  if (severity === 'critical') return 3;
  if (severity === 'warning') return 2;
  return 1;
}

/**
 * Pure, 100% client-side HTML/DOM audit engine executing 37 checks across 5 pillars:
 * Technical SEO (10), Social & OpenGraph (7), Accessibility / WCAG 2.1 (7),
 * Performance Hygiene & Runtime Timing (7), and Security & Trust Hygiene (6).
 */
export function auditHtml(
  rawHtml: string,
  explicitPageUrl?: string,
  fileName?: string
): AuditReport {
  const html = rawHtml || '';
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  const markerUrl = extractCommentUrlMarker(html);
  const runtimePerf = parseRuntimePerfMarker(html);
  const canonicalHref =
    doc.querySelector('link[rel="canonical" i]')?.getAttribute('href')?.trim() || '';
  const ogUrl = getMetaContent(doc, 'meta[property="og:url" i]');
  const resolvedUrl = (explicitPageUrl || '').trim() || markerUrl || canonicalHref || ogUrl || '';
  const domain = safeDomainFromUrl(resolvedUrl);

  const checks: AuditCheck[] = [];

  // =========================================================================
  // PILLAR 1: TECHNICAL SEO (10 CHECKS)
  // =========================================================================

  // 1. <title> present & ideal length (30–60 chars)
  const titleEl =
    doc.querySelector('head title') ||
    Array.from(doc.querySelectorAll('title')).find((el) => !el.closest('svg')) ||
    null;
  const titleText = (titleEl?.textContent || '').replace(/\s+/g, ' ').trim();
  if (!titleText) {
    checks.push({
      id: 'seo-title',
      category: 'seo',
      title: 'Page <title> Tag',
      severity: 'critical',
      impact: 'high',
      weight: 14,
      summary: 'Missing <title> tag.',
      details:
        'Search engines use the <title> tag as the primary clickable headline in search results. Without it, CTR and rankings suffer dramatically.',
      recommendation: 'Add a unique, keyword-focused <title> between 30 and 60 characters inside <head>.',
      fixSnippet: `<title>Primary Keyword — Brand Name (30–60 chars)</title>`,
    });
  } else if (titleText.length < 30 || titleText.length > 60) {
    const tooShort = titleText.length < 30;
    checks.push({
      id: 'seo-title',
      category: 'seo',
      title: 'Page <title> Tag',
      severity: 'warning',
      impact: 'medium',
      weight: 14,
      summary: tooShort
        ? `Title is too short (${titleText.length} chars; ideal 30–60).`
        : `Title is too long (${titleText.length} chars; ideal 30–60) and may truncate in Google SERPs.`,
      details: `Current title: "${truncate(titleText, 90)}"`,
      excerpts: [titleText],
      recommendation: 'Adjust the title length to 30–60 characters so it displays cleanly without truncation.',
      fixSnippet: `<title>${truncate(titleText, 55)}</title>`,
    });
  } else {
    checks.push({
      id: 'seo-title',
      category: 'seo',
      title: 'Page <title> Tag',
      severity: 'pass',
      impact: 'high',
      weight: 14,
      summary: `Optimal title length (${titleText.length} characters).`,
      details: `Detected: "${titleText}"`,
      recommendation: 'Keep titles unique across every page on your site.',
    });
  }

  // 2. <meta name="description"> present & ideal length (120–160 chars)
  const metaDesc = getMetaContent(doc, 'meta[name="description" i]');
  if (!metaDesc) {
    checks.push({
      id: 'seo-meta-description',
      category: 'seo',
      title: 'Meta Description',
      severity: 'critical',
      impact: 'high',
      weight: 12,
      summary: 'Missing <meta name="description"> tag.',
      details:
        'Without a meta description, Google pulls random text fragments from your page, lowering click-through rate in search results.',
      recommendation: 'Write a compelling 120–160 character meta description with a clear value proposition.',
      fixSnippet: `<meta name="description" content="Describe your page's core value proposition clearly in 120 to 160 characters to maximize clicks from Google search results." />`,
    });
  } else if (metaDesc.length < 120 || metaDesc.length > 160) {
    const tooShort = metaDesc.length < 120;
    checks.push({
      id: 'seo-meta-description',
      category: 'seo',
      title: 'Meta Description',
      severity: 'warning',
      impact: 'medium',
      weight: 12,
      summary: tooShort
        ? `Meta description is short (${metaDesc.length} chars; ideal 120–160).`
        : `Meta description is long (${metaDesc.length} chars; ideal 120–160) and may be cut off.`,
      details: `Current description: "${truncate(metaDesc, 175)}"`,
      excerpts: [metaDesc],
      recommendation: 'Aim for 120–160 characters for complete visibility across desktop and mobile SERPs.',
      fixSnippet: `<meta name="description" content="${truncate(metaDesc, 155)}" />`,
    });
  } else {
    checks.push({
      id: 'seo-meta-description',
      category: 'seo',
      title: 'Meta Description',
      severity: 'pass',
      impact: 'high',
      weight: 12,
      summary: `Optimal meta description length (${metaDesc.length} characters).`,
      details: `Detected: "${metaDesc}"`,
      recommendation: 'Include a clear CTA and target keyword naturally.',
    });
  }

  // 3. <link rel="canonical">
  if (!canonicalHref) {
    checks.push({
      id: 'seo-canonical',
      category: 'seo',
      title: 'Canonical URL Tag',
      severity: 'warning',
      impact: 'medium',
      weight: 9,
      summary: 'Missing <link rel="canonical"> tag.',
      details:
        'Canonical URLs prevent duplicate-content dilution from UTM parameters, trailing slashes, or www/non-www variants.',
      recommendation: 'Add a self-referencing absolute canonical link inside <head>.',
      fixSnippet: `<link rel="canonical" href="${resolvedUrl || `https://${domain}/`}" />`,
    });
  } else if (!/^https?:\/\//i.test(canonicalHref)) {
    checks.push({
      id: 'seo-canonical',
      category: 'seo',
      title: 'Canonical URL Tag',
      severity: 'warning',
      impact: 'medium',
      weight: 9,
      summary: `Canonical URL is relative ("${canonicalHref}").`,
      details: 'Google strongly recommends absolute URLs (including https://) in canonical link tags.',
      excerpts: [`<link rel="canonical" href="${canonicalHref}">`],
      recommendation: 'Use a full absolute HTTPS URL for the canonical href.',
      fixSnippet: `<link rel="canonical" href="https://${domain}${canonicalHref.startsWith('/') ? '' : '/'}${canonicalHref}" />`,
    });
  } else {
    checks.push({
      id: 'seo-canonical',
      category: 'seo',
      title: 'Canonical URL Tag',
      severity: 'pass',
      impact: 'medium',
      weight: 9,
      summary: 'Valid absolute canonical URL detected.',
      details: `Canonical: ${canonicalHref}`,
      recommendation: 'Ensure the canonical URL returns HTTP 200 and matches the preferred URL.',
    });
  }

  // 4. Single <h1> present
  const h1Elements = Array.from(doc.querySelectorAll('h1'));
  const nonEmptyH1s = h1Elements.filter((el) => (el.textContent || '').trim().length > 0);
  if (nonEmptyH1s.length === 0) {
    checks.push({
      id: 'seo-single-h1',
      category: 'seo',
      title: 'Primary <h1> Heading',
      severity: 'critical',
      impact: 'high',
      weight: 11,
      summary: 'No non-empty <h1> heading found on the page.',
      details:
        'A clear <h1> defines the main topic for search engines and screen-reader users.',
      recommendation: 'Add a single descriptive <h1> heading near the top of <main>.',
      fixSnippet: `<h1>Clear, Keyword-Rich Main Page Headline</h1>`,
    });
  } else if (nonEmptyH1s.length > 1) {
    checks.push({
      id: 'seo-single-h1',
      category: 'seo',
      title: 'Primary <h1> Heading',
      severity: 'warning',
      impact: 'medium',
      weight: 11,
      summary: `Found ${nonEmptyH1s.length} <h1> headings (recommended: exactly 1).`,
      details: 'Multiple <h1> headings dilute topical hierarchy. Convert secondary headings to <h2>.',
      count: nonEmptyH1s.length,
      excerpts: nonEmptyH1s.slice(0, 5).map((el) => elementExcerpt(el)),
      recommendation: 'Keep only one main <h1> and demote secondary section titles to <h2>.',
      fixSnippet: `<h1>Main Page Title</h1>\n<h2>Secondary Section Title</h2>`,
    });
  } else {
    checks.push({
      id: 'seo-single-h1',
      category: 'seo',
      title: 'Primary <h1> Heading',
      severity: 'pass',
      impact: 'high',
      weight: 11,
      summary: 'Exactly one clear <h1> heading detected.',
      details: `H1: "${truncate(nonEmptyH1s[0].textContent || '', 90)}"`,
      recommendation: 'Keep one focused <h1> per page.',
    });
  }

  // 5. Heading hierarchy without skipped levels (e.g. h1 -> h3)
  const allHeadings = Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6'));
  const skippedTransitions: string[] = [];
  let prevLevel = 0;
  for (const h of allHeadings) {
    const level = Number(h.tagName.slice(1));
    if (prevLevel > 0 && level > prevLevel + 1) {
      skippedTransitions.push(
        `H${prevLevel} → H${level}: "${truncate(h.textContent || '(empty)', 50)}"`
      );
    }
    prevLevel = level;
  }
  if (allHeadings.length === 0) {
    checks.push({
      id: 'seo-heading-hierarchy',
      category: 'seo',
      title: 'Heading Hierarchy (H1–H6)',
      severity: 'warning',
      impact: 'medium',
      weight: 8,
      summary: 'No heading tags (H1–H6) detected.',
      details: 'Structured headings help both users and crawlers scan content hierarchy.',
      recommendation: 'Organize sections logically using <h1>, <h2>, and <h3>.',
      fixSnippet: `<h1>Page Topic</h1>\n<h2>Key Feature</h2>\n<h3>Feature Detail</h3>`,
    });
  } else if (skippedTransitions.length > 0) {
    checks.push({
      id: 'seo-heading-hierarchy',
      category: 'seo',
      title: 'Heading Hierarchy (H1–H6)',
      severity: 'warning',
      impact: 'medium',
      weight: 8,
      summary: `Found ${skippedTransitions.length} skipped heading level jump${skippedTransitions.length > 1 ? 's' : ''}.`,
      details:
        'Skipping heading levels (e.g., jumping directly from <h1> to <h3>) disrupts document outline semantics and screen-reader navigation.',
      count: skippedTransitions.length,
      excerpts: skippedTransitions.slice(0, 6),
      recommendation: 'Use sequential heading levels (H1 → H2 → H3) and style visual size with CSS instead.',
      fixSnippet: `<!-- Instead of jumping H1 -> H3, use H2 with utility classes -->\n<h2 class="text-lg font-semibold">Section Subheading</h2>`,
    });
  } else {
    checks.push({
      id: 'seo-heading-hierarchy',
      category: 'seo',
      title: 'Heading Hierarchy (H1–H6)',
      severity: 'pass',
      impact: 'medium',
      weight: 8,
      summary: `Clean sequential outline across ${allHeadings.length} headings.`,
      details: 'No skipped heading levels detected.',
      recommendation: 'Maintain sequential heading nesting when adding new sections.',
    });
  }

  // 6. <meta name="viewport">
  const viewportContent = getMetaContent(doc, 'meta[name="viewport" i]');
  if (!viewportContent) {
    checks.push({
      id: 'seo-viewport',
      category: 'seo',
      title: 'Mobile Viewport Meta Tag',
      severity: 'critical',
      impact: 'high',
      weight: 10,
      summary: 'Missing <meta name="viewport"> tag.',
      details:
        'Google uses mobile-first indexing. Missing a viewport tag breaks responsive layouts on smartphones.',
      recommendation: 'Add the standard responsive viewport meta tag inside <head>.',
      fixSnippet: `<meta name="viewport" content="width=device-width, initial-scale=1.0" />`,
    });
  } else if (/user-scalable\s*=\s*(no|0)/i.test(viewportContent) || /maximum-scale\s*=\s*1(\.0)?(\D|$)/i.test(viewportContent)) {
    checks.push({
      id: 'seo-viewport',
      category: 'seo',
      title: 'Mobile Viewport Meta Tag',
      severity: 'warning',
      impact: 'medium',
      weight: 10,
      summary: 'Viewport tag disables pinch-to-zoom.',
      details: `Current viewport: "${viewportContent}". Disabling zoom violates WCAG accessibility guidelines.`,
      excerpts: [`<meta name="viewport" content="${viewportContent}">`],
      recommendation: 'Remove user-scalable=no and restrictive maximum-scale values.',
      fixSnippet: `<meta name="viewport" content="width=device-width, initial-scale=1.0" />`,
    });
  } else {
    checks.push({
      id: 'seo-viewport',
      category: 'seo',
      title: 'Mobile Viewport Meta Tag',
      severity: 'pass',
      impact: 'high',
      weight: 10,
      summary: 'Responsive mobile viewport configured.',
      details: `Content: "${viewportContent}"`,
      recommendation: 'Keep zoom unlocked for mobile accessibility.',
    });
  }

  // 7. <meta name="robots"> not accidentally noindex
  const robotsContent = getMetaContent(doc, 'meta[name="robots" i]');
  const googlebotContent = getMetaContent(doc, 'meta[name="googlebot" i]');
  const combinedRobots = `${robotsContent} ${googlebotContent}`.trim();
  if (/\bnoindex\b/i.test(combinedRobots)) {
    checks.push({
      id: 'seo-robots',
      category: 'seo',
      title: 'Indexability (Robots Meta)',
      severity: 'critical',
      impact: 'high',
      weight: 12,
      summary: 'Page contains "noindex" directive — blocked from Google Search!',
      details: `Detected robots meta: "${combinedRobots}". If this is a live marketing/landing page, it will be completely de-indexed.`,
      excerpts: [`<meta name="robots" content="${combinedRobots}">`],
      recommendation: 'Remove "noindex" before launch unless this page is intentionally private.',
      fixSnippet: `<meta name="robots" content="index, follow" />`,
    });
  } else {
    checks.push({
      id: 'seo-robots',
      category: 'seo',
      title: 'Indexability (Robots Meta)',
      severity: 'pass',
      impact: 'high',
      weight: 12,
      summary: 'Page is indexable (no "noindex" directive found).',
      details: combinedRobots
        ? `Robots directive: "${combinedRobots}"`
        : 'Default browser/crawler indexability applies (index, follow).',
      recommendation: 'Verify robots.txt also permits crawling of public pages.',
    });
  }

  // 8. Image alt SEO coverage
  const allImages = Array.from(doc.querySelectorAll('img'));
  const imgsWithDescriptiveAlt = allImages.filter(
    (img) => (img.getAttribute('alt') || '').trim().length > 0
  );
  const imgsMissingAltAttr = allImages.filter((img) => !img.hasAttribute('alt'));
  if (allImages.length === 0) {
    checks.push({
      id: 'seo-image-alt-seo',
      category: 'seo',
      title: 'Image SEO Alt Coverage',
      severity: 'pass',
      impact: 'low',
      weight: 7,
      summary: 'No <img> elements found to audit.',
      details: 'If you add visuals later, ensure every informative image has a descriptive alt attribute.',
      recommendation: 'Use concise, descriptive alt text for visual assets.',
    });
  } else {
    const coveragePct = Math.round((imgsWithDescriptiveAlt.length / allImages.length) * 100);
    if (imgsMissingAltAttr.length > 0) {
      checks.push({
        id: 'seo-image-alt-seo',
        category: 'seo',
        title: 'Image SEO Alt Coverage',
        severity: imgsMissingAltAttr.length >= 3 ? 'critical' : 'warning',
        impact: 'medium',
        weight: 7,
        summary: `${imgsMissingAltAttr.length} of ${allImages.length} images have no alt attribute (${coveragePct}% descriptive coverage).`,
        details: 'Alt text provides search engines with image context and enables Google Image Search discovery.',
        count: imgsMissingAltAttr.length,
        excerpts: imgsMissingAltAttr.slice(0, 5).map((img) => elementExcerpt(img)),
        recommendation: 'Add descriptive alt text to content images (and alt="" to purely decorative icons).',
        fixSnippet: `<img src="/images/product.webp" alt="Clear description of what the image shows" width="800" height="500" />`,
      });
    } else if (coveragePct < 50 && allImages.length >= 3) {
      checks.push({
        id: 'seo-image-alt-seo',
        category: 'seo',
        title: 'Image SEO Alt Coverage',
        severity: 'warning',
        impact: 'low',
        weight: 7,
        summary: `Only ${coveragePct}% of images have non-empty descriptive alt text.`,
        details: 'Many images use empty alt="". Make sure informative product/hero photos include descriptive keywords.',
        recommendation: 'Review images with empty alt="" and describe non-decorative visuals.',
      });
    } else {
      checks.push({
        id: 'seo-image-alt-seo',
        category: 'seo',
        title: 'Image SEO Alt Coverage',
        severity: 'pass',
        impact: 'medium',
        weight: 7,
        summary: `Strong image alt coverage (${imgsWithDescriptiveAlt.length}/${allImages.length} descriptive, 0 missing alt attributes).`,
        details: 'All images declare alt attributes appropriately.',
        recommendation: 'Keep alt descriptions concise (under 125 characters).',
      });
    }
  }

  // 9. JSON-LD Structured Data (application/ld+json)
  const jsonLdScripts = Array.from(doc.querySelectorAll('script[type="application/ld+json" i]'));
  if (jsonLdScripts.length === 0) {
    checks.push({
      id: 'seo-structured-data',
      category: 'seo',
      title: 'Structured Data (JSON-LD)',
      severity: 'warning',
      impact: 'medium',
      weight: 9,
      summary: 'No JSON-LD structured data (<script type="application/ld+json">) found.',
      details:
        'Schema.org JSON-LD unlocks rich snippets (FAQs, ratings, organization branding, local business hours) in Google Search.',
      recommendation: 'Add valid Schema.org JSON-LD matching your page type (Organization, LocalBusiness, Product, or Article).',
      fixSnippet: `<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "WebSite",\n  "name": "${titleText || 'Your Brand'}",\n  "url": "${resolvedUrl || `https://${domain}/`}"\n}\n</script>`,
    });
  } else {
    const invalidJsonBlocks: string[] = [];
    const schemaTypes: string[] = [];
    for (const s of jsonLdScripts) {
      const content = (s.textContent || '').trim();
      try {
        const parsed: unknown = JSON.parse(content);
        if (!parsed || typeof parsed !== 'object') {
          invalidJsonBlocks.push(truncate(content || '(empty script)', 90));
          continue;
        }
        const nodes = Array.isArray(parsed) ? parsed : [parsed];
        for (const item of nodes) {
          if (!item || typeof item !== 'object') continue;
          const record = item as Record<string, unknown>;
          if (typeof record['@type'] === 'string') {
            schemaTypes.push(record['@type']);
          } else if (Array.isArray(record['@graph'])) {
            for (const node of record['@graph']) {
              if (
                node &&
                typeof node === 'object' &&
                typeof (node as Record<string, unknown>)['@type'] === 'string'
              ) {
                schemaTypes.push(String((node as Record<string, unknown>)['@type']));
              }
            }
          }
        }
      } catch {
        invalidJsonBlocks.push(truncate(content || '(empty script)', 90));
      }
    }

    if (invalidJsonBlocks.length > 0) {
      checks.push({
        id: 'seo-structured-data',
        category: 'seo',
        title: 'Structured Data (JSON-LD)',
        severity: 'critical',
        impact: 'high',
        weight: 9,
        summary: `${invalidJsonBlocks.length} JSON-LD block(s) contain invalid JSON syntax.`,
        details: 'Malformed JSON-LD is ignored by Google Search and fails Rich Results tests.',
        count: invalidJsonBlocks.length,
        excerpts: invalidJsonBlocks,
        recommendation: 'Fix trailing commas or quoting errors in your JSON-LD script block.',
        fixSnippet: `<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "Organization",\n  "name": "Brand Name",\n  "url": "https://${domain}/"\n}\n</script>`,
      });
    } else {
      checks.push({
        id: 'seo-structured-data',
        category: 'seo',
        title: 'Structured Data (JSON-LD)',
        severity: 'pass',
        impact: 'medium',
        weight: 9,
        summary: `Valid JSON-LD detected (${jsonLdScripts.length} block${jsonLdScripts.length > 1 ? 's' : ''}${schemaTypes.length ? `: ${schemaTypes.slice(0, 3).join(', ')}` : ''}).`,
        details: 'Structured data parses cleanly as valid JSON.',
        recommendation: 'Test with Google Rich Results Test after major template updates.',
      });
    }
  }

  // 10. Word count / Thin content check
  const wordCount = computeVisibleWordCount(doc);
  if (wordCount < 100) {
    checks.push({
      id: 'seo-word-count',
      category: 'seo',
      title: 'Content Depth (Word Count)',
      severity: 'critical',
      impact: 'medium',
      weight: 8,
      summary: `Very thin content detected (${wordCount} words).`,
      details:
        'Pages with under 100 visible words struggle to rank organically or may be client-side rendered without SSR/prerendering.',
      recommendation: 'Expand copy to at least 300+ helpful words or ensure server-side/static HTML rendering.',
      fixSnippet: `<section>\n  <h2>Why Choose Our Solution</h2>\n  <p>Provide clear, helpful copy explaining benefits, pricing, and FAQs directly in HTML.</p>\n</section>`,
    });
  } else if (wordCount < 250) {
    checks.push({
      id: 'seo-word-count',
      category: 'seo',
      title: 'Content Depth (Word Count)',
      severity: 'warning',
      impact: 'low',
      weight: 8,
      summary: `Light page copy (${wordCount} words; aim for 250+ words for SEO landing pages).`,
      details: 'Adding structured FAQs, use cases, or proof points improves semantic relevance.',
      recommendation: 'Consider expanding helpful page copy above 250–300 words.',
    });
  } else {
    checks.push({
      id: 'seo-word-count',
      category: 'seo',
      title: 'Content Depth (Word Count)',
      severity: 'pass',
      impact: 'medium',
      weight: 8,
      summary: `Healthy content volume (${wordCount} visible words).`,
      details: 'Sufficient visible HTML text for search crawlers to understand page intent.',
      recommendation: 'Keep copy scannable with clear subheadings and bullet points.',
    });
  }

  // =========================================================================
  // PILLAR 2: SOCIAL & OPENGRAPH (7 CHECKS)
  // =========================================================================

  const ogTitle = getMetaContent(doc, 'meta[property="og:title" i]');
  const ogDescription = getMetaContent(doc, 'meta[property="og:description" i]');
  const ogImage = getMetaContent(doc, 'meta[property="og:image" i]');
  const ogType = getMetaContent(doc, 'meta[property="og:type" i]');
  const ogSiteName = getMetaContent(doc, 'meta[property="og:site_name" i]');
  const twitterCard =
    getMetaContent(doc, 'meta[name="twitter:card" i]') ||
    getMetaContent(doc, 'meta[property="twitter:card" i]');
  const twitterTitle =
    getMetaContent(doc, 'meta[name="twitter:title" i]') ||
    getMetaContent(doc, 'meta[property="twitter:title" i]');
  const twitterDescription =
    getMetaContent(doc, 'meta[name="twitter:description" i]') ||
    getMetaContent(doc, 'meta[property="twitter:description" i]');
  const twitterImage =
    getMetaContent(doc, 'meta[name="twitter:image" i]') ||
    getMetaContent(doc, 'meta[property="twitter:image" i]');

  // 11. og:title
  if (!ogTitle) {
    checks.push({
      id: 'social-og-title',
      category: 'social',
      title: 'OpenGraph Title (og:title)',
      severity: 'warning',
      impact: 'medium',
      weight: 16,
      summary: 'Missing og:title meta tag.',
      details: 'Facebook, LinkedIn, Slack, and Discord rely on og:title when generating link previews.',
      recommendation: 'Add a compelling og:title under 65 characters.',
      fixSnippet: `<meta property="og:title" content="${titleText || 'Your Compelling Share Headline'}" />`,
    });
  } else {
    checks.push({
      id: 'social-og-title',
      category: 'social',
      title: 'OpenGraph Title (og:title)',
      severity: 'pass',
      impact: 'medium',
      weight: 16,
      summary: `og:title configured (${ogTitle.length} chars).`,
      details: `"${truncate(ogTitle, 90)}"`,
      recommendation: 'Keep og:title concise and tailored for social feeds.',
    });
  }

  // 12. og:description
  if (!ogDescription) {
    checks.push({
      id: 'social-og-description',
      category: 'social',
      title: 'OpenGraph Description (og:description)',
      severity: 'warning',
      impact: 'medium',
      weight: 14,
      summary: 'Missing og:description meta tag.',
      details: 'Social link previews look sparse or pull messy body text without og:description.',
      recommendation: 'Add an engaging 1–2 sentence og:description.',
      fixSnippet: `<meta property="og:description" content="${metaDesc || 'Concise summary that encourages clicks when shared on LinkedIn, Facebook, or Slack.'}" />`,
    });
  } else {
    checks.push({
      id: 'social-og-description',
      category: 'social',
      title: 'OpenGraph Description (og:description)',
      severity: 'pass',
      impact: 'medium',
      weight: 14,
      summary: `og:description configured (${ogDescription.length} chars).`,
      details: `"${truncate(ogDescription, 140)}"`,
      recommendation: 'Keep under ~160 characters so it avoids clipping on LinkedIn/Slack.',
    });
  }

  // 13. og:image
  if (!ogImage) {
    checks.push({
      id: 'social-og-image',
      category: 'social',
      title: 'OpenGraph Share Image (og:image)',
      severity: 'critical',
      impact: 'high',
      weight: 22,
      summary: 'Missing og:image — links shared on Slack, LinkedIn & Facebook show no thumbnail!',
      details:
        'A branded 1200×630px og:image is the single highest-impact factor for social click-through rate.',
      recommendation: 'Add an absolute HTTPS 1200×630px image URL via og:image.',
      fixSnippet: `<meta property="og:image" content="https://${domain}/og-cover.png" />\n<meta property="og:image:width" content="1200" />\n<meta property="og:image:height" content="630" />`,
    });
  } else if (!/^https?:\/\//i.test(ogImage) && !ogImage.startsWith('data:image/')) {
    checks.push({
      id: 'social-og-image',
      category: 'social',
      title: 'OpenGraph Share Image (og:image)',
      severity: 'warning',
      impact: 'high',
      weight: 22,
      summary: `og:image uses a relative path ("${ogImage}").`,
      details: 'Most social scrapers (Facebook, X, WhatsApp) fail to render relative og:image URLs.',
      excerpts: [`<meta property="og:image" content="${ogImage}">`],
      recommendation: 'Change og:image to a full absolute https:// URL.',
      fixSnippet: `<meta property="og:image" content="https://${domain}${ogImage.startsWith('/') ? '' : '/'}${ogImage}" />`,
    });
  } else {
    checks.push({
      id: 'social-og-image',
      category: 'social',
      title: 'OpenGraph Share Image (og:image)',
      severity: 'pass',
      impact: 'high',
      weight: 22,
      summary: 'Absolute og:image URL configured.',
      details: `Image URL: ${truncate(ogImage, 110)}`,
      recommendation: 'Ensure image dimensions are 1200×630px and under 1 MB for instant loading.',
    });
  }

  // 14. og:url
  if (!ogUrl) {
    checks.push({
      id: 'social-og-url',
      category: 'social',
      title: 'OpenGraph URL (og:url)',
      severity: 'warning',
      impact: 'low',
      weight: 10,
      summary: 'Missing og:url meta tag.',
      details: 'og:url consolidates social share counts and prevents duplicate link cards.',
      recommendation: 'Set og:url to match your canonical page URL.',
      fixSnippet: `<meta property="og:url" content="${canonicalHref || resolvedUrl || `https://${domain}/`}" />`,
    });
  } else {
    checks.push({
      id: 'social-og-url',
      category: 'social',
      title: 'OpenGraph URL (og:url)',
      severity: 'pass',
      impact: 'low',
      weight: 10,
      summary: 'og:url tag present.',
      details: `URL: ${ogUrl}`,
      recommendation: 'Keep og:url aligned with <link rel="canonical">.',
    });
  }

  // 15. og:type
  if (!ogType) {
    checks.push({
      id: 'social-og-type',
      category: 'social',
      title: 'OpenGraph Type (og:type)',
      severity: 'warning',
      impact: 'low',
      weight: 10,
      summary: 'Missing og:type meta tag.',
      details: 'Declaring og:type ("website" or "article") helps platforms render the right card format.',
      recommendation: 'Add <meta property="og:type" content="website" /> (or "article" for blog posts).',
      fixSnippet: `<meta property="og:type" content="website" />`,
    });
  } else {
    checks.push({
      id: 'social-og-type',
      category: 'social',
      title: 'OpenGraph Type (og:type)',
      severity: 'pass',
      impact: 'low',
      weight: 10,
      summary: `og:type set to "${ogType}".`,
      details: 'Social crawlers know how to classify this page.',
      recommendation: 'Use "article" on blog posts and "website" on landing pages.',
    });
  }

  // 16. twitter:card
  if (!twitterCard) {
    checks.push({
      id: 'social-twitter-card',
      category: 'social',
      title: 'X / Twitter Card Type (twitter:card)',
      severity: 'warning',
      impact: 'medium',
      weight: 14,
      summary: 'Missing twitter:card meta tag.',
      details: 'Without twitter:card, links posted on X render as plain text instead of a rich visual card.',
      recommendation: 'Add twitter:card set to "summary_large_image" for high-visibility feed cards.',
      fixSnippet: `<meta name="twitter:card" content="summary_large_image" />`,
    });
  } else {
    checks.push({
      id: 'social-twitter-card',
      category: 'social',
      title: 'X / Twitter Card Type (twitter:card)',
      severity: 'pass',
      impact: 'medium',
      weight: 14,
      summary: `twitter:card configured ("${twitterCard}").`,
      details: 'X/Twitter will render a rich preview card.',
      recommendation: 'Use "summary_large_image" for marketing and blog pages.',
    });
  }

  // 17. twitter:image
  if (!twitterImage && !ogImage) {
    checks.push({
      id: 'social-twitter-image',
      category: 'social',
      title: 'X / Twitter Image (twitter:image)',
      severity: 'warning',
      impact: 'medium',
      weight: 14,
      summary: 'Missing twitter:image (and no og:image fallback).',
      details: 'Shares on X will have no preview thumbnail, sharply reducing engagement.',
      recommendation: 'Add an explicit twitter:image tag pointing to a 1200×628px image.',
      fixSnippet: `<meta name="twitter:image" content="https://${domain}/og-cover.png" />`,
    });
  } else if (!twitterImage && ogImage) {
    checks.push({
      id: 'social-twitter-image',
      category: 'social',
      title: 'X / Twitter Image (twitter:image)',
      severity: 'warning',
      impact: 'low',
      weight: 14,
      summary: 'Missing explicit twitter:image (falling back to og:image).',
      details: 'While X often falls back to og:image, setting twitter:image explicitly prevents occasional card failures.',
      recommendation: 'Declare <meta name="twitter:image"> explicitly alongside og:image.',
      fixSnippet: `<meta name="twitter:image" content="${ogImage}" />`,
    });
  } else {
    checks.push({
      id: 'social-twitter-image',
      category: 'social',
      title: 'X / Twitter Image (twitter:image)',
      severity: 'pass',
      impact: 'medium',
      weight: 14,
      summary: 'Explicit twitter:image configured.',
      details: `Image URL: ${truncate(twitterImage, 110)}`,
      recommendation: 'Verify aspect ratio (2:1 or 1.91:1) renders cleanly in X Card preview.',
    });
  }

  // =========================================================================
  // PILLAR 3: ACCESSIBILITY / WCAG 2.1 (7 CHECKS)
  // =========================================================================

  // 18. <html lang="...">
  const htmlLang = doc.documentElement?.getAttribute('lang')?.trim() || '';
  if (!htmlLang) {
    checks.push({
      id: 'a11y-html-lang',
      category: 'accessibility',
      title: 'Document Language (<html lang>)',
      severity: 'critical',
      impact: 'high',
      weight: 16,
      summary: 'Missing lang attribute on <html> element (WCAG 3.1.1).',
      details:
        'Screen readers require <html lang="..."> to select the right pronunciation voice and rules.',
      recommendation: 'Add a valid BCP 47 language code to your root <html> tag.',
      fixSnippet: `<html lang="en">`,
    });
  } else {
    checks.push({
      id: 'a11y-html-lang',
      category: 'accessibility',
      title: 'Document Language (<html lang>)',
      severity: 'pass',
      impact: 'high',
      weight: 16,
      summary: `Valid language attribute detected (lang="${htmlLang}").`,
      details: 'Meets WCAG 2.1 Success Criterion 3.1.1 (Language of Page).',
      recommendation: 'Update lang on localized pages (e.g., "vi", "fr", "es").',
    });
  }

  // 19. Images missing alt attribute (WCAG 1.1.1)
  if (imgsMissingAltAttr.length > 0) {
    checks.push({
      id: 'a11y-img-alt',
      category: 'accessibility',
      title: 'Image Alternative Text (WCAG 1.1.1)',
      severity: 'critical',
      impact: 'high',
      weight: 20,
      summary: `${imgsMissingAltAttr.length} image${imgsMissingAltAttr.length > 1 ? 's are' : ' is'} missing the alt attribute.`,
      details:
        'Screen readers read raw filenames when the alt attribute is omitted. Every <img> must have alt="description" or alt="" if purely decorative.',
      count: imgsMissingAltAttr.length,
      excerpts: imgsMissingAltAttr.slice(0, 6).map((img) => elementExcerpt(img)),
      recommendation: 'Add meaningful alt text to informative images, or alt="" to decorative graphics.',
      fixSnippet: `<!-- Informative image -->\n<img src="team.jpg" alt="Founders reviewing analytics dashboard" />\n<!-- Decorative icon -->\n<img src="sparkle.svg" alt="" aria-hidden="true" />`,
    });
  } else {
    checks.push({
      id: 'a11y-img-alt',
      category: 'accessibility',
      title: 'Image Alternative Text (WCAG 1.1.1)',
      severity: 'pass',
      impact: 'high',
      weight: 20,
      summary:
        allImages.length > 0
          ? `All ${allImages.length} images include an alt attribute.`
          : 'No <img> elements missing alt attributes.',
      details: 'Meets WCAG 2.1 Success Criterion 1.1.1 (Non-text Content).',
      recommendation: 'Keep alt attributes updated whenever imagery changes.',
    });
  }

  // 20. Form inputs missing <label> / aria-label (WCAG 1.3.1 / 3.3.2)
  const formControls = Array.from(doc.querySelectorAll('input, select, textarea')).filter((el) => {
    if (el.tagName.toLowerCase() === 'input') {
      const type = (el.getAttribute('type') || 'text').toLowerCase();
      if (['hidden', 'submit', 'button', 'reset', 'image'].includes(type)) {
        return false;
      }
    }
    return true;
  });
  const unlabeledControls = formControls.filter((el) => !hasFormControlLabel(el, doc));
  if (unlabeledControls.length > 0) {
    checks.push({
      id: 'a11y-form-labels',
      category: 'accessibility',
      title: 'Form Input Labels (WCAG 3.3.2)',
      severity: 'critical',
      impact: 'high',
      weight: 18,
      summary: `${unlabeledControls.length} form field${unlabeledControls.length > 1 ? 's lack' : ' lacks'} an accessible label.`,
      details:
        'Placeholder text alone disappears on focus and is not a valid WCAG label. Screen-reader users cannot identify unlabeled inputs.',
      count: unlabeledControls.length,
      excerpts: unlabeledControls.slice(0, 5).map((el) => elementExcerpt(el)),
      recommendation: 'Connect a visible <label for="..."> or add aria-label to every input, select, and textarea.',
      fixSnippet: `<label for="client-email">Work Email</label>\n<input id="client-email" type="email" name="email" autocomplete="email" />`,
    });
  } else {
    checks.push({
      id: 'a11y-form-labels',
      category: 'accessibility',
      title: 'Form Input Labels (WCAG 3.3.2)',
      severity: 'pass',
      impact: 'high',
      weight: 18,
      summary:
        formControls.length > 0
          ? `All ${formControls.length} form inputs have accessible labels.`
          : 'No unlabeled form controls detected.',
      details: 'Meets WCAG 2.1 form labeling requirements.',
      recommendation: 'Always prefer visible <label> elements over placeholders.',
    });
  }

  // 21. Empty links (<a> with no accessible text)
  const allLinks = Array.from(doc.querySelectorAll('a[href]'));
  const emptyLinks = allLinks.filter((a) => !hasAccessibleName(a, doc));
  if (emptyLinks.length > 0) {
    checks.push({
      id: 'a11y-empty-links',
      category: 'accessibility',
      title: 'Descriptive Link Names (WCAG 2.4.4)',
      severity: 'critical',
      impact: 'high',
      weight: 14,
      summary: `${emptyLinks.length} link${emptyLinks.length > 1 ? 's have' : ' has'} no accessible text or aria-label.`,
      details:
        'Icon-only links without aria-label are announced simply as "link" by assistive technologies.',
      count: emptyLinks.length,
      excerpts: emptyLinks.slice(0, 5).map((el) => elementExcerpt(el)),
      recommendation: 'Add visible text or an explicit aria-label describing the link destination.',
      fixSnippet: `<a href="https://twitter.com/brand" aria-label="Follow us on X (Twitter)">\n  <svg aria-hidden="true">...</svg>\n</a>`,
    });
  } else {
    checks.push({
      id: 'a11y-empty-links',
      category: 'accessibility',
      title: 'Descriptive Link Names (WCAG 2.4.4)',
      severity: 'pass',
      impact: 'high',
      weight: 14,
      summary: `All ${allLinks.length} links have accessible names.`,
      details: 'No empty or icon-only unlabeled links detected.',
      recommendation: 'Avoid vague link text like "click here" or "read more".',
    });
  }

  // 22. Empty buttons (<button> with no text & no aria-label)
  const allButtons = Array.from(doc.querySelectorAll('button'));
  const emptyButtons = allButtons.filter((btn) => !hasAccessibleName(btn, doc));
  if (emptyButtons.length > 0) {
    checks.push({
      id: 'a11y-empty-buttons',
      category: 'accessibility',
      title: 'Accessible Button Names (WCAG 4.1.2)',
      severity: 'critical',
      impact: 'high',
      weight: 14,
      summary: `${emptyButtons.length} button${emptyButtons.length > 1 ? 's have' : ' has'} no accessible name.`,
      details:
        'Icon-only buttons (menu toggles, close buttons, search icons) must declare aria-label so keyboard and screen-reader users know their action.',
      count: emptyButtons.length,
      excerpts: emptyButtons.slice(0, 5).map((el) => elementExcerpt(el)),
      recommendation: 'Add aria-label or <span class="sr-only">...</span> inside icon-only buttons.',
      fixSnippet: `<button type="button" aria-label="Open navigation menu">\n  <svg aria-hidden="true">...</svg>\n</button>`,
    });
  } else {
    checks.push({
      id: 'a11y-empty-buttons',
      category: 'accessibility',
      title: 'Accessible Button Names (WCAG 4.1.2)',
      severity: 'pass',
      impact: 'high',
      weight: 14,
      summary:
        allButtons.length > 0
          ? `All ${allButtons.length} buttons have accessible names.`
          : 'No empty buttons found.',
      details: 'Every <button> has a clear accessible name.',
      recommendation: 'Remember to specify type="button" for non-submit buttons.',
    });
  }

  // 23. Positive tabindex anti-pattern
  const positiveTabindexEls = Array.from(doc.querySelectorAll('[tabindex]')).filter((el) => {
    const val = Number(el.getAttribute('tabindex'));
    return !Number.isNaN(val) && val > 0;
  });
  if (positiveTabindexEls.length > 0) {
    checks.push({
      id: 'a11y-positive-tabindex',
      category: 'accessibility',
      title: 'Keyboard Focus Order (No Positive tabindex)',
      severity: 'warning',
      impact: 'medium',
      weight: 8,
      summary: `Found ${positiveTabindexEls.length} element${positiveTabindexEls.length > 1 ? 's' : ''} with tabindex > 0.`,
      details:
        'Positive tabindex values hijack natural DOM keyboard navigation order and disorient keyboard users.',
      count: positiveTabindexEls.length,
      excerpts: positiveTabindexEls.slice(0, 5).map((el) => elementExcerpt(el)),
      recommendation: 'Use tabindex="0" or restructure DOM order instead of positive tabindex values.',
      fixSnippet: `<!-- Use natural DOM order with tabindex="0" when needed -->\n<div role="button" tabindex="0">Interactive Control</div>`,
    });
  } else {
    checks.push({
      id: 'a11y-positive-tabindex',
      category: 'accessibility',
      title: 'Keyboard Focus Order (No Positive tabindex)',
      severity: 'pass',
      impact: 'medium',
      weight: 8,
      summary: 'No positive tabindex anti-patterns found.',
      details: 'Keyboard tabbing follows natural document flow.',
      recommendation: 'Preserve natural focus order and visible :focus-visible outlines.',
    });
  }

  // 24. Semantic <main> landmark
  const hasMain = Boolean(doc.querySelector('main, [role="main"]'));
  const hasHeaderOrNav = Boolean(doc.querySelector('header, nav, [role="banner"], [role="navigation"]'));
  if (!hasMain) {
    checks.push({
      id: 'a11y-landmarks',
      category: 'accessibility',
      title: 'Semantic Landmarks (<main>)',
      severity: 'warning',
      impact: 'medium',
      weight: 10,
      summary: 'Missing <main> landmark region.',
      details:
        'Assistive technology users rely on <main> to skip past repetitive navigation directly to primary page content.',
      recommendation: 'Wrap your primary page content inside a semantic <main> tag (and use <header>, <nav>, <footer>).',
      fixSnippet: `<header><nav aria-label="Main navigation">...</nav></header>\n<main id="content">\n  <h1>Primary Page Content</h1>\n</main>\n<footer>...</footer>`,
    });
  } else if (!hasHeaderOrNav) {
    checks.push({
      id: 'a11y-landmarks',
      category: 'accessibility',
      title: 'Semantic Landmarks (<main>)',
      severity: 'warning',
      impact: 'low',
      weight: 10,
      summary: '<main> present, but missing <header> or <nav> landmark.',
      details: 'Adding <header>, <nav>, and <footer> improves document landmark navigation.',
      recommendation: 'Wrap top navigation in <header> and <nav> elements.',
    });
  } else {
    checks.push({
      id: 'a11y-landmarks',
      category: 'accessibility',
      title: 'Semantic Landmarks (<main>)',
      severity: 'pass',
      impact: 'medium',
      weight: 10,
      summary: 'Semantic <main> and header/navigation landmarks detected.',
      details: 'Screen readers can navigate sections cleanly via landmark shortcuts.',
      recommendation: 'Consider adding a "Skip to main content" link at the very top of <body>.',
    });
  }

  // =========================================================================
  // PILLAR 4: PERFORMANCE HYGIENE (6 CHECKS)
  // =========================================================================

  // 25. Render-blocking <script> in <head> without async/defer/module
  const headScripts = Array.from(doc.querySelectorAll('head script[src]'));
  const blockingScripts = headScripts.filter((s) => {
    const type = (s.getAttribute('type') || '').toLowerCase();
    if (type === 'module' || type === 'importmap' || type === 'application/ld+json') {
      return false;
    }
    return !s.hasAttribute('async') && !s.hasAttribute('defer');
  });
  if (blockingScripts.length > 0) {
    checks.push({
      id: 'perf-render-blocking-scripts',
      category: 'performance',
      title: 'Render-Blocking Scripts in <head>',
      severity: blockingScripts.length >= 2 ? 'critical' : 'warning',
      impact: 'high',
      weight: 24,
      summary: `${blockingScripts.length} render-blocking <script> tag${blockingScripts.length > 1 ? 's' : ''} inside <head>.`,
      details:
        'Synchronous <script src="..."> elements in <head> pause HTML parsing and delay First Contentful Paint (FCP) and Largest Contentful Paint (LCP).',
      count: blockingScripts.length,
      excerpts: blockingScripts.slice(0, 5).map((s) => elementExcerpt(s)),
      recommendation: 'Add defer (or async for independent analytics) to external scripts in <head>.',
      fixSnippet: `<script src="/assets/app.js" defer></script>`,
    });
  } else {
    checks.push({
      id: 'perf-render-blocking-scripts',
      category: 'performance',
      title: 'Render-Blocking Scripts in <head>',
      severity: 'pass',
      impact: 'high',
      weight: 24,
      summary: 'Zero render-blocking scripts in <head>.',
      details: 'All head scripts use defer, async, type="module", or are placed at the end of <body>.',
      recommendation: 'Continue deferring non-critical JavaScript bundles.',
    });
  }

  // 26. Images missing width/height (CLS risk)
  const imgsMissingDimensions = allImages.filter(
    (img) => !img.getAttribute('width')?.trim() || !img.getAttribute('height')?.trim()
  );
  if (imgsMissingDimensions.length > 0) {
    checks.push({
      id: 'perf-img-dimensions',
      category: 'performance',
      title: 'Image Width & Height Attributes (CLS Risk)',
      severity: 'warning',
      impact: 'medium',
      weight: 18,
      summary: `${imgsMissingDimensions.length} of ${allImages.length} images omit explicit width and/or height attributes.`,
      details:
        'Without intrinsic width & height attributes, the browser cannot reserve layout space before download, causing Cumulative Layout Shift (CLS).',
      count: imgsMissingDimensions.length,
      excerpts: imgsMissingDimensions.slice(0, 5).map((img) => elementExcerpt(img)),
      recommendation: 'Set explicit width and height attributes matching each image aspect ratio.',
      fixSnippet: `<img src="/hero.webp" alt="Product preview" width="1200" height="675" />`,
    });
  } else {
    checks.push({
      id: 'perf-img-dimensions',
      category: 'performance',
      title: 'Image Width & Height Attributes (CLS Risk)',
      severity: 'pass',
      impact: 'medium',
      weight: 18,
      summary:
        allImages.length > 0
          ? `All ${allImages.length} images declare explicit width & height.`
          : 'No images missing explicit dimensions.',
      details: 'Helps maintain near-zero Cumulative Layout Shift (CLS).',
      recommendation: 'Pair with CSS height: auto for fluid responsive scaling.',
    });
  }

  // 27. Images missing loading="lazy"
  const lazyImages = allImages.filter(
    (img) => (img.getAttribute('loading') || '').toLowerCase() === 'lazy'
  );
  if (allImages.length >= 3 && lazyImages.length === 0) {
    checks.push({
      id: 'perf-img-lazy',
      category: 'performance',
      title: 'Lazy Loading Below-the-Fold Images',
      severity: 'warning',
      impact: 'medium',
      weight: 14,
      summary: `0 of ${allImages.length} images use loading="lazy".`,
      details:
        'Eagerly loading every offscreen image competes with critical hero assets for bandwidth on mobile connections.',
      count: allImages.length - 1,
      excerpts: allImages.slice(1, 5).map((img) => elementExcerpt(img)),
      recommendation: 'Keep the above-the-fold hero image eager (fetchpriority="high"), and add loading="lazy" to below-the-fold images.',
      fixSnippet: `<img src="/gallery-2.webp" alt="Client screenshot" width="640" height="400" loading="lazy" decoding="async" />`,
    });
  } else {
    checks.push({
      id: 'perf-img-lazy',
      category: 'performance',
      title: 'Lazy Loading Below-the-Fold Images',
      severity: 'pass',
      impact: 'medium',
      weight: 14,
      summary:
        allImages.length >= 3
          ? `${lazyImages.length}/${allImages.length} images leverage native lazy loading.`
          : 'Image count is compact; no excessive eager image queue detected.',
      details: 'Native loading="lazy" reduces initial page weight.',
      recommendation: 'Never put loading="lazy" on your primary above-the-fold LCP hero image.',
    });
  }

  // 28. Inline <style> bloat / excessive inline style="" attributes
  const styleTags = Array.from(doc.querySelectorAll('style'));
  const totalStyleBytes = styleTags.reduce(
    (acc, tag) => acc + computeByteSize(tag.textContent || ''),
    0
  );
  const inlineStyleEls = Array.from(doc.querySelectorAll('[style]')).filter(
    (el) => (el.getAttribute('style') || '').trim().length > 0
  );
  if (totalStyleBytes > 25 * 1024 || inlineStyleEls.length > 25) {
    checks.push({
      id: 'perf-inline-style-bloat',
      category: 'performance',
      title: 'Inline CSS & Style Attribute Hygiene',
      severity: 'critical',
      impact: 'medium',
      weight: 14,
      summary: `Heavy inline CSS detected (${formatKb(totalStyleBytes)} in <style>, ${inlineStyleEls.length} inline style="" attributes).`,
      details:
        'Large inline <style> blocks and repeated style="" attributes inflate every HTML response and cannot be cached independently.',
      count: inlineStyleEls.length,
      excerpts: inlineStyleEls.slice(0, 4).map((el) => elementExcerpt(el)),
      recommendation: 'Extract repeated inline styles into a cacheable external stylesheet or utility classes.',
      fixSnippet: `<link rel="stylesheet" href="/assets/styles.min.css" />`,
    });
  } else if (totalStyleBytes > 12 * 1024 || inlineStyleEls.length > 12) {
    checks.push({
      id: 'perf-inline-style-bloat',
      category: 'performance',
      title: 'Inline CSS & Style Attribute Hygiene',
      severity: 'warning',
      impact: 'low',
      weight: 14,
      summary: `Moderate inline CSS footprint (${formatKb(totalStyleBytes)} in <style>, ${inlineStyleEls.length} style="" attributes).`,
      details: 'Trimming non-critical inline styles keeps HTML lean and cache-friendly.',
      count: inlineStyleEls.length,
      recommendation: 'Keep only above-the-fold critical CSS inline and move the rest to external CSS.',
    });
  } else {
    checks.push({
      id: 'perf-inline-style-bloat',
      category: 'performance',
      title: 'Inline CSS & Style Attribute Hygiene',
      severity: 'pass',
      impact: 'low',
      weight: 14,
      summary: `Lean inline CSS (${formatKb(totalStyleBytes)} in <style>, ${inlineStyleEls.length} style="" attributes).`,
      details: 'No inline CSS bloat detected.',
      recommendation: 'Keep external stylesheets minified and compressed with Brotli/Gzip.',
    });
  }

  // 29. Excessive DOM node count
  const domNodes = doc.querySelectorAll('*').length;
  if (domNodes > 2500) {
    checks.push({
      id: 'perf-dom-size',
      category: 'performance',
      title: 'DOM Tree Size',
      severity: 'critical',
      impact: 'high',
      weight: 15,
      summary: `Excessive DOM size (${domNodes.toLocaleString()} nodes; Lighthouse recommends < 1,500).`,
      details:
        'Oversized DOM trees increase memory usage, slow down style recalculations, and hurt Interaction to Next Paint (INP).',
      count: domNodes,
      recommendation: 'Simplify nested wrappers, virtualize long lists, and remove hidden offscreen DOM.',
      fixSnippet: `<!-- Flatten redundant nested wrapper divs and paginate large tables -->`,
    });
  } else if (domNodes > 1400) {
    checks.push({
      id: 'perf-dom-size',
      category: 'performance',
      title: 'DOM Tree Size',
      severity: 'warning',
      impact: 'medium',
      weight: 15,
      summary: `Large DOM tree (${domNodes.toLocaleString()} nodes; ideal < 1,400).`,
      details: 'Watch for deeply nested page-builder wrappers that slow down mobile rendering.',
      count: domNodes,
      recommendation: 'Audit deeply nested layout wrappers and lazy-render heavy accordions/tabs.',
    });
  } else {
    checks.push({
      id: 'perf-dom-size',
      category: 'performance',
      title: 'DOM Tree Size',
      severity: 'pass',
      impact: 'medium',
      weight: 15,
      summary: `Compact DOM tree (${domNodes.toLocaleString()} elements).`,
      details: 'Well below Lighthouse\'s 1,500-node DOM size threshold.',
      recommendation: 'Keep markup clean and semantic as the page grows.',
    });
  }

  // 30. HTML payload size check
  const htmlBytes = computeByteSize(html);
  if (htmlBytes > 250 * 1024) {
    checks.push({
      id: 'perf-html-size',
      category: 'performance',
      title: 'HTML Document Payload Size',
      severity: 'critical',
      impact: 'high',
      weight: 15,
      summary: `Very heavy HTML document (${formatKb(htmlBytes)}; aim for < 100 KB).`,
      details:
        'Oversized HTML payloads often come from embedded base64 images, giant serialized JSON state, or unminified templates.',
      recommendation: 'Move base64 images to external WebP/AVIF files and trim oversized serialized state.',
      fixSnippet: `<!-- Replace inline data:image/... base64 blobs with external compressed WebP files -->\n<img src="/assets/illustration.webp" alt="..." width="600" height="400" />`,
    });
  } else if (htmlBytes > 100 * 1024) {
    checks.push({
      id: 'perf-html-size',
      category: 'performance',
      title: 'HTML Document Payload Size',
      severity: 'warning',
      impact: 'medium',
      weight: 15,
      summary: `Large HTML payload (${formatKb(htmlBytes)}; target < 100 KB).`,
      details: 'Enable Brotli/Gzip compression and audit inline SVGs or serialized hydration data.',
      recommendation: 'Minify HTML and offload large inline assets.',
    });
  } else {
    checks.push({
      id: 'perf-html-size',
      category: 'performance',
      title: 'HTML Document Payload Size',
      severity: 'pass',
      impact: 'medium',
      weight: 15,
      summary: `Fast HTML document size (${formatKb(htmlBytes)}).`,
      details: 'Lightweight HTML transfers quickly even on 3G/4G mobile networks.',
      recommendation: 'Ensure your host serves HTML with Brotli compression.',
    });
  }

  // 30b. Real Runtime Timing Metrics (captured via 1-Click Live-Tab Bookmarklet)
  if (runtimePerf) {
    const metricParts: string[] = [];
    if (runtimePerf.ttfbMs !== undefined) {
      metricParts.push(`TTFB: ${formatMs(runtimePerf.ttfbMs)}`);
    }
    if (runtimePerf.domContentLoadedMs !== undefined) {
      metricParts.push(`DOM Ready: ${formatMs(runtimePerf.domContentLoadedMs)}`);
    }
    if (runtimePerf.loadEventMs !== undefined) {
      metricParts.push(`Full Load: ${formatMs(runtimePerf.loadEventMs)}`);
    }
    if (runtimePerf.transferSizeKB !== undefined) {
      metricParts.push(`Transfer: ${runtimePerf.transferSizeKB.toFixed(1)} KB`);
    }

    const criticalReasons: string[] = [];
    const warningReasons: string[] = [];

    if (runtimePerf.ttfbMs !== undefined) {
      if (runtimePerf.ttfbMs > 1800) {
        criticalReasons.push(`slow TTFB (${runtimePerf.ttfbMs} ms; target < 800 ms)`);
      } else if (runtimePerf.ttfbMs > 800) {
        warningReasons.push(`elevated TTFB (${runtimePerf.ttfbMs} ms; target < 800 ms)`);
      }
    }

    if (runtimePerf.domContentLoadedMs !== undefined) {
      if (runtimePerf.domContentLoadedMs > 3500) {
        criticalReasons.push(
          `slow DOM Ready (${runtimePerf.domContentLoadedMs} ms; target < 1,800 ms)`
        );
      } else if (runtimePerf.domContentLoadedMs > 1800) {
        warningReasons.push(
          `elevated DOM Ready (${runtimePerf.domContentLoadedMs} ms; target < 1,800 ms)`
        );
      }
    }

    if (runtimePerf.loadEventMs !== undefined) {
      if (runtimePerf.loadEventMs > 5000) {
        criticalReasons.push(`slow Full Load (${runtimePerf.loadEventMs} ms; target < 2,500 ms)`);
      } else if (runtimePerf.loadEventMs > 2500) {
        warningReasons.push(
          `moderate Full Load (${runtimePerf.loadEventMs} ms; target < 2,500 ms)`
        );
      }
    }

    const severity: AuditSeverity =
      criticalReasons.length > 0
        ? 'critical'
        : warningReasons.length > 0
          ? 'warning'
          : 'pass';

    const issueReasons = [...criticalReasons, ...warningReasons];

    checks.push({
      id: 'perf-runtime-timing',
      category: 'performance',
      title: 'Real Runtime Timing (Live Browser Navigation)',
      severity,
      impact: 'high',
      weight: 18,
      summary:
        severity === 'pass'
          ? `Fast live browser timing — ${metricParts.join(' · ')}.`
          : `Live timing bottleneck: ${issueReasons.join('; ')} (${metricParts.join(' · ')}).`,
      details:
        severity === 'pass'
          ? 'Real Navigation Timing API metrics captured directly from the live browser tab meet Core Web Vitals responsiveness targets (TTFB <= 800 ms, DOM Ready <= 1,800 ms, Full Load <= 2,500 ms).'
          : 'Real Navigation Timing metrics captured from the live browser tab exceed target responsiveness budgets. Slow TTFB indicates server/origin latency or missing edge caching, while slow DOM Ready / Full Load points to render-blocking scripts or heavy initial assets.',
      recommendation:
        severity === 'pass'
          ? 'Monitor live TTFB & load timing after major deployments and keep edge caching enabled.'
          : 'Enable CDN/full-page edge caching to bring TTFB under 800 ms, defer non-critical JS, and compress/lazy-load below-the-fold assets.',
      fixSnippet:
        severity !== 'pass'
          ? `<!-- Speed up TTFB & Load: cache HTML at CDN edge + preload critical hero asset -->\n<link rel="preload" as="image" href="/hero.webp" fetchpriority="high" />\n<script src="/assets/app.js" defer></script>`
          : undefined,
    });
  } else {
    checks.push({
      id: 'perf-runtime-timing',
      category: 'performance',
      title: 'Real Runtime Timing (Live Browser Navigation)',
      severity: 'pass',
      impact: 'low',
      weight: 0,
      summary: 'Static HTML mode — use Bookmarklet for live TTFB/Load metrics.',
      details:
        'Pasted raw HTML only exposes static DOM & markup signals (render-blocking tags, image dimensions, DOM size, HTML payload). Capture the page via the 1-Click Live-Tab Bookmarklet to record actual browser TTFB, DOM Ready, Full Load, and Transfer Size.',
      recommendation:
        'Use the 1-Click Live-Tab Capture Bookmarklet in Tab 4 whenever you want real browser Navigation Timing included in your client report.',
    });
  }

  // =========================================================================
  // PILLAR 5: SECURITY & TRUST HYGIENE (6 CHECKS)
  // =========================================================================

  // 31. target="_blank" missing rel="noopener"
  const blankLinks = Array.from(doc.querySelectorAll('a[target="_blank" i]'));
  const unsafeBlankLinks = blankLinks.filter((a) => {
    const relTokens = (a.getAttribute('rel') || '')
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    return !relTokens.includes('noopener') && !relTokens.includes('noreferrer');
  });
  if (unsafeBlankLinks.length > 0) {
    checks.push({
      id: 'sec-blank-noopener',
      category: 'security',
      title: 'Safe External Links (rel="noopener")',
      severity: 'warning',
      impact: 'medium',
      weight: 22,
      summary: `${unsafeBlankLinks.length} target="_blank" link${unsafeBlankLinks.length > 1 ? 's omit' : ' omits'} rel="noopener noreferrer".`,
      details:
        'Adding rel="noopener noreferrer" prevents reverse tabnabbing in legacy browsers and isolates external tabs in a separate process.',
      count: unsafeBlankLinks.length,
      excerpts: unsafeBlankLinks.slice(0, 5).map((a) => elementExcerpt(a)),
      recommendation: 'Add rel="noopener noreferrer" to every external link with target="_blank".',
      fixSnippet: `<a href="https://partner.example.com" target="_blank" rel="noopener noreferrer">Visit Partner</a>`,
    });
  } else {
    checks.push({
      id: 'sec-blank-noopener',
      category: 'security',
      title: 'Safe External Links (rel="noopener")',
      severity: 'pass',
      impact: 'medium',
      weight: 22,
      summary:
        blankLinks.length > 0
          ? `All ${blankLinks.length} target="_blank" links include rel="noopener"/noreferrer.`
          : 'No unsafe target="_blank" links detected.',
      details: 'External tab isolation best practice satisfied.',
      recommendation: 'Keep applying rel="noopener noreferrer" on outbound new-tab links.',
    });
  }

  // 32. Mixed-content http:// assets on HTTPS pages (or insecure asset embeds)
  const isHttpsContext = !resolvedUrl || /^https:\/\//i.test(resolvedUrl);
  const insecureAssets: string[] = [];
  if (isHttpsContext) {
    const assetSelectors = [
      { sel: 'img[src]', attr: 'src' },
      { sel: 'script[src]', attr: 'src' },
      {
        sel: 'link[rel~="stylesheet" i][href], link[rel~="icon" i][href], link[rel="apple-touch-icon" i][href], link[rel="preload" i][href], link[rel="modulepreload" i][href], link[rel="prefetch" i][href], link[rel="manifest" i][href]',
        attr: 'href',
      },
      { sel: 'iframe[src]', attr: 'src' },
      { sel: 'source[src]', attr: 'src' },
    ];
    for (const { sel, attr } of assetSelectors) {
      doc.querySelectorAll(sel).forEach((el) => {
        const val = (el.getAttribute(attr) || '').trim();
        if (/^http:\/\//i.test(val) && !/^http:\/\/(localhost|127\.0\.0\.1)/i.test(val)) {
          insecureAssets.push(elementExcerpt(el));
        }
      });
    }
  }
  if (insecureAssets.length > 0) {
    checks.push({
      id: 'sec-mixed-content',
      category: 'security',
      title: 'HTTPS & Mixed-Content Assets',
      severity: 'critical',
      impact: 'high',
      weight: 24,
      summary: `${insecureAssets.length} insecure http:// asset${insecureAssets.length > 1 ? 's' : ''} detected on an HTTPS page.`,
      details:
        'Browsers block active mixed content (scripts/iframes) and show security warnings for insecure http:// images/stylesheets.',
      count: insecureAssets.length,
      excerpts: insecureAssets.slice(0, 5),
      recommendation: 'Upgrade all embedded asset URLs from http:// to https://.',
      fixSnippet: `<img src="https://cdn.example.com/photo.webp" alt="Secure asset" />`,
    });
  } else {
    checks.push({
      id: 'sec-mixed-content',
      category: 'security',
      title: 'HTTPS & Mixed-Content Assets',
      severity: 'pass',
      impact: 'high',
      weight: 24,
      summary: 'No insecure http:// mixed-content assets detected.',
      details: 'All referenced scripts, stylesheets, iframes, and media use HTTPS or relative URLs.',
      recommendation: 'Enforce HTTPS with HSTS and Content-Security-Policy upgrade-insecure-requests.',
    });
  }

  // 33. Inline javascript: hrefs
  const jsHrefs = Array.from(doc.querySelectorAll('a[href], area[href]')).filter((el) =>
    /^\s*javascript:/i.test(el.getAttribute('href') || '')
  );
  if (jsHrefs.length > 0) {
    checks.push({
      id: 'sec-javascript-href',
      category: 'security',
      title: 'No Inline javascript: Links',
      severity: 'critical',
      impact: 'high',
      weight: 18,
      summary: `Found ${jsHrefs.length} inline javascript: href link${jsHrefs.length > 1 ? 's' : ''}.`,
      details:
        'javascript: URLs violate strict Content Security Policy (CSP), break middle-click/accessibility, and create XSS surfaces.',
      count: jsHrefs.length,
      excerpts: jsHrefs.slice(0, 5).map((el) => elementExcerpt(el)),
      recommendation: 'Replace <a href="javascript:..."> with a semantic <button type="button"> and event listener.',
      fixSnippet: `<button type="button" id="open-modal-btn">Open Pricing Calculator</button>`,
    });
  } else {
    checks.push({
      id: 'sec-javascript-href',
      category: 'security',
      title: 'No Inline javascript: Links',
      severity: 'pass',
      impact: 'high',
      weight: 18,
      summary: 'Zero inline javascript: href links found.',
      details: 'Clean separation of HTML markup and JavaScript event handlers.',
      recommendation: 'Keep avoiding inline javascript: URIs for CSP compliance.',
    });
  }

  // 34. Missing favicon link
  const faviconEl = doc.querySelector(
    'link[rel~="icon" i], link[rel="apple-touch-icon" i]'
  );
  const faviconHref = faviconEl?.getAttribute('href')?.trim() || '';
  if (!faviconHref) {
    checks.push({
      id: 'sec-favicon',
      category: 'security',
      title: 'Brand Favicon Declared',
      severity: 'warning',
      impact: 'low',
      weight: 12,
      summary: 'No <link rel="icon"> favicon declared in <head>.',
      details:
        'Favicons build brand trust in browser tabs, bookmarks, and Google mobile search results, and prevent extra 404 requests.',
      recommendation: 'Add an SVG or PNG favicon link inside <head>.',
      fixSnippet: `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />\n<link rel="apple-touch-icon" href="/apple-touch-icon.png" />`,
    });
  } else {
    checks.push({
      id: 'sec-favicon',
      category: 'security',
      title: 'Brand Favicon Declared',
      severity: 'pass',
      impact: 'low',
      weight: 12,
      summary: 'Favicon link declared in <head>.',
      details: `Icon href: ${truncate(faviconHref, 80)}`,
      recommendation: 'Provide both standard icon and apple-touch-icon for crisp mobile bookmarks.',
    });
  }

  // 35. Exposed TODO/FIXME/DEBUG comments or hardcoded localhost links
  const leakExcerpts: string[] = [];
  const commentMatches = html.match(/<!--[\s\S]*?-->/g) || [];
  for (const comment of commentMatches) {
    if (/PAGEAUDIT_(URL|PERF):/i.test(comment)) continue;
    if (/\b(TODO|FIXME|HACK|XXX|DEBUG|PASSWORD|API_KEY|SECRET)\b/i.test(comment)) {
      leakExcerpts.push(`Comment: ${truncate(comment, 100)}`);
    }
  }
  doc.querySelectorAll('a[href], img[src], script[src], link[href], form[action]').forEach((el) => {
    const val =
      el.getAttribute('href') || el.getAttribute('src') || el.getAttribute('action') || '';
    if (/(https?:)?\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?/i.test(val)) {
      leakExcerpts.push(`Localhost URL: ${elementExcerpt(el, 100)}`);
    }
  });
  if (leakExcerpts.length > 0) {
    checks.push({
      id: 'sec-debug-leaks',
      category: 'security',
      title: 'No Debug Comments or Localhost Leaks',
      severity: 'critical',
      impact: 'high',
      weight: 14,
      summary: `Found ${leakExcerpts.length} exposed debug comment(s) or hardcoded localhost URL(s).`,
      details:
        'Shipping TODO/FIXME comments or localhost links in production HTML looks unprofessional to clients and breaks live links.',
      count: leakExcerpts.length,
      excerpts: leakExcerpts.slice(0, 6),
      recommendation: 'Strip developer comments in your production build and replace all localhost URLs with environment-based production URLs.',
      fixSnippet: `<!-- Remove developer TODO/FIXME comments and replace http://localhost:3000 with https://${domain} -->`,
    });
  } else {
    checks.push({
      id: 'sec-debug-leaks',
      category: 'security',
      title: 'No Debug Comments or Localhost Leaks',
      severity: 'pass',
      impact: 'high',
      weight: 14,
      summary: 'No exposed TODO/FIXME comments or hardcoded localhost URLs found.',
      details: 'Production HTML is clean of developer artifacts.',
      recommendation: 'Keep stripping HTML comments in CI/CD production builds.',
    });
  }

  // 36. DOCTYPE & UTF-8 Charset
  const hasDoctype = /^\s*(?:<!--[\s\S]*?-->\s*)*<!doctype\s+html\b/i.test(html.slice(0, 4096));
  const hasCharset = Boolean(
    doc.querySelector('meta[charset]') ||
      doc.querySelector('meta[http-equiv="content-type" i]')
  );
  if (!hasDoctype || !hasCharset) {
    const missing: string[] = [];
    if (!hasDoctype) missing.push('<!DOCTYPE html>');
    if (!hasCharset) missing.push('<meta charset="UTF-8">');
    checks.push({
      id: 'sec-doctype-charset',
      category: 'security',
      title: 'HTML5 DOCTYPE & UTF-8 Charset',
      severity: 'warning',
      impact: 'medium',
      weight: 10,
      summary: `Missing ${missing.join(' and ')}.`,
      details:
        'Omitting <!DOCTYPE html> triggers browser quirks mode; omitting UTF-8 charset can cause garbled international characters and encoding bugs.',
      recommendation: 'Declare <!DOCTYPE html> on line 1 and <meta charset="UTF-8"> at the top of <head>.',
      fixSnippet: `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n</head>`,
    });
  } else {
    checks.push({
      id: 'sec-doctype-charset',
      category: 'security',
      title: 'HTML5 DOCTYPE & UTF-8 Charset',
      severity: 'pass',
      impact: 'medium',
      weight: 10,
      summary: 'Standards-mode <!DOCTYPE html> and character encoding declared.',
      details: 'Ensures consistent rendering and safe UTF-8 text parsing across browsers.',
      recommendation: 'Keep <meta charset="UTF-8"> within the first 1024 bytes of <head>.',
    });
  }

  // =========================================================================
  // SCORING & AGGREGATION
  // =========================================================================

  const categories = {} as Record<AuditCategory, CategoryScore>;
  for (const cat of ALL_CATEGORIES) {
    const catChecks = checks.filter((c) => c.category === cat);
    const totalWeight = catChecks.reduce((sum, c) => sum + c.weight, 0) || 1;
    const earnedWeight = catChecks.reduce(
      (sum, c) => sum + c.weight * severityScoreMultiplier(c.severity),
      0
    );
    const score = Math.round((earnedWeight / totalWeight) * 100);
    categories[cat] = {
      category: cat,
      score,
      grade: computeGrade(score),
      passed: catChecks.filter((c) => c.severity === 'pass').length,
      warnings: catChecks.filter((c) => c.severity === 'warning').length,
      critical: catChecks.filter((c) => c.severity === 'critical').length,
      total: catChecks.length,
    };
  }

  const overallScore = Math.round(
    ALL_CATEGORIES.reduce(
      (sum, cat) => sum + categories[cat].score * CATEGORY_WEIGHTS[cat],
      0
    )
  );
  const overallGrade = computeGrade(overallScore);

  const quickWins = checks
    .filter((c) => c.severity !== 'pass')
    .sort((a, b) => {
      const sevDiff = severityPriority(b.severity) - severityPriority(a.severity);
      if (sevDiff !== 0) return sevDiff;
      const impDiff = impactPriority(b.impact) - impactPriority(a.impact);
      if (impDiff !== 0) return impDiff;
      return b.weight - a.weight;
    })
    .slice(0, 6);

  const preview: PreviewMetadata = {
    url: resolvedUrl || `https://${domain}/`,
    domain,
    title: titleText,
    description: metaDesc,
    canonical: canonicalHref,
    favicon: faviconHref,
    ogTitle: ogTitle || titleText,
    ogDescription: ogDescription || metaDesc,
    ogImage,
    ogUrl: ogUrl || canonicalHref || resolvedUrl || `https://${domain}/`,
    ogType: ogType || 'website',
    ogSiteName: ogSiteName || domain,
    twitterCard: twitterCard || 'summary_large_image',
    twitterTitle: twitterTitle || ogTitle || titleText,
    twitterDescription: twitterDescription || ogDescription || metaDesc,
    twitterImage: twitterImage || ogImage,
  };

  const stats: PageStats = {
    htmlBytes,
    domNodes,
    wordCount,
    imageCount: allImages.length,
    linkCount: allLinks.length,
    scriptCount: doc.querySelectorAll('script').length,
    stylesheetCount: doc.querySelectorAll('link[rel="stylesheet" i]').length,
    headingCounts: {
      h1: doc.querySelectorAll('h1').length,
      h2: doc.querySelectorAll('h2').length,
      h3: doc.querySelectorAll('h3').length,
      h4: doc.querySelectorAll('h4').length,
      h5: doc.querySelectorAll('h5').length,
      h6: doc.querySelectorAll('h6').length,
    },
  };

  const counts = {
    pass: checks.filter((c) => c.severity === 'pass').length,
    warning: checks.filter((c) => c.severity === 'warning').length,
    critical: checks.filter((c) => c.severity === 'critical').length,
    total: checks.length,
  };

  return {
    id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    auditedAt: new Date().toISOString(),
    pageUrl: resolvedUrl || (fileName ? `file://${fileName}` : 'Pasted HTML Snapshot'),
    fileName,
    overallScore,
    overallGrade,
    categories,
    checks,
    quickWins,
    preview,
    stats,
    runtimePerf,
    counts,
  };
}

/**
 * Audit multiple HTML pages in bulk and compute a unified site-wide scorecard.
 */
export function auditMultiplePages(
  pages: Array<{ fileName: string; html: string; pageUrl?: string }>
): MultiPageSummary {
  const reports = pages.map((p) => auditHtml(p.html, p.pageUrl, p.fileName));
  const totalPages = reports.length;

  if (totalPages === 0) {
    return {
      auditedAt: new Date().toISOString(),
      totalPages: 0,
      averageScore: 0,
      overallGrade: 'F',
      totalCritical: 0,
      totalWarnings: 0,
      totalPassed: 0,
      lowestScoringPage: null,
      highestScoringPage: null,
      categoryAverages: {
        seo: 0,
        social: 0,
        accessibility: 0,
        performance: 0,
        security: 0,
      },
      topSiteWideIssues: [],
      reports: [],
    };
  }

  const averageScore = Math.round(
    reports.reduce((sum, r) => sum + r.overallScore, 0) / totalPages
  );

  const categoryAverages = {} as Record<AuditCategory, number>;
  for (const cat of ALL_CATEGORIES) {
    categoryAverages[cat] = Math.round(
      reports.reduce((sum, r) => sum + r.categories[cat].score, 0) / totalPages
    );
  }

  const sortedByScore = [...reports].sort((a, b) => a.overallScore - b.overallScore);
  const lowestScoringPage = sortedByScore[0];
  const highestScoringPage = sortedByScore[sortedByScore.length - 1];

  const issueMap = new Map<string, SiteWideIssue>();
  for (const report of reports) {
    for (const check of report.checks) {
      if (check.severity === 'pass') continue;
      const existing = issueMap.get(check.id);
      if (existing) {
        existing.affectedPages += 1;
        if (check.severity === 'critical') {
          existing.severity = 'critical';
        }
      } else {
        issueMap.set(check.id, {
          checkId: check.id,
          title: check.title,
          category: check.category,
          severity: check.severity,
          impact: check.impact,
          affectedPages: 1,
          totalPages,
        });
      }
    }
  }

  const topSiteWideIssues = Array.from(issueMap.values())
    .sort((a, b) => {
      if (b.affectedPages !== a.affectedPages) return b.affectedPages - a.affectedPages;
      return severityPriority(b.severity) - severityPriority(a.severity);
    })
    .slice(0, 10);

  return {
    auditedAt: new Date().toISOString(),
    totalPages,
    averageScore,
    overallGrade: computeGrade(averageScore),
    totalCritical: reports.reduce((sum, r) => sum + r.counts.critical, 0),
    totalWarnings: reports.reduce((sum, r) => sum + r.counts.warning, 0),
    totalPassed: reports.reduce((sum, r) => sum + r.counts.pass, 0),
    lowestScoringPage,
    highestScoringPage,
    categoryAverages,
    topSiteWideIssues,
    reports,
  };
}
