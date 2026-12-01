export interface SampleSite {
  id: string;
  label: string;
  badge: string;
  pageUrl: string;
  fileName: string;
  html: string;
}

/**
 * Demo 1: Realistic Broken Local Business / Agency Prospect Site
 * Designed to score around ~50-56/100 (Grade D) to show an eye-opening client audit immediately.
 */
export const DEMO_PROSPECT_SITE: SampleSite = {
  id: 'demo-prospect',
  label: 'Broken Local Business Prospect',
  badge: 'Grade D Demo',
  pageUrl: 'https://apexplumbing-austin.com/',
  fileName: 'apexplumbing-index.html',
  html: `<!-- PAGEAUDIT_URL: https://apexplumbing-austin.com/ -->
<!-- PAGEAUDIT_PERF: {"ttfbMs":1280,"domContentLoadedMs":2450,"loadEventMs":4120,"transferSizeKB":418.5} -->
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Apex Plumbing &amp; HVAC — 24/7 Emergency Plumbers Austin</title>
  <link rel="icon" href="/favicon.ico" />
  <!-- TODO: remember to clean up staging notes before launch -->
  <script src="https://cdn.example.com/jquery-3.6.0.min.js"></script>
  <script src="/js/legacy-slider.js"></script>
  <meta property="og:title" content="Apex Plumbing Austin" />
  <meta property="og:type" content="website" />
</head>
<body>
  <header>
    <nav class="top-nav">
      <a href="/book-now">Book Online</a>
      <a href="https://facebook.com/apexplumbing" target="_blank">Facebook</a>
      <button class="menu-toggle" type="button" aria-label="Toggle Menu">Menu</button>
    </nav>
  </header>

  <main>
    <div class="hero" style="background:#eee;padding:40px;">
      <h1>24/7 Emergency Plumbers in Austin, TX</h1>
      <h3>Fast Drain Cleaning, Water Heaters &amp; Leak Detection</h3>
      <p>Apex Plumbing &amp; HVAC has served Austin homeowners and commercial properties since 2011. Our licensed technicians arrive on time with fully stocked service vans for pipe repairs, tankless water heater installations, sewer line camera inspections, and emergency slab leak remediation across Travis and Williamson counties.</p>
      <p>Whether you have a burst pipe at midnight, low water pressure, a clogged main sewer line, or an aging HVAC furnace before winter, our insured crew gives upfront flat-rate quotes before any wrench turns. We back every repair with a two-year parts and labor guarantee and offer same-day emergency dispatch seven days a week.</p>
      <p>Customers choose Apex Plumbing because we respect your home, wear boot covers, clean up every work area, and communicate clearly from dispatch to final inspection. Call our Austin dispatch center or submit the quick callback form below to reserve your arrival window today.</p>
      <img src="/images/hero-plumber-van.jpg" />
      <img src="/images/water-heater-install.jpg" />
      <img src="/images/drain-cleaning.jpg" />
      <img src="/images/five-star-reviews.jpg" />
    </div>

    <section class="services">
      <h2>Our Commercial Plumbing Services</h2>
      <p>From restaurant grease trap maintenance to multi-family hydro-jetting and backflow prevention testing, Apex keeps local businesses compliant and running smoothly. Request a custom preventative maintenance plan tailored to your building schedule.</p>
      <a href="https://yelp.com/biz/apex-plumbing" target="_blank">Read our Yelp Reviews</a>
    </section>

    <form action="/submit-lead" method="post">
      <input type="text" name="full_name" placeholder="Your Full Name" />
      <input type="tel" name="phone" placeholder="Phone Number" />
      <button type="submit">Request Callback</button>
    </form>
  </main>
</body>
</html>`,
};

/**
 * Demo 2: Well-Optimized SaaS Landing Page
 * Designed to score 95-100/100 (Grade A+) so visitors see the contrast immediately.
 */
export const DEMO_OPTIMIZED_SAAS: SampleSite = {
  id: 'demo-saas',
  label: 'Optimized SaaS Landing Page',
  badge: 'Grade A+ Demo',
  pageUrl: 'https://metricflow.io/',
  fileName: 'metricflow-home.html',
  html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MetricFlow — Real-Time SaaS Revenue Analytics Platform</title>
  <meta name="description" content="Track MRR, net revenue retention, cohort churn, and Stripe billing health in real time. Built for lean SaaS founders and finance teams with zero SQL setup." />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://metricflow.io/" />
  <link rel="icon" type="image/svg+xml" href="https://metricflow.io/favicon.svg" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="MetricFlow" />
  <meta property="og:url" content="https://metricflow.io/" />
  <meta property="og:title" content="MetricFlow — Real-Time SaaS Revenue Analytics" />
  <meta property="og:description" content="Connect Stripe or Paddle in 60 seconds for automated MRR, cohort retention, and investor-ready SaaS dashboards." />
  <meta property="og:image" content="https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="MetricFlow — Real-Time SaaS Revenue Analytics" />
  <meta name="twitter:description" content="Automated MRR, churn alerts, and cohort retention dashboards for modern SaaS teams." />
  <meta name="twitter:image" content="https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80" />
  <link rel="stylesheet" href="https://metricflow.io/assets/app.min.css" />
  <script src="https://metricflow.io/assets/app.min.js" defer></script>
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "MetricFlow",
    "applicationCategory": "BusinessApplication",
    "operatingSystem": "Web",
    "url": "https://metricflow.io/"
  }
  </script>
