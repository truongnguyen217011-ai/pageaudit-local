import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileSearch,
  FileText,
  Globe,
  Layers,
  Lock,
  Share2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { APP_NAME, APP_VERSION } from './config';
import { auditHtml } from './engine/auditor';
import { sanitizeLogoDataUrl } from './engine/reportGenerator';
import { DEMO_OPTIMIZED_SAAS, DEMO_PROSPECT_SITE } from './engine/sampleSites';
import { AgencyBranding, AuditReport, MultiPageSummary } from './engine/types';
import { DICT, Lang } from './i18n';
import { loadStoredLicense, StoredLicense } from './lib/license';
import { BulkAuditTab } from './components/BulkAuditTab';
import { ProModal } from './components/ProModal';
import { SingleAuditTab } from './components/SingleAuditTab';
import { SocialSerpTab } from './components/SocialSerpTab';
import { WhiteLabelTab } from './components/WhiteLabelTab';

type TabKey = 'single' | 'social' | 'bulk' | 'whitelabel';

const BRANDING_STORAGE_KEY = 'pageaudit_local_branding_v1';

const DEFAULT_BRANDING: AgencyBranding = {
  agencyName: 'Northstar Web Studio',
  agencyWebsite: 'https://northstarstudio.co',
  agencyEmail: 'hello@northstarstudio.co',
  accentColor: '#4f46e5',
  clientName: 'Apex Plumbing Austin',
  proposalNote:
    'We ran a 37-point technical SEO, WCAG accessibility, and performance audit (including live browser timing) on your homepage. Fixing the critical issues below — especially meta descriptions, missing image alt tags, render-blocking scripts, slow TTFB/load, and exposed staging links — can meaningfully improve Google rankings and mobile conversion rates. We can implement every fix in this report within 48 hours.',
  hideWatermark: true,
};

function loadBranding(): AgencyBranding {
  try {
    const raw = localStorage.getItem(BRANDING_STORAGE_KEY);
    if (!raw) return DEFAULT_BRANDING;
    const parsed = JSON.parse(raw) as Partial<AgencyBranding>;
    const sanitizedLogo = sanitizeLogoDataUrl(parsed.logoDataUrl);
    return {
      ...DEFAULT_BRANDING,
      ...parsed,
      logoDataUrl: sanitizedLogo || undefined,
    };
  } catch {
    return DEFAULT_BRANDING;
  }
}

