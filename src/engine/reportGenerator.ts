import {
  AgencyBranding,
  AuditCategory,
  AuditReport,
  MultiPageSummary,
} from './types';

const CATEGORY_LABELS: Record<AuditCategory, string> = {
  seo: 'Technical SEO',
  social: 'Social & OpenGraph',
  accessibility: 'Accessibility (WCAG 2.1)',
  performance: 'Performance Hygiene',
  security: 'Security & Trust',
};

const CATEGORY_ORDER: AuditCategory[] = [
  'seo',
  'social',
  'accessibility',
  'performance',
  'security',
];

/**
 * Escapes all HTML-special characters to prevent XSS injection in standalone HTML reports.
 */
export function escapeHtml(input: string): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/`/g, '&#96;');
}

/**
 * Validates hex accent colors to prevent CSS injection.
 */
export function sanitizeAccentColor(color: string): string {
  const trimmed = (color || '').trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed)) {
    return trimmed;
  }
  return '#4f46e5';
}

/**
 * Restricts clickable links in generated reports to safe http/https/mailto schemes.
 */
export function sanitizeSafeUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:)/i.test(trimmed)) {
    return trimmed;
  }
  if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return '';
}

/**
 * Only permits safe raster image data URLs (PNG/JPEG/WebP/GIF) for embedded agency logos.
 */
export function sanitizeLogoDataUrl(dataUrl?: string): string {
  if (!dataUrl) return '';
  const trimmed = dataUrl.trim();
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed)) {
    return trimmed.replace(/\s+/g, '');
  }
  return '';
}

function clampScore(score: number): number {
  const num = Number(score);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function formatReportDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  const safeDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  return escapeHtml(
    safeDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  );
}

function buildBrandMetaHtml(website: string, email: string): string {
  const parts: string[] = [];
  const safeWebsiteUrl = sanitizeSafeUrl(website);
  const safeWebsiteDisplay = escapeHtml((website || '').trim());
  if (safeWebsiteUrl) {
    parts.push(
      `<a href="${escapeHtml(safeWebsiteUrl)}" target="_blank" rel="noopener noreferrer">${safeWebsiteDisplay}</a>`
    );
  } else if (safeWebsiteDisplay) {
    parts.push(safeWebsiteDisplay);
  }

  const rawEmail = (email || '').trim();
  const safeEmailDisplay = escapeHtml(rawEmail);
  if (safeEmailDisplay) {
    if (/^[^\s@<>"'`]+@[^\s@<>"'`]+\.[^\s@<>"'`]+$/.test(rawEmail)) {
      parts.push(`<a href="mailto:${safeEmailDisplay}">${safeEmailDisplay}</a>`);
    } else {
      parts.push(safeEmailDisplay);
    }
  }

  return parts.join(' · ');
}

function scoreColorHex(score: number): string {
  if (score >= 88) return '#059669';
  if (score >= 70) return '#4f46e5';
  if (score >= 50) return '#d97706';
  return '#dc2626';
}

function severityBadgeHtml(severity: 'critical' | 'warning' | 'pass'): string {
  if (severity === 'critical') {
    return '<span class="badge badge-critical">CRITICAL</span>';
  }
  if (severity === 'warning') {
    return '<span class="badge badge-warning">WARNING</span>';
  }
  return '<span class="badge badge-pass">PASS</span>';
}