</head>
<body>
  <header>
    <nav aria-label="Primary Navigation">
      <a href="https://metricflow.io/">MetricFlow</a>
      <a href="https://metricflow.io/pricing">Pricing</a>
      <a href="https://metricflow.io/docs" target="_blank" rel="noopener noreferrer">Documentation</a>
      <button type="button" aria-label="Toggle dark mode">Theme</button>
    </nav>
  </header>

  <main id="content">
    <section>
      <h1>Real-Time Revenue Analytics Built for Modern SaaS Teams</h1>
      <p>MetricFlow turns raw Stripe, Paddle, and Lemon Squeezy billing events into crystal-clear Monthly Recurring Revenue (MRR), net dollar retention, expansion revenue, and involuntary churn alerts within sixty seconds of connecting your account.</p>
      <p>Instead of wrestling with fragile spreadsheets every Monday morning before your leadership standup, your founders, growth leads, and investors get one trusted source of truth updated continuously with zero engineering maintenance.</p>
      <img src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80" alt="MetricFlow MRR and cohort retention dashboard" width="1200" height="675" />
    </section>

    <section>
      <h2>Why Growing Software Teams Switch to MetricFlow</h2>
      <h3>Instant Cohort Retention &amp; Churn Diagnostics</h3>
      <p>Pinpoint which acquisition channels produce long-term annual subscribers and get instant Slack notifications when high-value enterprise accounts experience failed invoice payments or seat downgrades.</p>
      <img src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80" alt="Automated SaaS cohort table showing net dollar retention" width="800" height="500" loading="lazy" />

      <h3>Investor-Ready Monthly Exports in One Click</h3>
      <p>Generate clean board-ready PDF summaries covering ARR growth, quick ratio, LTV to CAC efficiency, and runway projections without manually copying charts across slide decks. Every calculation follows standard SaaS GAAP definitions audited by fractional CFOs.</p>
      <img src="https://images.unsplash.com/photo-1543286386-713bdd548da4?auto=format&fit=crop&w=800&q=80" alt="Executive board report preview generated by MetricFlow" width="800" height="500" loading="lazy" />

      <h2>Start Your Free 14-Day Workspace</h2>
      <p>Connect your billing provider in read-only mode with zero credit card required. Join over 2,400 indie founders and B2B SaaS finance teams tracking more than $180M in combined recurring revenue.</p>
      <form action="/signup" method="post">
        <label for="work-email">Work Email Address</label>
        <input id="work-email" type="email" name="email" autocomplete="email" required />
        <button type="submit">Create Free Workspace</button>
      </form>
    </section>
  </main>

  <footer>
    <p>© 2026 MetricFlow Inc. All rights reserved.</p>
  </footer>
