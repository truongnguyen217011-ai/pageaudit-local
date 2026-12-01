import React, { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  Lock,
  Palette,
  Printer,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  generateCaptureBookmarklet,
  generateWhiteLabelHtmlReport,
  sanitizeLogoDataUrl,
} from '../engine/reportGenerator';
import { AgencyBranding, AuditReport } from '../engine/types';
import { Translations } from '../i18n';

interface WhiteLabelTabProps {
  t: Translations;
  isPro: boolean;
  isDemoActive: boolean;
  report: AuditReport | null;
  branding: AgencyBranding;
  onChangeBranding: (next: AgencyBranding) => void;
  onLoadDemo: () => void;
  onOpenProModal: () => void;
}

const ACCENT_PRESETS = [
  '#4f46e5',
  '#0f766e',
  '#2563eb',
  '#7c3aed',
  '#be123c',
  '#0f172a',
];

export const WhiteLabelTab: React.FC<WhiteLabelTabProps> = ({
  t,
  isPro,
  isDemoActive,
  report,
  branding,
  onChangeBranding,
  onLoadDemo,
  onOpenProModal,
}) => {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [copiedBookmarklet, setCopiedBookmarklet] = useState(false);
  const [printNotice, setPrintNotice] = useState<string | null>(null);

  const canPreview = Boolean(report) && (isPro || isDemoActive);
  const bookmarkletCode = useMemo(
    () => (isPro ? generateCaptureBookmarklet() : ''),
    [isPro]
  );
  const safeLogoPreview = useMemo(
    () => sanitizeLogoDataUrl(branding.logoDataUrl),
    [branding.logoDataUrl]
  );

  const previewHtml = useMemo(() => {
    if (!report) return '';
    return generateWhiteLabelHtmlReport(report, branding, {
      isDemoPreview: !isPro,
    });
  }, [report, branding, isPro]);

  const handleLogoUpload = (file: File) => {
    if (!isPro) {
      onOpenProModal();
      return;
    }
    if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onChangeBranding({
        ...branding,
        logoDataUrl: String(reader.result || ''),
      });
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadHtml = () => {
    if (!report) return;
    if (!isPro) {
      onOpenProModal();
      return;
    }
    const html = generateWhiteLabelHtmlReport(report, branding, { isDemoPreview: false });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = (branding.clientName || report.preview.domain || 'client-audit')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    a.download = `${slug || 'client'}-audit-report.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handlePrintPdf = () => {
    if (!report) return;
    if (!isPro) {
      onOpenProModal();
      return;
    }
    setPrintNotice(null);
    const html = generateWhiteLabelHtmlReport(report, branding, { isDemoPreview: false });

    // Primary path: hidden print iframe (never blocked by popup blockers, waits for images/CSS via onload)
    try {
      const iframe = document.createElement('iframe');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.style.opacity = '0';
      iframe.style.pointerEvents = 'none';

      let printed = false;
      const cleanup = () => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      };

      const triggerPrint = () => {
        if (printed) return;
        printed = true;
        const win = iframe.contentWindow;
        if (!win) {
          cleanup();
          return;
        }
        win.addEventListener('afterprint', cleanup, { once: true });
        win.focus();
        win.print();
        setTimeout(cleanup, 60_000);
      };

      iframe.onload = () => {
        setTimeout(triggerPrint, 80);
      };

      document.body.appendChild(iframe);
      iframe.srcdoc = html;
      setTimeout(triggerPrint, 600);
      return;
    } catch {
      // Fallback to popup window if iframe printing fails
    }

    const printWin = window.open('', '_blank', 'width=1024,height=800');
    if (!printWin) {
      setPrintNotice(
        'Print window was blocked by your browser. Allow popups or click "Download Client HTML Report" and print from the downloaded file.'
      );
      return;
    }
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => {
      printWin.print();
    }, 350);
  };

  const handleCopyBookmarklet = async () => {
    if (!isPro) {
      onOpenProModal();
      return;
    }
    try {
      await navigator.clipboard.writeText(bookmarkletCode);
      setCopiedBookmarklet(true);
      setTimeout(() => setCopiedBookmarklet(false), 2200);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Branding Form */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
          <div>
            <div className="flex items-center gap-2">
              <Palette className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">{t.whiteLabelTitle}</h2>
              {!isPro && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-700">
                  <Lock className="w-3 h-3" /> PRO
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{t.whiteLabelSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Agency / Freelancer Name
              </label>
              <input
                type="text"
                value={branding.agencyName}
                onChange={(e) => onChangeBranding({ ...branding, agencyName: e.target.value })}
                placeholder="Northstar Web Studio"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Client / Prospect Name
              </label>
              <input
                type="text"
                value={branding.clientName}
                onChange={(e) => onChangeBranding({ ...branding, clientName: e.target.value })}
                placeholder="Apex Plumbing Austin"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Agency Website
              </label>
              <input
                type="text"
                value={branding.agencyWebsite}
                onChange={(e) => onChangeBranding({ ...branding, agencyWebsite: e.target.value })}
                placeholder="https://northstarstudio.co"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Email
              </label>
              <input
                type="email"
                value={branding.agencyEmail}
                onChange={(e) => onChangeBranding({ ...branding, agencyEmail: e.target.value })}
                placeholder="hello@northstarstudio.co"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Accent Color */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Brand Accent Color
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              {ACCENT_PRESETS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Select color ${hex}`}
                  onClick={() => onChangeBranding({ ...branding, accentColor: hex })}
                  className={`w-7 h-7 rounded-full border-2 transition ${
                    branding.accentColor.toLowerCase() === hex
                      ? 'border-slate-900 scale-110'
                      : 'border-white shadow'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <input
                type="color"
                value={branding.accentColor}
                onChange={(e) => onChangeBranding({ ...branding, accentColor: e.target.value })}
                className="w-8 h-7 rounded cursor-pointer border border-slate-300"
              />
            </div>
          </div>

          {/* Logo Upload */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Agency Logo (PNG/JPEG/WebP — embedded offline)
            </label>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleLogoUpload(file);
                e.target.value = '';
              }}
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!isPro) {
                    onOpenProModal();
                  } else {
                    logoInputRef.current?.click();
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                {!isPro ? <Lock className="w-3.5 h-3.5" /> : <ImageIcon className="w-3.5 h-3.5" />}
                {safeLogoPreview ? 'Replace Logo' : 'Upload Logo'}
              </button>
              {safeLogoPreview && (
                <>
                  <img
                    src={safeLogoPreview}
                    alt="Agency logo preview"
                    className="h-8 max-w-[100px] object-contain rounded border border-slate-200 p-0.5 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => onChangeBranding({ ...branding, logoDataUrl: undefined })}
                    className="p-1.5 text-slate-400 hover:text-rose-600"
                    aria-label="Remove logo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Proposal Pitch */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Executive Summary / Client Proposal Pitch
            </label>
            <textarea
              rows={4}
              value={branding.proposalNote}
              onChange={(e) => onChangeBranding({ ...branding, proposalNote: e.target.value })}
              placeholder="Write a personalized pitch explaining how you can fix these critical SEO & accessibility gaps in 48 hours..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Remove Watermark Toggle */}
          <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-slate-900">
                Remove "Generated with PageAudit Local" Watermark
              </div>
              <div className="text-[11px] text-slate-500">
                100% white-label footer showing only your agency brand
              </div>
            </div>
            <input
              type="checkbox"
              checked={isPro && branding.hideWatermark}
              onChange={(e) => {
                if (!isPro) {
                  onOpenProModal();
                  return;
                }
                onChangeBranding({ ...branding, hideWatermark: e.target.checked });
              }}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
            />
          </label>

          {/* Export CTAs */}
          <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!report}
              onClick={handleDownloadHtml}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-40 transition"
            >
              {!isPro ? <Lock className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
              {t.downloadHtmlReport}
            </button>
            <button
              type="button"
              disabled={!report}
              onClick={handlePrintPdf}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-40 transition"
            >
              {!isPro ? <Lock className="w-3.5 h-3.5" /> : <Printer className="w-3.5 h-3.5" />}
              {t.printPdfReport}
            </button>
          </div>
          {printNotice && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
              {printNotice}
            </p>
          )}
        </section>

        {/* Live Sandboxed Report Preview */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-[620px]">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-slate-600" />
              <span className="text-xs font-bold text-slate-800">
                Live White-Label Client Report Preview
              </span>
              {!isPro && isDemoActive && report && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                  {t.demoPreviewBadge}
                </span>
              )}
            </div>
            {!isPro && (
              <button
                type="button"
                onClick={onOpenProModal}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
              >
                {t.unlockProCta} →
              </button>
            )}
          </div>

          {!report ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
              <FileText className="w-10 h-10 text-slate-300 mb-3" />
              <p className="text-sm font-bold text-slate-800">No Audit Loaded Yet</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                Load our broken prospect demo site to preview a client-ready white-label report in seconds.
              </p>
              <button
                type="button"
                onClick={onLoadDemo}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition"
              >
                <Sparkles className="w-4 h-4" />
                Load Demo Prospect Audit
              </button>
            </div>
          ) : !canPreview ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center bg-slate-50/70">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mb-3">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                White-Label Export for Custom Client Sites is a Pro Feature
              </h3>
              <p className="text-xs text-slate-600 mt-1.5 max-w-md">
                You audited a custom HTML page! Unlock Pro Lifetime to generate clean white-label HTML &amp; PDF reports for unlimited client sites, or click below to preview using Demo Data.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onOpenProModal}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition"
                >
                  <Lock className="w-3.5 h-3.5" />
                  {t.unlockProCta}
                </button>
                <button
                  type="button"
                  onClick={onLoadDemo}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Preview with Demo Site
                </button>
              </div>
            </div>
          ) : (
            <iframe
              title="White-Label Client Report Preview"
              sandbox=""
              srcDoc={previewHtml}
              className="w-full flex-1 border-0 bg-slate-100"
            />
          )}
        </section>
      </div>

      {/* 1-Click Live-Tab DOM Capture Bookmarklet (Pro) */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2">
              <Bookmark className="w-5 h-5 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">{t.bookmarkletTitle}</h3>
              {!isPro && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-700">
                  <Lock className="w-3 h-3" /> PRO
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 mt-1">{t.bookmarkletSubtitle}</p>
            <ol className="mt-2.5 text-xs text-slate-500 list-decimal list-inside space-y-1">
              <li>Create a new bookmark in Chrome/Arc/Brave/Safari named <strong>PageAudit Capture</strong>.</li>
              <li>Paste the copied bookmarklet code as the bookmark URL.</li>
              <li>Visit any client site (or <code className="bg-slate-100 px-1 rounded">localhost:3000</code>), click the bookmark, then press <kbd className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 font-mono text-[10px]">Ctrl+V</kbd> in Tab 1!</li>
            </ol>
          </div>
          <div className="shrink-0 flex flex-col items-stretch sm:items-end gap-2">
            <button
              type="button"
              onClick={handleCopyBookmarklet}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition"
            >
              {!isPro ? (
                <Lock className="w-3.5 h-3.5" />
              ) : copiedBookmarklet ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedBookmarklet ? t.copied : t.copyBookmarklet}
            </button>
            <span className="text-[11px] text-slate-400">
              {isPro
                ? 'Auto-tags URL, JS-rendered DOM & live TTFB/Load timing'
                : 'Included free with Pro Lifetime license'}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