function buildReportCss(accent: string): string {
  return `
    :root { --accent: ${accent}; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 32px 20px;
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      background: #f8fafc;
      line-height: 1.55;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet {
      max-width: 940px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
    }
    .header {
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
      color: #ffffff;
      padding: 32px 36px;
      border-bottom: 4px solid var(--accent);
    }
    .header-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 20px;
      flex-wrap: wrap;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .brand-logo {
      max-height: 44px;
      max-width: 140px;
      border-radius: 8px;
      background: #ffffff;
      padding: 4px;
      object-fit: contain;
    }
    .brand-name {
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.02em;
    }
    .brand-meta {
      font-size: 13px;
      color: #cbd5e1;
      margin-top: 2px;
    }
    .brand-meta a { color: #e2e8f0; text-decoration: none; }
    .demo-banner {
      background: #fef3c7;
      color: #92400e;
      border-bottom: 1px solid #fde68a;
      padding: 10px 36px;
      font-size: 13px;
      font-weight: 600;
    }
    .hero-meta {
      margin-top: 22px;
      padding-top: 18px;
      border-top: 1px solid rgba(255, 255, 255, 0.14);
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
      flex-wrap: wrap;
    }
    .report-title {
      font-size: 26px;
      font-weight: 800;
      margin: 0 0 6px 0;
      letter-spacing: -0.02em;
    }
    .report-url {
      font-size: 13px;
      color: #cbd5e1;
      word-break: break-all;
    }
    .score-pill {
      display: flex;
      align-items: center;
      gap: 14px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 14px;
      padding: 12px 18px;
    }
    .score-num {
      font-size: 36px;
      font-weight: 800;
      line-height: 1;
    }
    .score-grade {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 14px;
      background: var(--accent);
      color: #ffffff;
    }
    .content { padding: 30px 36px 36px; }
    .proposal-box {
      background: #f8fafc;
      border-left: 4px solid var(--accent);
      border-radius: 0 10px 10px 0;
      padding: 16px 20px;
      margin-bottom: 26px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .proposal-box h3 {
      margin: 0 0 6px 0;
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--accent);
    }
    .proposal-box p {
      margin: 0;
      font-size: 14px;
      color: #334155;
      white-space: pre-wrap;
    }
    .grid-5 {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 28px;
    }
    .cat-card {
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 14px;
      background: #ffffff;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .cat-name {
      font-size: 12px;
      font-weight: 600;
      color: #475569;
      margin-bottom: 8px;
    }
    .cat-score {
      font-size: 24px;
      font-weight: 800;
      line-height: 1.1;
    }
    .bar-bg {
      height: 6px;
      background: #e2e8f0;
      border-radius: 999px;
      overflow: hidden;
      margin-top: 8px;
    }
    .bar-fill { height: 100%; border-radius: 999px; }
    .section-title {
      font-size: 18px;
      font-weight: 700;
      color: #0f172a;
      margin: 28px 0 12px;
      padding-bottom: 8px;
      border-bottom: 2px solid #f1f5f9;
    }
    .summary-strip {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 22px;
    }
    .perf-strip {
      border: 1px solid #c7d2fe;
      background: #eef2ff;
      border-radius: 12px;
      padding: 14px 16px;
      margin-bottom: 22px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .perf-strip-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 10px;
    }
    .perf-strip-title {
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #3730a3;
    }
    .perf-strip-badge {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
      background: #4f46e5;
      color: #ffffff;
    }
    .perf-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
    }
    .perf-metric {
      background: #ffffff;
      border: 1px solid #e0e7ff;
      border-radius: 9px;
      padding: 10px 12px;
    }
    .perf-metric-label {
      font-size: 11px;
      font-weight: 600;
      color: #64748b;
    }
    .perf-metric-val {
      font-size: 17px;
      font-weight: 800;
      margin-top: 2px;
    }
    .perf-static-note {
      border: 1px dashed #cbd5e1;
      background: #f8fafc;
      border-radius: 10px;
      padding: 10px 14px;
      margin-bottom: 22px;
      font-size: 12px;
      color: #475569;
    }
    .stat-chip {
      font-size: 13px;
      font-weight: 600;
      padding: 6px 12px;
      border-radius: 8px;
      background: #f1f5f9;
      color: #334155;
    }
    .check-item {
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 14px 16px;
      margin-bottom: 10px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .check-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .check-title { font-weight: 700; font-size: 14px; color: #0f172a; }
    .check-summary { font-size: 13px; color: #334155; margin-top: 5px; }
    .check-rec { font-size: 12px; color: #475569; margin-top: 6px; }
    .badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
      letter-spacing: 0.04em;
    }
    .badge-critical { background: #fee2e2; color: #b91c1c; }
    .badge-warning { background: #fef3c7; color: #b45309; }
    .badge-pass { background: #d1fae5; color: #047857; }
    pre.code {
      margin: 10px 0 0;
      padding: 10px 12px;
      background: #0f172a;
      color: #e2e8f0;
      border-radius: 8px;
      font-size: 11.5px;
      overflow-x: auto;
      white-space: pre-wrap;
      word-break: break-word;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }
    .excerpt-list {
      margin: 8px 0 0;
      padding-left: 18px;
      font-size: 12px;
      color: #64748b;
    }
    .excerpt-list code {
      background: #f1f5f9;
      padding: 1px 5px;
      border-radius: 4px;
      color: #334155;
      word-break: break-all;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
      margin-top: 10px;
    }
    th, td {
      text-align: left;
      padding: 10px 12px;
      border-bottom: 1px solid #e2e8f0;
    }
    tr {
      break-inside: avoid;
      page-break-inside: avoid;
    }
    th {
      background: #f8fafc;
      font-weight: 700;
      color: #475569;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .footer {
      padding: 18px 36px;
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      color: #64748b;
      flex-wrap: wrap;
      gap: 10px;
    }
    @media (max-width: 760px) {
      .grid-5 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .perf-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .content, .header { padding: 22px 20px; }
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .sheet { box-shadow: none; border: none; border-radius: 0; max-width: none; }
      .no-print { display: none !important; }
    }
  `;
}

