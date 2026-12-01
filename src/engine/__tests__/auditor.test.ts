import { describe, expect, it } from 'vitest';
import {
  auditHtml,
  auditMultiplePages,
  computeGrade,
  parseRuntimePerfMarker,
} from '../auditor';
import {
  DEMO_BULK_PACK,
  DEMO_OPTIMIZED_SAAS,
  DEMO_PROSPECT_SITE,
} from '../sampleSites';

describe('PageAudit Local — Core Audit Engine (37 Checks across 5 Pillars)', () => {
  it('runs 37 checks covering all 5 required pillars', () => {
    const report = auditHtml(DEMO_OPTIMIZED_SAAS.html, DEMO_OPTIMIZED_SAAS.pageUrl);
    expect(report.checks.length).toBe(37);
    expect(report.categories.seo.total).toBe(10);
    expect(report.categories.social.total).toBe(7);
    expect(report.categories.accessibility.total).toBe(7);
    expect(report.categories.performance.total).toBe(7);
    expect(report.categories.security.total).toBe(6);
    expect(report.counts.total).toBe(report.checks.length);
  });

  it('scores Demo 2 (Optimized SaaS) as A+ (>= 95) and Demo 1 (Broken Prospect) significantly lower (<= 65)', () => {
    const good = auditHtml(DEMO_OPTIMIZED_SAAS.html, DEMO_OPTIMIZED_SAAS.pageUrl);
    const bad = auditHtml(DEMO_PROSPECT_SITE.html, DEMO_PROSPECT_SITE.pageUrl);

    expect(good.overallScore).toBeGreaterThanOrEqual(95);
    expect(good.overallGrade).toBe('A+');
    expect(good.counts.critical).toBe(0);

    expect(bad.overallScore).toBeLessThanOrEqual(61);
    expect(bad.overallScore).toBeGreaterThanOrEqual(45);
    expect(bad.overallGrade).toBe('D');
    expect(bad.counts.critical).toBeGreaterThanOrEqual(6);
    expect(bad.quickWins.length).toBeGreaterThan(0);
  });

  it('flags Technical SEO issues accurately (missing title/description, noindex, skipped headings, invalid JSON-LD)', () => {
    const html = `<!DOCTYPE html>
    <html lang="en">
      <head>
        <meta name="robots" content="noindex, nofollow" />
        <script type="application/ld+json">{ invalid json here </script>
      </head>
      <body>
        <main>
          <h1>Main Heading</h1>
          <h3>Skipped H2 Heading</h3>
          <p>Short text.</p>
        </main>
      </body>
    </html>`;

    const report = auditHtml(html, 'https://test-seo.example/');
    const byId = Object.fromEntries(report.checks.map((c) => [c.id, c]));

    expect(byId['seo-title'].severity).toBe('critical');
    expect(byId['seo-meta-description'].severity).toBe('critical');
    expect(byId['seo-viewport'].severity).toBe('critical');
    expect(byId['seo-robots'].severity).toBe('critical');
    expect(byId['seo-heading-hierarchy'].severity).toBe('warning');
    expect(byId['seo-structured-data'].severity).toBe('critical');
    expect(byId['seo-word-count'].severity).toBe('critical');
    expect(byId['seo-canonical'].severity).toBe('warning');
  });

  it('extracts Social & OpenGraph metadata and flags relative og:image URLs', () => {
    const html = `<!DOCTYPE html>
    <html lang="en">
      <head>
        <title>Awesome Launch Page for Developers</title>
        <meta property="og:title" content="Launch Title" />
        <meta property="og:description" content="Launch description" />
        <meta property="og:image" content="/relative-cover.png" />
        <meta name="twitter:card" content="summary" />
      </head>
      <body><main><h1>Hello</h1></main></body>
    </html>`;

    const report = auditHtml(html, 'https://launch.example.com/start');
    const byId = Object.fromEntries(report.checks.map((c) => [c.id, c]));

    expect(byId['social-og-title'].severity).toBe('pass');
    expect(byId['social-og-description'].severity).toBe('pass');
    expect(byId['social-og-image'].severity).toBe('warning');
    expect(byId['social-og-url'].severity).toBe('warning');
    expect(byId['social-og-type'].severity).toBe('warning');
    expect(byId['social-twitter-card'].severity).toBe('pass');
    expect(report.preview.ogTitle).toBe('Launch Title');
    expect(report.preview.twitterCard).toBe('summary');
    expect(report.preview.domain).toBe('launch.example.com');
  });

  it('detects WCAG 2.1 Accessibility violations accurately', () => {
    const html = `<!DOCTYPE html>
    <html>
      <head><title>Accessible Test</title></head>
      <body>
        <div>
          <img src="photo.jpg" />
          <a href="/social"><svg></svg></a>
          <button><svg></svg></button>
          <input type="text" name="email" placeholder="Email" />
          <div tabindex="5">Bad focus order</div>
        </div>
      </body>
    </html>`;

    const report = auditHtml(html);
    const byId = Object.fromEntries(report.checks.map((c) => [c.id, c]));

    expect(byId['a11y-html-lang'].severity).toBe('critical');
    expect(byId['a11y-img-alt'].severity).toBe('critical');
    expect(byId['a11y-img-alt'].count).toBe(1);
    expect(byId['a11y-form-labels'].severity).toBe('critical');
    expect(byId['a11y-empty-links'].severity).toBe('critical');
    expect(byId['a11y-empty-buttons'].severity).toBe('critical');
    expect(byId['a11y-positive-tabindex'].severity).toBe('warning');
    expect(byId['a11y-landmarks'].severity).toBe('warning');
  });

  it('passes WCAG form label checks when inputs use <label for>, wrapping <label>, or aria-label', () => {
    const html = `<!DOCTYPE html>
    <html lang="en">
      <body>
        <header><nav><a href="/">Home</a></nav></header>
        <main>
          <form>
            <label for="f1">Name</label>
            <input id="f1" type="text" />
            <label>Phone <input type="tel" /></label>
            <input type="search" aria-label="Search site" />
            <input type="hidden" name="csrf" value="abc" />
            <button type="submit">Submit</button>
          </form>
        </main>
      </body>
    </html>`;

    const report = auditHtml(html);
    const byId = Object.fromEntries(report.checks.map((c) => [c.id, c]));
    expect(byId['a11y-form-labels'].severity).toBe('pass');
    expect(byId['a11y-empty-buttons'].severity).toBe('pass');
    expect(byId['a11y-landmarks'].severity).toBe('pass');
  });

  it('detects Performance Hygiene issues (render-blocking head scripts, missing dimensions, no lazy loading, inline style bloat)', () => {
    const repeatedStyledDivs = Array.from(
      { length: 28 },
      (_, i) => `<div style="color:red;padding:${i}px">Item ${i}</div>`
    ).join('');

    const html = `<!DOCTYPE html>
    <html lang="en">
      <head>
        <script src="/blocking-1.js"></script>
        <script src="/blocking-2.js"></script>
      </head>
      <body>
        <main>
          <img src="/1.jpg" alt="One" />
          <img src="/2.jpg" alt="Two" />
          <img src="/3.jpg" alt="Three" />
          ${repeatedStyledDivs}
        </main>
      </body>
    </html>`;

    const report = auditHtml(html);
    const byId = Object.fromEntries(report.checks.map((c) => [c.id, c]));

    expect(byId['perf-render-blocking-scripts'].severity).toBe('critical');
    expect(byId['perf-render-blocking-scripts'].count).toBe(2);
    expect(byId['perf-img-dimensions'].severity).toBe('warning');
    expect(byId['perf-img-dimensions'].count).toBe(3);
    expect(byId['perf-img-lazy'].severity).toBe('warning');
    expect(byId['perf-inline-style-bloat'].severity).toBe('critical');
  });

  it('detects Security & Trust issues (target=_blank without noopener, mixed content, javascript: href, missing favicon, TODO/localhost leaks)', () => {
    const html = `<html>
      <head>
        <!-- FIXME: remove debug password before production -->
        <script src="http://insecure.cdn.example/app.js" defer></script>
      </head>
      <body>
        <a href="https://external.example" target="_blank">External</a>
        <a href="javascript:alert(1)">Bad Link</a>
        <a href="http://localhost:8080/admin">Admin</a>
      </body>
    </html>`;

    const report = auditHtml(html, 'https://secure-client.com/');
    const byId = Object.fromEntries(report.checks.map((c) => [c.id, c]));

    expect(byId['sec-blank-noopener'].severity).toBe('warning');
    expect(byId['sec-mixed-content'].severity).toBe('critical');
    expect(byId['sec-javascript-href'].severity).toBe('critical');
    expect(byId['sec-favicon'].severity).toBe('warning');
    expect(byId['sec-debug-leaks'].severity).toBe('critical');
    expect(byId['sec-doctype-charset'].severity).toBe('warning');
  });

  it('auto-extracts pageUrl from PAGEAUDIT_URL bookmarklet comment marker when explicit URL is omitted', () => {
    const html = `<!-- PAGEAUDIT_URL: https://staging.myclient.io/pricing -->
    <!DOCTYPE html><html lang="en"><head><title>Pricing Plans for Teams</title></head><body><main><h1>Pricing</h1></main></body></html>`;

    const report = auditHtml(html);
    expect(report.pageUrl).toBe('https://staging.myclient.io/pricing');
    expect(report.preview.domain).toBe('staging.myclient.io');
    // PAGEAUDIT_URL marker itself must NOT trigger debug comment leak check
    const leakCheck = report.checks.find((c) => c.id === 'sec-debug-leaks');
    expect(leakCheck?.severity).toBe('pass');
  });

  it('aggregates multi-page bulk audits cleanly with recurring site-wide issues', () => {
    const summary = auditMultiplePages(DEMO_BULK_PACK);
    expect(summary.totalPages).toBe(3);
    expect(summary.reports).toHaveLength(3);
    expect(summary.averageScore).toBeGreaterThan(0);
    expect(summary.averageScore).toBeLessThanOrEqual(100);
    expect(summary.lowestScoringPage).not.toBeNull();
    expect(summary.highestScoringPage).not.toBeNull();
    expect(summary.lowestScoringPage!.overallScore).toBeLessThanOrEqual(
      summary.highestScoringPage!.overallScore
    );
    // All 3 demo bulk pages share the same render-blocking <script src="/js/analytics-bundle.js">
    const blockingIssue = summary.topSiteWideIssues.find(
      (i) => i.checkId === 'perf-render-blocking-scripts'
    );
    expect(blockingIssue).toBeDefined();
    expect(blockingIssue?.affectedPages).toBe(3);
  });

  it('computes expected letter grades across boundaries', () => {
    expect(computeGrade(98)).toBe('A+');
    expect(computeGrade(90)).toBe('A');
    expect(computeGrade(80)).toBe('B');
    expect(computeGrade(65)).toBe('C');
    expect(computeGrade(50)).toBe('D');
    expect(computeGrade(30)).toBe('F');
  });

  it('executes all 37 checks cleanly on empty, whitespace, malformed, and headless/bodyless HTML', () => {
    const edgeInputs = [
      '',
      '   \n\t  ',
      '<<<div unclosed <img src="broken" <script>not closed',
      '<p>Fragment without html, head, or body tags</p>',
    ];

    for (const input of edgeInputs) {
      const report = auditHtml(input);
      expect(report.checks).toHaveLength(37);
      expect(report.counts.total).toBe(37);
      expect(report.overallScore).toBeGreaterThanOrEqual(0);
      expect(report.overallScore).toBeLessThanOrEqual(100);
    }
  });

  it('handles UPPERCASE HTML tags and attributes accurately', () => {
    const html = `<!DOCTYPE HTML>
    <HTML LANG="EN">
      <HEAD>
        <META CHARSET="UTF-8" />
        <META NAME="VIEWPORT" CONTENT="width=device-width, initial-scale=1.0" />
        <TITLE>Uppercase Document Title For Full SEO Testing</TITLE>
        <META NAME="DESCRIPTION" CONTENT="This uppercase meta description is carefully written to sit right inside the optimal 120 to 160 character window for search engines." />
        <LINK REL="CANONICAL" HREF="https://upper.example.com/" />
        <LINK REL="ICON SHORTCUT" HREF="/favicon.ico" />
        <META PROPERTY="OG:TITLE" CONTENT="Upper OG" />
        <META PROPERTY="OG:DESCRIPTION" CONTENT="Upper OG desc" />
        <META PROPERTY="OG:IMAGE" CONTENT="https://upper.example.com/og.png" />
        <META PROPERTY="OG:URL" CONTENT="https://upper.example.com/" />
        <META PROPERTY="OG:TYPE" CONTENT="website" />
        <META NAME="TWITTER:CARD" CONTENT="summary_large_image" />
        <META NAME="TWITTER:IMAGE" CONTENT="https://upper.example.com/og.png" />
        <SCRIPT TYPE="APPLICATION/LD+JSON">[{"@context":"https://schema.org","@type":"Organization","name":"Upper"}]</SCRIPT>
      </HEAD>
      <BODY>
        <HEADER><NAV><A HREF="https://ext.example" TARGET="_BLANK" REL="NOOPENER">Ext</A></NAV></HEADER>
        <MAIN><H1>Uppercase Main Heading</H1></MAIN>
      </BODY>
    </HTML>`;

    const report = auditHtml(html, 'https://upper.example.com/');
    const byId = Object.fromEntries(report.checks.map((c) => [c.id, c]));

    expect(report.checks).toHaveLength(37);
    expect(byId['seo-title'].severity).toBe('pass');
    expect(byId['seo-meta-description'].severity).toBe('pass');
    expect(byId['seo-canonical'].severity).toBe('pass');
    expect(byId['seo-structured-data'].severity).toBe('pass');
    expect(byId['seo-structured-data'].summary).toContain('Organization');
    expect(byId['a11y-html-lang'].severity).toBe('pass');
    expect(byId['sec-blank-noopener'].severity).toBe('pass');
    expect(byId['sec-favicon'].severity).toBe('pass');
    expect(byId['sec-doctype-charset'].severity).toBe('pass');
  });

  it('handles large HTML payloads (>260 KB and >2,500 DOM nodes) without throwing and flags both perf checks', () => {
    const manyItems = Array.from(
      { length: 2600 },
      (_, i) => `<div class="row"><span>Row item number ${i} with descriptive text padding to exceed 260 kilobytes quickly</span></div>`
    ).join('\n');
    const largeHtml = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Large Payload Stress Test Page Title</title></head><body><main><h1>Stress Test</h1>${manyItems}</main></body></html>`;

    const report = auditHtml(largeHtml);
    const byId = Object.fromEntries(report.checks.map((c) => [c.id, c]));

    expect(report.checks).toHaveLength(37);
    expect(byId['perf-dom-size'].severity).toBe('critical');
    expect(byId['perf-html-size'].severity).toBe('critical');
  });

  it('does not mistake inline <svg><title> for a document <title> tag', () => {
    const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"></head><body><main><svg><title>Decorative Icon Title Inside SVG</title></svg><h1>Hello</h1></main></body></html>`;
    const report = auditHtml(html);
    const titleCheck = report.checks.find((c) => c.id === 'seo-title');
    expect(titleCheck?.severity).toBe('critical');
  });

  it('handles links with decorative + descriptive images, dangling aria-labelledby, primitive JSON-LD, http canonicals, and untrusted PAGEAUDIT_URL markers', () => {
    const html = `<!-- PAGEAUDIT_URL: javascript:alert(1) -->
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <title>Edge Case Regression Coverage Page Title</title>
        <link rel="canonical" href="http://legacy-canonical.example/" />
        <script type="application/ld+json">null</script>
      </head>
      <body>
        <main>
          <a href="/"><img src="/dec.svg" alt="" /><img src="/logo.png" alt="Brand Home" /></a>
          <input type="text" aria-labelledby="missing-id" />
        </main>
      </body>
    </html>`;

    const report = auditHtml(html, 'https://secure.example.com/');
    const byId = Object.fromEntries(report.checks.map((c) => [c.id, c]));

    // Link has a descriptive 2nd image -> should pass
    expect(byId['a11y-empty-links'].severity).toBe('pass');
    // Dangling aria-labelledby -> should fail form labels check
    expect(byId['a11y-form-labels'].severity).toBe('critical');
    // Primitive JSON-LD ("null") -> should be flagged as invalid JSON-LD
    expect(byId['seo-structured-data'].severity).toBe('critical');
    // Metadata <link rel="canonical" href="http://..."> is not an active mixed-content asset
    expect(byId['sec-mixed-content'].severity).toBe('pass');

    // Untrusted javascript: PAGEAUDIT_URL marker must be ignored when explicit URL is omitted
    const markerReport = auditHtml(`<!-- PAGEAUDIT_URL: javascript:alert(1) --><html><body></body></html>`);
    expect(markerReport.pageUrl).toBe('Pasted HTML Snapshot');
  });

  it('strictly parses PAGEAUDIT_PERF bookmarklet metrics and rejects malformed or untrusted payloads', () => {
    const valid = parseRuntimePerfMarker(
      '<!-- PAGEAUDIT_PERF: {"ttfbMs":245.6,"domContentLoadedMs":812.2,"loadEventMs":1490.4,"transferSizeKB":128.44} --><html></html>'
    );
    expect(valid).toEqual({
      ttfbMs: 246,
      domContentLoadedMs: 812,
      loadEventMs: 1490,
      transferSizeKB: 128.4,
    });

    // Partial + invalid fields mixed -> only valid finite non-negative fields survive
    const mixed = parseRuntimePerfMarker(
      '<!-- PAGEAUDIT_PERF: {"ttfbMs":-50,"domContentLoadedMs":"999","loadEventMs":1200,"transferSizeKB":999999999} -->'
    );
    expect(mixed).toEqual({ loadEventMs: 1200 });

    // Malformed JSON, arrays, non-numeric, or out-of-range -> undefined
    expect(parseRuntimePerfMarker('<!-- PAGEAUDIT_PERF: {not valid json} -->')).toBeUndefined();
    expect(parseRuntimePerfMarker('<!-- PAGEAUDIT_PERF: {"ttfbMs":"<script>alert(1)</script>"} -->')).toBeUndefined();
    expect(parseRuntimePerfMarker('<!-- PAGEAUDIT_PERF: {"ttfbMs":99999999,"loadEventMs":-1} -->')).toBeUndefined();
    expect(parseRuntimePerfMarker('<!DOCTYPE html><html></html>')).toBeUndefined();
  });

  it('evaluates Real Runtime Timing thresholds in Performance pillar and labels Static HTML mode honestly', () => {
    const baseBody = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Runtime Timing Test Title</title></head><body><main><h1>Timing</h1></main></body></html>`;

    // 1. Static HTML mode (no PAGEAUDIT_PERF)
    const staticReport = auditHtml(baseBody);
    expect(staticReport.runtimePerf).toBeUndefined();
    const staticCheck = staticReport.checks.find((c) => c.id === 'perf-runtime-timing');
    expect(staticCheck?.severity).toBe('pass');
    expect(staticCheck?.weight).toBe(0);
    expect(staticCheck?.summary).toContain('Static HTML mode');

    // 2. Fast Live Capture -> pass
    const fastReport = auditHtml(
      `<!-- PAGEAUDIT_URL: https://fast.example.com/ -->\n<!-- PAGEAUDIT_PERF: {"ttfbMs":210,"domContentLoadedMs":640,"loadEventMs":1180,"transferSizeKB":84.2} -->\n${baseBody}`
    );
    expect(fastReport.runtimePerf).toEqual({
      ttfbMs: 210,
      domContentLoadedMs: 640,
      loadEventMs: 1180,
      transferSizeKB: 84.2,
    });
    const fastCheck = fastReport.checks.find((c) => c.id === 'perf-runtime-timing');
    expect(fastCheck?.severity).toBe('pass');
    expect(fastCheck?.summary).toContain('210 ms');
    // Must not trigger debug comment leak check
    expect(fastReport.checks.find((c) => c.id === 'sec-debug-leaks')?.severity).toBe('pass');

    // 3. Moderate Live Capture -> warning
    const warnReport = auditHtml(
      `<!-- PAGEAUDIT_PERF: {"ttfbMs":1150,"domContentLoadedMs":2100,"loadEventMs":3100,"transferSizeKB":320} -->\n${baseBody}`
    );
    expect(warnReport.checks.find((c) => c.id === 'perf-runtime-timing')?.severity).toBe('warning');

    // 4. Slow Live Capture -> critical
    const critReport = auditHtml(
      `<!-- PAGEAUDIT_PERF: {"ttfbMs":2400,"domContentLoadedMs":4200,"loadEventMs":6500,"transferSizeKB":1250} -->\n${baseBody}`
    );
    expect(critReport.checks.find((c) => c.id === 'perf-runtime-timing')?.severity).toBe('critical');

    // 5. Demo 1 includes realistic live timing capture immediately
    const demo1 = auditHtml(DEMO_PROSPECT_SITE.html, DEMO_PROSPECT_SITE.pageUrl);
    expect(demo1.runtimePerf?.ttfbMs).toBe(1280);
    expect(demo1.runtimePerf?.loadEventMs).toBe(4120);
  });
});
