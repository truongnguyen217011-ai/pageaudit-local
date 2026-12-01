import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  ImageOff,
  Monitor,
  Share2,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { AuditReport } from '../engine/types';
import { escapeHtml, sanitizeLogoDataUrl } from '../engine/reportGenerator';
import { Translations } from '../i18n';

interface SocialSerpTabProps {
  t: Translations;
  report: AuditReport | null;
  onLoadDemo: () => void;
}

export const SocialSerpTab: React.FC<SocialSerpTabProps> = ({
  t,
  report,
  onLoadDemo,
}) => {
  const [serpMode, setSerpMode] = useState<'desktop' | 'mobile'>('desktop');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [ogImage, setOgImage] = useState('');
  const [twitterCard, setTwitterCard] = useState('summary_large_image');
  const [copiedTags, setCopiedTags] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (!report) return;
    setTitle(report.preview.title || '');
    setDescription(report.preview.description || '');
    setOgImage(report.preview.ogImage || '');
    setTwitterCard(report.preview.twitterCard || 'summary_large_image');
    setImgError(false);
  }, [report]);

  if (!report) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <Share2 className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-900">{t.socialTitle}</h2>
        <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
          Run an audit on any HTML page first (or load our built-in demo) to inspect live Google SERP, X/Twitter, and OpenGraph social cards.
        </p>
        <button
          type="button"
          onClick={onLoadDemo}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 transition"
        >
          <Sparkles className="w-4 h-4" />
          Load Demo Audit
        </button>
      </div>
    );
  }

  const domain = report.preview.domain || 'example.com';
  const displayUrl = report.preview.url || `https://${domain}/`;
  const effectiveTitle = title.trim() || '(Missing <title> tag — Google will auto-generate one)';
  const effectiveDesc =
    description.trim() ||
    'Missing <meta name="description"> — Search engines will pull random body text here, lowering click-through rate.';

  const titleLen = title.trim().length;
  const descLen = description.trim().length;

  const generatedHeadTags = [
    `<title>${escapeHtml(title.trim() || 'Your Page Title')}</title>`,
    `<meta name="description" content="${escapeHtml(description.trim())}" />`,
    `<meta property="og:type" content="${escapeHtml(report.preview.ogType || 'website')}" />`,
    `<meta property="og:url" content="${escapeHtml(displayUrl)}" />`,
    `<meta property="og:title" content="${escapeHtml(title.trim())}" />`,
    `<meta property="og:description" content="${escapeHtml(description.trim())}" />`,
    ogImage.trim()
      ? `<meta property="og:image" content="${escapeHtml(ogImage.trim())}" />`
      : `<meta property="og:image" content="https://${escapeHtml(domain)}/og-cover.png" />`,
    `<meta name="twitter:card" content="${escapeHtml(twitterCard)}" />`,
    `<meta name="twitter:title" content="${escapeHtml(title.trim())}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description.trim())}" />`,
    ogImage.trim()
      ? `<meta name="twitter:image" content="${escapeHtml(ogImage.trim())}" />`
      : `<meta name="twitter:image" content="https://${escapeHtml(domain)}/og-cover.png" />`,
  ].join('\n');

  const handleCopyMetaTags = async () => {
    try {
      await navigator.clipboard.writeText(generatedHeadTags);
      setCopiedTags(true);
      setTimeout(() => setCopiedTags(false), 2000);
    } catch {
      // ignore
    }
  };

  const trimmedOgImage = ogImage.trim();
  const hasValidPreviewImage =
    Boolean(trimmedOgImage) &&
    (/^https?:\/\//i.test(trimmedOgImage) || Boolean(sanitizeLogoDataUrl(trimmedOgImage))) &&
    !imgError;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">{t.socialTitle}</h2>
        <p className="text-xs text-slate-500 mt-0.5">{t.socialSubtitle}</p>

        {/* Live Editable Quick Meta Builder */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-3 bg-slate-50 rounded-xl border border-slate-200 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700">
              {t.quickMetaBuilder}
            </h3>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label className="font-semibold text-slate-700">SEO / OG Title</label>
                <span
                  className={`font-mono font-bold ${
                    titleLen >= 30 && titleLen <= 60
                      ? 'text-emerald-600'
                      : titleLen === 0
                        ? 'text-rose-600'
                        : 'text-amber-600'
                  }`}
                >
                  {titleLen} / 60
                </span>
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Compelling 30–60 char title..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label className="font-semibold text-slate-700">Meta / OG Description</label>
                <span
                  className={`font-mono font-bold ${
                    descLen >= 120 && descLen <= 160
                      ? 'text-emerald-600'
                      : descLen === 0
                        ? 'text-rose-600'
                        : 'text-amber-600'
                  }`}
                >
                  {descLen} / 160
                </span>
              </div>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Write a 120–160 character description..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                og:image / twitter:image URL (1200×630)
              </label>
              <input
                type="url"
                value={ogImage}
                onChange={(e) => {
                  setOgImage(e.target.value);
                  setImgError(false);
                }}
                placeholder={`https://${domain}/og-cover.png`}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                twitter:card Format
              </label>
              <select
                value={twitterCard}
                onChange={(e) => setTwitterCard(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="summary_large_image">summary_large_image (Large Hero Card)</option>
                <option value="summary">summary (Compact Square Thumbnail)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleCopyMetaTags}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition"
            >
              {copiedTags ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedTags ? t.copied : t.copyMetaTags}
            </button>
          </div>

          {/* Live Previews Column */}
          <div className="lg:col-span-7 space-y-5">
            {/* Google SERP Preview */}
            <div className="rounded-xl border border-slate-200 p-4 bg-white">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {t.googleSerpPreview}
                </h3>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setSerpMode('desktop')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition ${
                      serpMode === 'desktop'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500'
                    }`}
                  >
                    <Monitor className="w-3 h-3" /> Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setSerpMode('mobile')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition ${
                      serpMode === 'mobile'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500'
                    }`}
                  >
                    <Smartphone className="w-3 h-3" /> Mobile
                  </button>
                </div>
              </div>

              <div
                className={`rounded-xl border border-slate-100 bg-white p-4 ${
                  serpMode === 'mobile' ? 'max-w-[370px] mx-auto shadow-sm border-slate-200' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 mb-1.5">
                  <div className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500">
                    <Globe className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-800 truncate">
                      {report.preview.ogSiteName || domain}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{displayUrl}</div>
                  </div>
                </div>
                <div className="text-[18px] leading-snug font-medium text-[#1a0dab] hover:underline cursor-pointer line-clamp-2">
                  {effectiveTitle.slice(0, serpMode === 'mobile' ? 58 : 65)}
                  {effectiveTitle.length > (serpMode === 'mobile' ? 58 : 65) ? '…' : ''}
                </div>
                <p className="text-[13px] leading-relaxed text-[#4d5156] mt-1 line-clamp-3">
                  {effectiveDesc.slice(0, serpMode === 'mobile' ? 125 : 160)}
                  {effectiveDesc.length > (serpMode === 'mobile' ? 125 : 160) ? '…' : ''}
                </p>
              </div>
            </div>

            {/* X / Twitter & Facebook/LinkedIn Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* X / Twitter Card */}
              <div className="rounded-xl border border-slate-200 p-4 bg-white">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  {t.twitterCardPreview}
                </h3>
                <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
                  {twitterCard === 'summary' ? (
                    <div className="flex">
                      <div className="w-24 h-24 shrink-0 bg-slate-100 flex items-center justify-center overflow-hidden">
                        {hasValidPreviewImage ? (
                          <img
                            src={ogImage}
                            alt="Twitter card preview"
                            onError={() => setImgError(true)}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageOff className="w-5 h-5 text-slate-400" />
                        )}
                      </div>
                      <div className="p-3 min-w-0 flex flex-col justify-center">
                        <span className="text-[11px] text-slate-500 truncate">{domain}</span>
                        <span className="text-xs font-bold text-slate-900 line-clamp-2">
                          {effectiveTitle}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="aspect-[1.91/1] bg-slate-100 relative flex items-center justify-center overflow-hidden">
                        {hasValidPreviewImage ? (
                          <img
                            src={ogImage}
                            alt="Twitter large card preview"
                            onError={() => setImgError(true)}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="text-center p-4">
                            <ImageOff className="w-7 h-7 text-rose-400 mx-auto mb-1" />
                            <span className="text-[11px] font-semibold text-rose-600">
                              Missing og:image / twitter:image
                            </span>
                          </div>
                        )}
                        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/75 text-white text-[11px] font-medium max-w-[90%] truncate">
                          {effectiveTitle}
                        </span>
                      </div>
                      <div className="px-3 py-2 text-[11px] text-slate-500 truncate">
                        From {domain}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Facebook / LinkedIn OG Card */}
              <div className="rounded-xl border border-slate-200 p-4 bg-white">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  {t.ogCardPreview}
                </h3>
                <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                  <div className="aspect-[1.91/1] bg-slate-100 flex items-center justify-center overflow-hidden">
                    {hasValidPreviewImage ? (
                      <img
                        src={ogImage}
                        alt="OpenGraph share preview"
                        onError={() => setImgError(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center p-4">
                        <ImageOff className="w-7 h-7 text-rose-400 mx-auto mb-1" />
                        <span className="text-[11px] font-semibold text-rose-600">
                          No 1200×630 OG Thumbnail
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-3 border-t border-slate-200">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 truncate">
                      {domain}
                    </div>
                    <div className="text-xs font-bold text-slate-900 mt-0.5 line-clamp-1">
                      {effectiveTitle}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">
                      {effectiveDesc}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