/**
 * Generates a standalone, print-ready White-Label HTML Client Report for a single page audit.
 * All dynamic strings are strictly escaped to guarantee XSS safety.
 */
export function generateWhiteLabelHtmlReport(
  report: AuditReport,
  branding: AgencyBranding,
  options?: { isDemoPreview?: boolean }
): string {
  const accent = sanitizeAccentColor(branding.accentColor);
  const safeAgencyName = escapeHtml(branding.agencyName.trim() || 'Digital Audit Studio');
  const safeClientName = escapeHtml(branding.clientName.trim());
  const safeEmail = escapeHtml(branding.agencyEmail.trim());
  const brandMetaHtml = buildBrandMetaHtml(branding.agencyWebsite, branding.agencyEmail);
  const safeLogo = sanitizeLogoDataUrl(branding.logoDataUrl);
  const safeProposalNote = escapeHtml(branding.proposalNote.trim());
  const safePageUrl = escapeHtml(report.pageUrl);
  const formattedDate = formatReportDate(report.auditedAt);
  const safeOverallScore = clampScore(report.overallScore);

  const categoryCardsHtml = CATEGORY_ORDER.map((cat) => {
    const c = report.categories[cat];
    const score = clampScore(c.score);
    const color = scoreColorHex(score);
    return `
      <div class="cat-card">
        <div class="cat-name">${escapeHtml(CATEGORY_LABELS[cat])}</div>
        <div class="cat-score" style="color:${color}">${score}<span style="font-size:13px;color:#94a3b8">/100</span></div>
        <div class="bar-bg"><div class="bar-fill" style="width:${score}%;background:${color}"></div></div>
        <div style="font-size:11px;color:#64748b;margin-top:6px">${c.passed}/${c.total} passed · ${c.critical} critical</div>
      </div>`;
  }).join('');

  const quickWinsHtml =
    report.quickWins.length > 0
      ? report.quickWins
          .map(
            (check) => `
          <div class="check-item">
            <div class="check-head">
              <div class="check-title">${escapeHtml(check.title)} <span style="font-weight:500;color:#64748b">(${escapeHtml(CATEGORY_LABELS[check.category])})</span></div>
              ${severityBadgeHtml(check.severity)}
            </div>
            <div class="check-summary">${escapeHtml(check.summary)}</div>
            <div class="check-rec"><strong>Recommended Fix:</strong> ${escapeHtml(check.recommendation)}</div>
            ${check.fixSnippet ? `<pre class="code">${escapeHtml(check.fixSnippet)}</pre>` : ''}
          </div>`
          )
          .join('')
      : `<p style="color:#047857;font-weight:600">Outstanding! No critical or warning issues found on this page.</p>`;

  const detailedSectionsHtml = CATEGORY_ORDER.map((cat) => {
    const catChecks = report.checks.filter((c) => c.category === cat);
    const rows = catChecks
      .map(
        (check) => `
        <div class="check-item">
          <div class="check-head">
            <div class="check-title">${escapeHtml(check.title)}</div>
            ${severityBadgeHtml(check.severity)}
          </div>
          <div class="check-summary">${escapeHtml(check.summary)}</div>
          <div class="check-rec">${escapeHtml(check.details)}</div>
          ${
            check.excerpts && check.excerpts.length > 0
              ? `<ul class="excerpt-list">${check.excerpts
                  .map((ex) => `<li><code>${escapeHtml(ex)}</code></li>`)
                  .join('')}</ul>`
              : ''
          }
          ${
            check.severity !== 'pass' && check.fixSnippet
              ? `<pre class="code">${escapeHtml(check.fixSnippet)}</pre>`
              : ''
          }
        </div>`
      )
      .join('');
    return `
      <h2 class="section-title">${escapeHtml(CATEGORY_LABELS[cat])} — ${report.categories[cat].score}/100 (${escapeHtml(report.categories[cat].grade)})</h2>
      ${rows}`;
  }).join('');

  const runtimePerfHtml = report.runtimePerf
    ? (() => {
        const rp = report.runtimePerf;
        const ttfbColor =
          rp.ttfbMs === undefined
            ? '#334155'
            : rp.ttfbMs > 1800
              ? '#dc2626'
              : rp.ttfbMs > 800
                ? '#d97706'
                : '#059669';
        const dclColor =
          rp.domContentLoadedMs === undefined
            ? '#334155'
            : rp.domContentLoadedMs > 3500
              ? '#dc2626'
              : rp.domContentLoadedMs > 1800
                ? '#d97706'
                : '#059669';
        const loadColor =
          rp.loadEventMs === undefined
            ? '#334155'
            : rp.loadEventMs > 5000
              ? '#dc2626'
              : rp.loadEventMs > 2500
                ? '#d97706'
                : '#059669';
        return `
      <section class="perf-strip">
        <div class="perf-strip-head">
          <span class="perf-strip-title">Live Browser Navigation Timing</span>
          <span class="perf-strip-badge">Captured via Bookmarklet</span>
        </div>
        <div class="perf-grid">
          <div class="perf-metric">
            <div class="perf-metric-label">TTFB</div>
            <div class="perf-metric-val" style="color:${ttfbColor}">${rp.ttfbMs !== undefined ? `${rp.ttfbMs.toLocaleString()} ms` : '—'}</div>
          </div>
          <div class="perf-metric">
            <div class="perf-metric-label">DOM Ready</div>
            <div class="perf-metric-val" style="color:${dclColor}">${rp.domContentLoadedMs !== undefined ? `${rp.domContentLoadedMs.toLocaleString()} ms` : '—'}</div>
          </div>
          <div class="perf-metric">
            <div class="perf-metric-label">Full Load</div>
            <div class="perf-metric-val" style="color:${loadColor}">${rp.loadEventMs !== undefined ? `${rp.loadEventMs.toLocaleString()} ms` : '—'}</div>
          </div>
          <div class="perf-metric">
            <div class="perf-metric-label">Transfer Size</div>
            <div class="perf-metric-val" style="color:#0f172a">${rp.transferSizeKB !== undefined ? `${rp.transferSizeKB.toFixed(1)} KB` : '—'}</div>
          </div>
        </div>
      </section>`;
      })()
    : `<div class="perf-static-note"><strong>Timing Scope:</strong> Static HTML mode — use Bookmarklet for live TTFB/Load metrics.</div>`;

  const showWatermark = !branding.hideWatermark || options?.isDemoPreview;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Website Audit Report — ${safeClientName || safePageUrl}</title>
  <style>${buildReportCss(accent)}</style>
</head>
<body>
  <div class="sheet">
    ${
      options?.isDemoPreview
        ? `<div class="demo-banner">DEMO PREVIEW MODE — Upgrade to PageAudit Local Pro to generate clean white-label client reports for your own client sites.</div>`
        : ''
    }
    <header class="header">
      <div class="header-top">
        <div class="brand">
          ${safeLogo ? `<img src="${safeLogo}" alt="${safeAgencyName} logo" class="brand-logo" />` : ''}
          <div>
            <div class="brand-name">${safeAgencyName}</div>
            ${brandMetaHtml ? `<div class="brand-meta">${brandMetaHtml}</div>` : ''}
          </div>
        </div>
        <div style="text-align:right;font-size:12px;color:#cbd5e1">
          <div>Prepared ${formattedDate}</div>
          ${safeClientName ? `<div style="font-size:14px;font-weight:700;color:#ffffff;margin-top:2px">Prepared for: ${safeClientName}</div>` : ''}
        </div>
      </div>

      <div class="hero-meta">
        <div>
          <h1 class="report-title">Technical SEO, Accessibility &amp; Launch Audit</h1>
          <div class="report-url">Target Page: ${safePageUrl}</div>
        </div>
        <div class="score-pill">
          <div>
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#cbd5e1">Overall Score</div>
            <div class="score-num" style="color:${scoreColorHex(safeOverallScore)}">${safeOverallScore}<span style="font-size:16px;color:#94a3b8">/100</span></div>
          </div>
          <span class="score-grade">Grade ${escapeHtml(report.overallGrade)}</span>
        </div>
      </div>
    </header>

    <main class="content">
      ${
        safeProposalNote
          ? `<section class="proposal-box">
              <h3>Executive Summary &amp; Proposal Note</h3>
              <p>${safeProposalNote}</p>
            </section>`
          : ''
      }

      <div class="summary-strip">
        <span class="stat-chip">Checks Run: ${report.counts.total}</span>
        <span class="stat-chip" style="background:#fee2e2;color:#b91c1c">Critical: ${report.counts.critical}</span>
        <span class="stat-chip" style="background:#fef3c7;color:#b45309">Warnings: ${report.counts.warning}</span>
        <span class="stat-chip" style="background:#d1fae5;color:#047857">Passed: ${report.counts.pass}</span>
        <span class="stat-chip">Words: ${report.stats.wordCount.toLocaleString()}</span>
        <span class="stat-chip">DOM Nodes: ${report.stats.domNodes.toLocaleString()}</span>
      </div>

      ${runtimePerfHtml}

      <section class="grid-5">${categoryCardsHtml}</section>

      <h2 class="section-title">Top Priority Quick Wins</h2>
      ${quickWinsHtml}

      ${detailedSectionsHtml}
    </main>

    <footer class="footer">
      <div>Report prepared by <strong>${safeAgencyName}</strong>${safeEmail ? ` (${safeEmail})` : ''}</div>
      <div>${showWatermark ? 'Generated offline with PageAudit Local' : `Confidential Client Audit · ${formattedDate}`}</div>
    </footer>
  </div>
</body>
</html>`;
}

/**
 * Generates a standalone White-Label HTML Client Report for a multi-page Bulk Site Audit.
 */
export function generateBulkWhiteLabelHtmlReport(
  summary: MultiPageSummary,
  branding: AgencyBranding,
  options?: { isDemoPreview?: boolean }
): string {
  const accent = sanitizeAccentColor(branding.accentColor);
  const safeAgencyName = escapeHtml(branding.agencyName.trim() || 'Digital Audit Studio');
  const safeClientName = escapeHtml(branding.clientName.trim() || 'Multi-Page Website');
  const safeEmail = escapeHtml(branding.agencyEmail.trim());
  const brandMetaHtml = buildBrandMetaHtml(branding.agencyWebsite, branding.agencyEmail);
  const safeLogo = sanitizeLogoDataUrl(branding.logoDataUrl);
  const safeProposalNote = escapeHtml(branding.proposalNote.trim());
  const formattedDate = formatReportDate(summary.auditedAt);
  const safeAverageScore = clampScore(summary.averageScore);

  const categoryCardsHtml = CATEGORY_ORDER.map((cat) => {
    const score = clampScore(summary.categoryAverages[cat]);
    const color = scoreColorHex(score);
    return `
      <div class="cat-card">
        <div class="cat-name">${escapeHtml(CATEGORY_LABELS[cat])}</div>
        <div class="cat-score" style="color:${color}">${score}<span style="font-size:13px;color:#94a3b8">/100</span></div>
        <div class="bar-bg"><div class="bar-fill" style="width:${score}%;background:${color}"></div></div>
        <div style="font-size:11px;color:#64748b;margin-top:6px">Site-wide average</div>
      </div>`;
  }).join('');

  const pagesTableRows = summary.reports
    .map(
      (r) => `
      <tr>
        <td><strong>${escapeHtml(r.fileName || r.pageUrl)}</strong><div style="font-size:11px;color:#64748b">${escapeHtml(r.preview.title || '(No title)')}</div></td>
        <td><strong style="color:${scoreColorHex(r.overallScore)}">${r.overallScore}/100 (${escapeHtml(r.overallGrade)})</strong></td>
        <td style="color:#b91c1c;font-weight:700">${r.counts.critical}</td>
        <td style="color:#b45309;font-weight:700">${r.counts.warning}</td>
        <td style="color:#047857;font-weight:700">${r.counts.pass}</td>
      </tr>`
    )
    .join('');

  const topIssuesRows = summary.topSiteWideIssues
    .map(
      (issue) => `
      <tr>
        <td><strong>${escapeHtml(issue.title)}</strong></td>
        <td>${escapeHtml(CATEGORY_LABELS[issue.category])}</td>
        <td>${severityBadgeHtml(issue.severity)}</td>
        <td><strong>${issue.affectedPages} / ${issue.totalPages} pages</strong></td>
      </tr>`
    )
    .join('');

  const showWatermark = !branding.hideWatermark || options?.isDemoPreview;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Site-Wide Bulk Audit Report — ${safeClientName}</title>
  <style>${buildReportCss(accent)}</style>
</head>
<body>
  <div class="sheet">
    ${
      options?.isDemoPreview
        ? `<div class="demo-banner">DEMO PREVIEW MODE — Upgrade to PageAudit Local Pro to audit and export your own multi-page client sites.</div>`
        : ''
    }
    <header class="header">
      <div class="header-top">
        <div class="brand">
          ${safeLogo ? `<img src="${safeLogo}" alt="${safeAgencyName} logo" class="brand-logo" />` : ''}
          <div>
            <div class="brand-name">${safeAgencyName}</div>
            ${brandMetaHtml ? `<div class="brand-meta">${brandMetaHtml}</div>` : ''}
          </div>
        </div>
        <div style="text-align:right;font-size:12px;color:#cbd5e1">
          <div>Prepared ${formattedDate}</div>
          <div style="font-size:14px;font-weight:700;color:#ffffff;margin-top:2px">Client: ${safeClientName}</div>
        </div>
      </div>
      <div class="hero-meta">
        <div>
          <h1 class="report-title">Site-Wide Multi-Page Audit Scorecard</h1>
          <div class="report-url">${summary.totalPages} HTML pages analyzed across 5 technical pillars</div>
        </div>
        <div class="score-pill">
          <div>
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#cbd5e1">Site Average</div>
            <div class="score-num" style="color:${scoreColorHex(safeAverageScore)}">${safeAverageScore}<span style="font-size:16px;color:#94a3b8">/100</span></div>
          </div>
          <span class="score-grade">Grade ${escapeHtml(summary.overallGrade)}</span>
        </div>
      </div>
    </header>
    <main class="content">
      ${
        safeProposalNote
          ? `<section class="proposal-box">
              <h3>Executive Summary &amp; Proposal Note</h3>
              <p>${safeProposalNote}</p>
            </section>`
          : ''
      }
      <div class="summary-strip">
        <span class="stat-chip">Pages Audited: ${summary.totalPages}</span>
        <span class="stat-chip" style="background:#fee2e2;color:#b91c1c">Total Critical: ${summary.totalCritical}</span>
        <span class="stat-chip" style="background:#fef3c7;color:#b45309">Total Warnings: ${summary.totalWarnings}</span>
        <span class="stat-chip" style="background:#d1fae5;color:#047857">Total Passed: ${summary.totalPassed}</span>
      </div>
      <section class="grid-5">${categoryCardsHtml}</section>

      <h2 class="section-title">Page-by-Page Breakdown</h2>
      <table>
        <thead>
          <tr><th>Page</th><th>Score</th><th>Critical</th><th>Warnings</th><th>Passed</th></tr>
        </thead>
        <tbody>${pagesTableRows}</tbody>
      </table>

      <h2 class="section-title">Top Recurring Site-Wide Issues</h2>
      <table>
        <thead>
          <tr><th>Issue</th><th>Category</th><th>Severity</th><th>Affected Pages</th></tr>
        </thead>
        <tbody>${topIssuesRows || '<tr><td colspan="4">No recurring issues detected across pages!</td></tr>'}</tbody>
      </table>
    </main>
    <footer class="footer">
      <div>Report prepared by <strong>${safeAgencyName}</strong>${safeEmail ? ` (${safeEmail})` : ''}</div>
      <div>${showWatermark ? 'Generated offline with PageAudit Local' : `Confidential Site Audit · ${formattedDate}`}</div>
    </footer>
  </div>
</body>
</html>`;
}