</body>
</html>`,
};

/**
 * Demo 3: 3-Page Site Pack (Home + Pricing + Blog) for Bulk Multi-Page Site Audit preview.
 */
export const DEMO_BULK_PACK: Array<{ fileName: string; pageUrl: string; html: string }> = [
  {
    fileName: 'index.html',
    pageUrl: 'https://brightdental-studio.com/',
    html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BrightDental Studio — Cosmetic &amp; Family Dentistry</title>
  <meta name="description" content="Award-winning family and cosmetic dental care in Seattle. Same-day emergency appointments, Invisalign aligners, and gentle hygiene visits." />
  <link rel="canonical" href="https://brightdental-studio.com/" />
  <link rel="icon" href="/favicon.ico" />
  <meta property="og:title" content="BrightDental Studio Seattle" />
  <meta property="og:description" content="Modern cosmetic and family dentistry with transparent pricing." />
  <script src="/js/analytics-bundle.js"></script>
</head>
<body>
  <header><nav><a href="/">Home</a> <a href="/pricing.html">Pricing</a> <a href="/blog-whitening.html">Blog</a></nav></header>
  <main>
    <h1>Gentle Modern Dentistry in Downtown Seattle</h1>
    <p>BrightDental Studio combines digital 3D imaging, transparent upfront pricing, and calming treatment suites to make dental visits genuinely stress-free for adults and children alike. Our experienced doctors provide preventive cleanings, Invisalign clear aligners, porcelain veneers, dental implants, and same-day emergency relief.</p>
    <p>We accept most major PPO insurance plans and offer an in-house wellness membership for uninsured patients with zero hidden fees. Book online in under sixty seconds and enjoy complimentary noise-canceling headphones during every appointment.</p>
    <h2>Patient-First Dental Treatments</h2>
    <p>Every visit begins with a thorough digital scan so you can view high-resolution images of your teeth alongside your dentist and make informed care decisions at your own pace.</p>
    <img src="/img/clinic-lobby.jpg" alt="BrightDental modern clinic reception" width="800" height="500" />
    <img src="/img/dentist-consult.jpg" width="600" height="400" />
    <a href="https://instagram.com/brightdental" target="_blank">Follow us on Instagram</a>
  </main>
</body>
</html>`,
  },
  {
    fileName: 'pricing.html',
    pageUrl: 'https://brightdental-studio.com/pricing',
    html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Pricing</title>
  <link rel="icon" href="/favicon.ico" />
  <script src="/js/analytics-bundle.js"></script>
</head>
<body>
  <header><nav><a href="/">Home</a> <a href="/pricing.html">Pricing</a></nav></header>
  <main>
    <h1>Transparent Dental Pricing &amp; Membership Plans</h1>
    <h3>No Surprise Bills After Your Visit</h3>
    <p>We publish clear upfront estimates for cleanings, exams, digital X-rays, teeth whitening, and Invisalign treatment so you always know what to expect before sitting in the chair.</p>
    <p>Our Annual Smile Membership covers two comprehensive cleanings, routine exams, unlimited emergency X-rays, and 15% savings on restorative treatments for one simple yearly fee. Families can bundle additional members at a discounted rate with no waiting periods or annual maximums.</p>
    <img src="/img/pricing-card.jpg" />
    <form action="/quote">
      <input type="email" name="email" placeholder="Email for insurance check" />
      <button type="submit">Verify Coverage</button>
    </form>
  </main>
</body>
</html>`,
  },
  {
    fileName: 'blog-whitening.html',
    pageUrl: 'https://brightdental-studio.com/blog/safe-teeth-whitening',
    html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Dentist Guide to Safe Teeth Whitening Without Sensitivity</title>
  <meta name="description" content="Learn how professional in-office teeth whitening compares to drugstore strips, how to protect tooth enamel, and tips to keep your smile bright longer." />
  <link rel="canonical" href="https://brightdental-studio.com/blog/safe-teeth-whitening" />
  <link rel="icon" href="/favicon.ico" />
  <meta property="og:title" content="Safe Teeth Whitening Without Sensitivity" />
  <meta property="og:description" content="A dentist-backed breakdown of enamel-safe whitening options and aftercare." />
  <meta property="og:image" content="https://brightdental-studio.com/og/whitening-guide.jpg" />
  <meta property="og:url" content="https://brightdental-studio.com/blog/safe-teeth-whitening" />
  <meta property="og:type" content="article" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="https://brightdental-studio.com/og/whitening-guide.jpg" />
  <script src="/js/analytics-bundle.js"></script>
  <script type="application/ld+json">{"@context":"https://schema.org","@type":"Article","headline":"Safe Teeth Whitening Without Sensitivity"}</script>
</head>
<body>
  <header><nav><a href="/">Home</a> <a href="/pricing.html">Pricing</a></nav></header>
  <main>
    <h1>Dentist Guide to Safe Teeth Whitening Without Sensitivity</h1>
    <p>Over-the-counter whitening strips and abrasive charcoal toothpastes often promise instant brightness while irritating gums or wearing down protective enamel. Understanding how medical-grade hydrogen peroxide gels work helps you achieve noticeable results safely.</p>
    <h2>In-Office Whitening vs. Custom Take-Home Trays</h2>
    <p>During an in-office session, your dentist applies a protective gingival barrier before activating a pH-balanced desensitizing whitening gel. Most patients lift four to six shades in a single sixty-minute appointment with minimal post-visit sensitivity.</p>
    <p>Custom-fitted take-home trays allow gradual brightening over ten to fourteen evenings and make periodic touch-ups effortless after coffee, tea, or red wine. Always brush with potassium nitrate toothpaste one week prior to treatment to calm nerve endings.</p>
    <img src="/img/whitening-before-after.jpg" alt="Teeth whitening shade comparison chart" width="900" height="500" loading="lazy" />
    <a href="https://ada.org" target="_blank" rel="noopener noreferrer">American Dental Association Guidelines</a>
  </main>
</body>
</html>`,
  },
];
