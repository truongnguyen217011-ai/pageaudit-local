import { describe, expect, it } from 'vitest';
import { auditHtml, auditMultiplePages } from '../auditor';
import {
  escapeHtml,
  generateBulkWhiteLabelHtmlReport,
  generateCaptureBookmarklet,
  generateMarkdownReport,
  generateWhiteLabelHtmlReport,
  sanitizeAccentColor,
  sanitizeLogoDataUrl,
  sanitizeSafeUrl,
} from '../reportGenerator';
import { DEMO_BULK_PACK, DEMO_PROSPECT_SITE } from '../sampleSites';
import { AgencyBranding } from '../types';

const SAMPLE_BRANDING: AgencyBranding = {
  agencyName: 'Northstar Web Studio',
  agencyWebsite: 'https://northstarstudio.co',
  agencyEmail: 'hello@northstarstudio.co',
  accentColor: '#4f46e5',
  clientName: 'Apex Plumbing',
  proposalNote: 'We can fix all critical items in 48 hours.',
  hideWatermark: true,
};

describe('PageAudit Local — Report Generator & XSS Security', () => {
  it('escapes all dangerous HTML characters', () => {
    const payload = `<script>alert("xss" & '1')</script>\`backtick\``;
    const escaped = escapeHtml(payload);
    expect(escaped).not.toContain('<script>');
    expect(escaped).toContain('&lt;script&gt;');
    expect(escaped).toContain('&quot;xss&quot;');
    expect(escaped).toContain('&#39;1&#39;');
    expect(escaped).toContain('&amp;');
    expect(escaped).toContain('&#96;backtick&#96;');
  });

  it('sanitizes accent colors, URLs, and embedded logo data URLs strictly', () => {
    expect(sanitizeAccentColor('#0f766e')).toBe('#0f766e');
    expect(sanitizeAccentColor('red; background:url(javascript:alert(1))')).toBe('#4f46e5');

    expect(sanitizeSafeUrl('https://agency.co')).toBe('https://agency.co');
    expect(sanitizeSafeUrl('agency.co')).toBe('https://agency.co');
    expect(sanitizeSafeUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeSafeUrl('data:text/html,<script>alert(1)</script>')).toBe('');

    expect(sanitizeLogoDataUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(
      'data:image/png;base64,iVBORw0KGgo='
    );
    // Reject SVG data URLs to prevent script execution inside standalone HTML reports
    expect(
      sanitizeLogoDataUrl('data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+')
    ).toBe('');
  });

  it('prevents XSS injection from malicious audited HTML and malicious branding fields in standalone HTML reports', () => {
    const hostileHtml = `<!DOCTYPE html>
    <html>
      <head>
        <title>"><img src=x onerror=alert(1)></title>
        <meta name="description" content="<script>alert('desc')</script>" />
      </head>
      <body>
        <a href="javascript:alert('boom')">Click</a>
        <img src="x" />
      </body>
    </html>`;

    const hostileBranding: AgencyBranding = {
      agencyName: '<script>alert("agency")</script>Studio',
      agencyWebsite: 'javascript:alert(1)',
      agencyEmail: 'a@b.com"><script>alert(2)</script>',
      accentColor: '#000; } body { background:red }',
      clientName: '<img src=x onerror=alert(3)>',
      proposalNote: 'Fix now <script>evil()</script>',
      logoDataUrl: 'data:image/svg+xml;base64,PHN2Zz48c2NyaXB0PmFsZXJ0KDEpPC9zY3JpcHQ+PC9zdmc+',
      hideWatermark: true,
    };

    const report = auditHtml(hostileHtml, 'https://evil.example/?q=<script>alert(9)</script>');
    const output = generateWhiteLabelHtmlReport(report, hostileBranding);

    expect(output).not.toContain('<script>alert(');
    expect(output).not.toContain('<script>evil()</script>');
    expect(output).not.toContain('<img src=x onerror=');
    expect(output).not.toContain('href="javascript:alert(1)"');
    expect(output).not.toContain('data:image/svg+xml');
    expect(output).toContain('--accent: #4f46e5');
    expect(output).toContain('&lt;script&gt;alert(&quot;agency&quot;)&lt;/script&gt;Studio');
  });

  it('respects hideWatermark flag for Pro exports vs Demo Preview watermark', () => {
    const report = auditHtml(DEMO_PROSPECT_SITE.html, DEMO_PROSPECT_SITE.pageUrl);

    const proClean = generateWhiteLabelHtmlReport(report, SAMPLE_BRANDING, {
      isDemoPreview: false,
    });
    expect(proClean).not.toContain('Generated offline with PageAudit Local');
    expect(proClean).not.toContain('DEMO PREVIEW MODE');
    expect(proClean).toContain('Northstar Web Studio');

    const demoPreview = generateWhiteLabelHtmlReport(report, SAMPLE_BRANDING, {
      isDemoPreview: true,
    });
    expect(demoPreview).toContain('DEMO PREVIEW MODE');
    expect(demoPreview).toContain('Generated offline with PageAudit Local');
  });

  it('generates a clean Bulk Multi-Page White-Label HTML report with XSS protection', () => {
    const summary = auditMultiplePages(DEMO_BULK_PACK);
    const html = generateBulkWhiteLabelHtmlReport(summary, {
      ...SAMPLE_BRANDING,
      clientName: 'BrightDental <script>x</script>',
    });

    expect(html).toContain('Site-Wide Multi-Page Audit Scorecard');
    expect(html).toContain('index.html');
    expect(html).toContain('pricing.html');
    expect(html).toContain('blog-whitening.html');
    expect(html).not.toContain('<script>x</script>');
    expect(html).toContain('BrightDental &lt;script&gt;x&lt;/script&gt;');
  });

  it('generates Markdown checklist containing pillar table and actionable checkboxes', () => {
    const report = auditHtml(DEMO_PROSPECT_SITE.html, DEMO_PROSPECT_SITE.pageUrl);
    const md = generateMarkdownReport(report);

    expect(md).toContain('# Website Audit Report');
    expect(md).toContain('| Pillar | Score | Grade |');
    expect(md).toContain('- [ ] **[CRITICAL]');
    expect(md).toContain('```html');
  });

  it('generates a valid javascript: capture bookmarklet with PAGEAUDIT_URL and PAGEAUDIT_PERF Navigation Timing capture', () => {
    const code = generateCaptureBookmarklet();
    expect(code.startsWith('javascript:(function(){')).toBe(true);
    expect(code).toContain('PAGEAUDIT_URL:');
    expect(code).toContain('PAGEAUDIT_PERF:');
    expect(code).toContain("getEntriesByType('navigation')");
    expect(code).toContain('ttfbMs');
    expect(code).toContain('domContentLoadedMs');
    expect(code).toContain('loadEventMs');
    expect(code).toContain('transferSizeKB');
    expect(code).toContain('document.documentElement.outerHTML');
  });

  it('renders Live Browser Navigation Timing in HTML/Markdown reports when present, and Static HTML note when absent', () => {
    const liveReport = auditHtml(DEMO_PROSPECT_SITE.html, DEMO_PROSPECT_SITE.pageUrl);
    const liveHtml = generateWhiteLabelHtmlReport(liveReport, SAMPLE_BRANDING);
    expect(liveHtml).toContain('Live Browser Navigation Timing');
    expect(liveHtml).toContain('1,280 ms');
    expect(liveHtml).toContain('4,120 ms');
    expect(liveHtml).toContain('418.5 KB');

    const liveMd = generateMarkdownReport(liveReport);
    expect(liveMd).toContain('Live Browser Timing');
    expect(liveMd).toContain('1280 ms');

    const staticReport = auditHtml('<!DOCTYPE html><html lang="en"><head><title>Static Page Test Title</title></head><body><main><h1>Hello</h1></main></body></html>');
    const staticHtml = generateWhiteLabelHtmlReport(staticReport, SAMPLE_BRANDING);
    expect(staticHtml).toContain('Static HTML mode');
    expect(staticHtml).not.toContain('Live Browser Navigation Timing');

    const staticMd = generateMarkdownReport(staticReport);
    expect(staticMd).toContain('Static HTML mode');
  });

  it('hardens logo whitespace, non-base64 SVG data URLs, email mailto links, missing websites, and invalid dates', () => {
    expect(sanitizeLogoDataUrl('data:image/svg+xml,<svg onload=alert(1)>')).toBe('');
    expect(sanitizeLogoDataUrl('data:image/png;base64,iVBOR\n w0KGgo=')).toBe(
      'data:image/png;base64,iVBORw0KGgo='
    );

    const report = auditHtml(DEMO_PROSPECT_SITE.html, DEMO_PROSPECT_SITE.pageUrl);
    const badDateReport = { ...report, auditedAt: 'not-a-valid-date', overallScore: 150 };

    const htmlNoWebsite = generateWhiteLabelHtmlReport(badDateReport, {
      ...SAMPLE_BRANDING,
      agencyWebsite: '',
      agencyEmail: 'hello@agency.co',
    });
    expect(htmlNoWebsite).not.toContain('Invalid Date');
    expect(htmlNoWebsite).toContain('<div class="brand-meta"><a href="mailto:hello@agency.co">hello@agency.co</a></div>');
    expect(htmlNoWebsite).toContain('100<span style="font-size:16px;color:#94a3b8">/100</span>');

    const htmlBadEmail = generateWhiteLabelHtmlReport(report, {
      ...SAMPLE_BRANDING,
      agencyWebsite: '',
      agencyEmail: 'javascript:alert(1)',
    });
    expect(htmlBadEmail).not.toContain('href="mailto:javascript:alert(1)"');
  });
});