/**
 * Generates a Markdown audit checklist ready for GitHub Issues, Jira, Notion, or Upwork proposals.
 */
export function generateMarkdownReport(report: AuditReport): string {
  const lines: string[] = [];
  lines.push(`# Website Audit Report — ${report.pageUrl}`);
  lines.push('');
  lines.push(
    `**Overall Score:** ${report.overallScore}/100 (Grade **${report.overallGrade}**) | ` +
      `Critical: **${report.counts.critical}** · Warnings: **${report.counts.warning}** · Passed: **${report.counts.pass}**`
  );
  if (report.runtimePerf) {
    const rp = report.runtimePerf;
    const perfItems: string[] = [];
    if (rp.ttfbMs !== undefined) perfItems.push(`TTFB: **${rp.ttfbMs} ms**`);
    if (rp.domContentLoadedMs !== undefined)
      perfItems.push(`DOM Ready: **${rp.domContentLoadedMs} ms**`);
    if (rp.loadEventMs !== undefined) perfItems.push(`Full Load: **${rp.loadEventMs} ms**`);
    if (rp.transferSizeKB !== undefined)
      perfItems.push(`Transfer: **${rp.transferSizeKB.toFixed(1)} KB**`);
    lines.push(`**Live Browser Timing:** ${perfItems.join(' · ')}`);
  } else {
    lines.push('**Timing Scope:** Static HTML mode — use Bookmarklet for live TTFB/Load metrics.');
  }
  lines.push('');
  lines.push('## Pillar Scores');
  lines.push('');
  lines.push('| Pillar | Score | Grade | Critical | Warnings | Passed |');
  lines.push('| --- | ---: | :---: | ---: | ---: | ---: |');
  for (const cat of CATEGORY_ORDER) {
    const c = report.categories[cat];
    lines.push(
      `| ${CATEGORY_LABELS[cat]} | ${c.score}/100 | ${c.grade} | ${c.critical} | ${c.warnings} | ${c.passed} |`
    );
  }
  lines.push('');

  const failing = report.checks.filter((c) => c.severity !== 'pass');
  lines.push(`## Actionable Issues (${failing.length})`);
  lines.push('');

  if (failing.length === 0) {
    lines.push(`- [x] All ${report.counts.total} checks passed! Ready for launch.`);
  } else {
    for (const check of failing) {
      const icon = check.severity === 'critical' ? '[CRITICAL]' : '[WARNING]';
      lines.push(
        `- [ ] **${icon} ${check.title}** (${CATEGORY_LABELS[check.category]}) — ${check.summary}`
      );
      lines.push(`  - **Fix:** ${check.recommendation}`);
      if (check.fixSnippet) {
        lines.push('  ```html');
        for (const snippetLine of check.fixSnippet.split('\n')) {
          lines.push(`  ${snippetLine}`);
        }
        lines.push('  ```');
      }
    }
  }

  lines.push('');
  lines.push('---');
  lines.push('*Audited 100% locally in-browser with PageAudit Local (0 bytes uploaded).*');

  return lines.join('\n');
}