export const App: React.FC = () => {
  const [lang, setLang] = useState<Lang>('en');
  const [activeTab, setActiveTab] = useState<TabKey>('single');
  const [license, setLicense] = useState<StoredLicense | null>(() => loadStoredLicense());
  const [proModalOpen, setProModalOpen] = useState(false);

  // Default to Demo 1 so first-time visitors see an eye-opening audit immediately
  const [htmlInput, setHtmlInput] = useState<string>(DEMO_PROSPECT_SITE.html);
  const [pageUrl, setPageUrl] = useState<string>(DEMO_PROSPECT_SITE.pageUrl);
  const [isDemoActive, setIsDemoActive] = useState<boolean>(true);
  const [report, setReport] = useState<AuditReport | null>(() =>
    auditHtml(
      DEMO_PROSPECT_SITE.html,
      DEMO_PROSPECT_SITE.pageUrl,
      DEMO_PROSPECT_SITE.fileName
    )
  );

  const [bulkSummary, setBulkSummary] = useState<MultiPageSummary | null>(null);
  const [isBulkDemo, setIsBulkDemo] = useState<boolean>(false);
  const [branding, setBranding] = useState<AgencyBranding>(() => loadBranding());

  useEffect(() => {
    try {
      localStorage.setItem(BRANDING_STORAGE_KEY, JSON.stringify(branding));
    } catch {
      // ignore storage quota errors (e.g. very large logo)
    }
  }, [branding]);

  const t = DICT[lang];
  const isPro = Boolean(license);

  const handleRunAudit = (
    htmlOverride?: string,
    urlOverride?: string,
    fileName?: string,
    demoFlag?: boolean
  ) => {
    const targetHtml = htmlOverride !== undefined ? htmlOverride : htmlInput;
    const targetUrl = urlOverride !== undefined ? urlOverride : pageUrl;
    if (!targetHtml.trim()) return;
    const result = auditHtml(targetHtml, targetUrl, fileName);
    setReport(result);
    if (demoFlag !== undefined) {
      setIsDemoActive(demoFlag);
    }
    if (!targetUrl && result.pageUrl && /^https?:\/\//i.test(result.pageUrl)) {
      setPageUrl(result.pageUrl);
    }
  };

  const handleClear = () => {
    setHtmlInput('');
    setPageUrl('');
    setIsDemoActive(false);
    setReport(null);
  };

  const handleLoadProspectDemo = () => {
    setHtmlInput(DEMO_PROSPECT_SITE.html);
    setPageUrl(DEMO_PROSPECT_SITE.pageUrl);
    setIsDemoActive(true);
    setReport(
      auditHtml(
        DEMO_PROSPECT_SITE.html,
        DEMO_PROSPECT_SITE.pageUrl,
        DEMO_PROSPECT_SITE.fileName
      )
    );
  };

  const tabs: Array<{
    key: TabKey;
    label: string;
    icon: React.ReactNode;
    proBadge?: boolean;
  }> = [
    { key: 'single', label: t.tabSingle, icon: <FileSearch className="w-4 h-4" /> },
    { key: 'social', label: t.tabSocial, icon: <Share2 className="w-4 h-4" /> },
    {
      key: 'bulk',
      label: t.tabBulk,
      icon: <Layers className="w-4 h-4" />,
      proBadge: !isPro,
    },
    {
      key: 'whitelabel',
      label: t.tabWhiteLabel,
      icon: <FileText className="w-4 h-4" />,
      proBadge: !isPro,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top SaaS Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-slate-900 truncate">
                  {APP_NAME}
                </h1>
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-extrabold bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                  v{APP_VERSION.slice(0, 3)}
                </span>
                <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {t.privacyBadge}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                {t.tagline}
              </p>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Bilingual EN / VI Switch */}
            <div
              className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5"
              role="group"
              aria-label="Language toggle"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  lang === 'en'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('vi')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  lang === 'vi'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                VI
              </button>
            </div>

            {/* Pro Button */}
            <button
              type="button"
              onClick={() => setProModalOpen(true)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition shadow-sm ${
                isPro
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isPro ? t.proActive : t.upgradePro}
            </button>
          </div>
        </div>

        {/* Mobile Privacy Shield Strip */}
        <div className="md:hidden px-4 py-1.5 bg-emerald-50 border-t border-emerald-100 flex items-center justify-center gap-1.5 text-[11px] font-bold text-emerald-700">
          <ShieldCheck className="w-3.5 h-3.5" />
          {t.privacyBadge}
        </div>
      </header>

      {/* Workspace Navigation Tabs */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav
            className="flex items-center gap-1 overflow-x-auto py-2.5 no-scrollbar"
            aria-label="Workspace tabs"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.proBadge && (
                    <span
                      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      <Lock className="w-2.5 h-2.5" />
                      PRO
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'single' && (
          <SingleAuditTab
            t={t}
            htmlInput={htmlInput}
            pageUrl={pageUrl}
            isDemoActive={isDemoActive}
            report={report}
            onChangeHtml={(nextHtml, demoFlag) => {
              setHtmlInput(nextHtml);
              if (demoFlag === false && isDemoActive) {
                if (
                  pageUrl === DEMO_PROSPECT_SITE.pageUrl ||
                  pageUrl === DEMO_OPTIMIZED_SAAS.pageUrl
                ) {
                  setPageUrl('');
                }
              }
              if (demoFlag !== undefined) setIsDemoActive(demoFlag);
            }}
            onChangeUrl={setPageUrl}
            onRunAudit={handleRunAudit}
            onClear={handleClear}
            onGoToWhiteLabel={() => setActiveTab('whitelabel')}
          />
        )}

        {activeTab === 'social' && (
          <SocialSerpTab t={t} report={report} onLoadDemo={handleLoadProspectDemo} />
        )}

        {activeTab === 'bulk' && (
          <BulkAuditTab
            t={t}
            isPro={isPro}
            summary={bulkSummary}
            isBulkDemo={isBulkDemo}
            branding={branding}
            onSetBulkSummary={(sum, demo) => {
              setBulkSummary(sum);
              setIsBulkDemo(demo);
            }}
            onInspectPage={(inspectedReport, rawHtml, demo) => {
              setReport(inspectedReport);
              setHtmlInput(rawHtml);
              setPageUrl(inspectedReport.pageUrl);
              setIsDemoActive(demo);
              setActiveTab('single');
            }}
            onOpenProModal={() => setProModalOpen(true)}
          />
        )}

        {activeTab === 'whitelabel' && (
          <WhiteLabelTab
            t={t}
            isPro={isPro}
            isDemoActive={isDemoActive}
            report={report}
            branding={branding}
            onChangeBranding={setBranding}
            onLoadDemo={handleLoadProspectDemo}
            onOpenProModal={() => setProModalOpen(true)}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-indigo-600" />
            <span>
              <strong>{APP_NAME}</strong> — Offline-first SEO, Social, WCAG 2.1, Performance &amp; Security Auditor.
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" /> Zero Telemetry · 100% Client-Side
            </span>
            <button
              type="button"
              onClick={() => setProModalOpen(true)}
              className="text-indigo-600 font-semibold hover:underline"
            >
              {isPro ? 'Manage Pro License' : 'Get Pro Lifetime'}
            </button>
          </div>
        </div>
      </footer>

      {/* Pro Upgrade & License Modal */}
      <ProModal
        open={proModalOpen}
        t={t}
        license={license}
        onClose={() => setProModalOpen(false)}
        onLicenseChange={setLicense}
      />
    </div>
  );
};

export default App;