/**
 * Generates a safe, self-contained 1-click bookmarklet that captures the live rendered DOM
 * AND real Navigation Timing metrics (TTFB, DOM Ready, Full Load, Transfer Size) via
 * `performance.getEntriesByType('navigation')[0]`, copying everything directly to the clipboard
 * with `PAGEAUDIT_URL` and `PAGEAUDIT_PERF` markers.
 */
export function generateCaptureBookmarklet(): string {
  const script = `(function(){try{var perfComment='';try{var nav=(performance&&performance.getEntriesByType&&performance.getEntriesByType('navigation')[0])||null;if(nav){var p={};if(typeof nav.responseStart==='number'&&nav.responseStart>0){p.ttfbMs=Math.max(0,Math.round(nav.responseStart-(nav.requestStart||0)));}if(typeof nav.domContentLoadedEventEnd==='number'&&nav.domContentLoadedEventEnd>0){p.domContentLoadedMs=Math.max(0,Math.round(nav.domContentLoadedEventEnd));}if(typeof nav.loadEventEnd==='number'&&nav.loadEventEnd>0){p.loadEventMs=Math.max(0,Math.round(nav.loadEventEnd));}if(typeof nav.transferSize==='number'&&nav.transferSize>=0){p.transferSizeKB=Math.round((nav.transferSize/1024)*10)/10;}if(Object.keys(p).length>0){perfComment='<!-- PAGEAUDIT_PERF: '+JSON.stringify(p)+' -->\\n';}}}catch(_){}var html='<!-- PAGEAUDIT_URL: '+location.href+' -->\\n'+perfComment+'<!DOCTYPE html>\\n'+document.documentElement.outerHTML;var showToast=function(msg,bg){var d=document.createElement('div');d.textContent=msg;d.style.cssText='position:fixed;top:16px;right:16px;z-index:2147483647;background:'+bg+';color:#fff;padding:12px 16px;border-radius:10px;font:600 13px/1.4 system-ui,sans-serif;box-shadow:0 10px 25px rgba(0,0,0,.25)';document.body.appendChild(d);setTimeout(function(){d.remove();},3500);};var suffix=perfComment?' + live timing':'';if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(html).then(function(){showToast('PageAudit Local: DOM'+suffix+' copied ('+Math.round(html.length/1024)+' KB)! Paste into PageAudit Local.','#059669');}).catch(function(){var t=document.createElement('textarea');t.value=html;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();showToast('PageAudit Local: DOM'+suffix+' copied via fallback! Paste into PageAudit Local.','#059669');});}else{var t=document.createElement('textarea');t.value=html;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();showToast('PageAudit Local: DOM'+suffix+' copied! Paste into PageAudit Local.','#059669');}}catch(e){alert('PageAudit capture failed: '+e.message);}})();`;
  return `javascript:${script}`;
}
