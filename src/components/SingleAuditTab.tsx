import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Copy,
  FileCode2,
  FileText,
  Gauge,
  Globe,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import { AuditCategory, AuditCheck, AuditReport, AuditSeverity } from '../engine/types';
import { generateMarkdownReport } from '../engine/reportGenerator';
import { DEMO_OPTIMIZED_SAAS, DEMO_PROSPECT_SITE } from '../engine/sampleSites';
import { Translations } from '../i18n';
import { getScorePalette, ScoreGauge } from './ScoreGauge';

interface SingleAuditTabProps {
  t: Translations;
  htmlInput: string;
  pageUrl: string;
  isDemoActive: boolean;
  report: AuditReport | null;
  onChangeHtml: (html: string, isDemo?: boolean) => void;
  onChangeUrl: (url: string) => void;
  onRunAudit: (html?: string, url?: string, fileName?: string, isDemo?: boolean) => void;
  onClear: () => void;
  onGoToWhiteLabel: () => void;
}

const CATEGORIES: AuditCategory[] = [
  'seo',
  'social',
  'accessibility',
  'performance',
  'security',
];

const CATEGORY_ICONS: Record<AuditCategory, React.ReactNode> = {
  seo: <Search className="w-4 h-4" />,
  social: <Globe className="w-4 h-4" />,
  accessibility: <Sparkles className="w-4 h-4" />,
  performance: <Zap className="w-4 h-4" />,
  security: <ShieldCheck className="w-4 h-4" />,
};

export const SingleAuditTab: React.FC<SingleAuditTabProps> = ({
  t,
  htmlInput,
  pageUrl,
  isDemoActive,
  report,
  onChangeHtml,
  onChangeUrl,
  onRunAudit,
  onClear,
  onGoToWhiteLabel,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedCategory, setSelectedCategory] = useState<AuditCategory | 'all'>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<AuditSeverity | 'all'>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedMd, setCopiedMd] = useState(false);

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      const nextUrl = isDemoActive ? '' : pageUrl;
      if (isDemoActive) {
        onChangeUrl('');
      }
      onChangeHtml(content, false);
      onRunAudit(content, nextUrl, file.name, false);
    };
    reader.readAsText(file);
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopySnippet = async (id: string, snippet: string) => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // ignore clipboard error
    }
  };

  const handleCopyMarkdown = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(generateMarkdownReport(report));
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2000);
    } catch {
      // ignore
    }
  };

  const filteredChecks = useMemo(() => {
    if (!report) return [];
    return report.checks.filter((c) => {
      if (selectedCategory !== 'all' && c.category !== selectedCategory) return false;
      if (selectedSeverity !== 'all' && c.severity !== selectedSeverity) return false;
      return true;
    });
  }, [report, selectedCategory, selectedSeverity]);

  const severityBadge = (check: AuditCheck) => {
    if (check.severity === 'critical') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700">
          <AlertCircle className="w-3.5 h-3.5" />
          Critical
        </span>
      );
    }
    if (check.severity === 'warning') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
          <AlertTriangle className="w-3.5 h-3.5" />
          Warning
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Pass
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Input Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileCode2 className="w-5 h-5 text-indigo-600" />
              {t.pasteHtmlTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Analyzes raw HTML or rendered DOM snapshots completely inside your browser memory.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onChangeUrl(DEMO_PROSPECT_SITE.pageUrl);
                onChangeHtml(DEMO_PROSPECT_SITE.html, true);
                onRunAudit(
                  DEMO_PROSPECT_SITE.html,
                  DEMO_PROSPECT_SITE.pageUrl,
                  DEMO_PROSPECT_SITE.fileName,
                  true
                );
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {t.loadDemo1}
            </button>
            <button
              type="button"
              onClick={() => {
                onChangeUrl(DEMO_OPTIMIZED_SAAS.pageUrl);
                onChangeHtml(DEMO_OPTIMIZED_SAAS.html, true);
                onRunAudit(
                  DEMO_OPTIMIZED_SAAS.html,
                  DEMO_OPTIMIZED_SAAS.pageUrl,
                  DEMO_OPTIMIZED_SAAS.fileName,
                  true
                );
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {t.loadDemo2}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-3">
          <div className="md:col-span-8">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.pageUrlLabel}
            </label>
            <input
              type="url"
              value={pageUrl}
              onChange={(e) => onChangeUrl(e.target.value)}
              placeholder={t.pageUrlPlaceholder}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div className="md:col-span-4 flex items-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".html,.htm,.txt"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
            >
              <Upload className="w-4 h-4" />
              {t.uploadHtmlBtn}
            </button>
          </div>
        </div>

        <textarea
          rows={5}
          value={htmlInput}
          onChange={(e) => onChangeHtml(e.target.value, false)}
          placeholder={t.pasteHtmlPlaceholder}
          className="w-full p-3.5 rounded-xl border border-slate-300 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-slate-50/70"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            {isDemoActive && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-semibold">
                {t.demoPreviewBadge}
              </span>
            )}
            <span>
              {htmlInput
                ? `${(new TextEncoder().encode(htmlInput).length / 1024).toFixed(1)} KB ready`
                : 'Tip: Click a Demo button above to inspect an instant 37-point audit.'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {htmlInput && (
              <button
                type="button"
                onClick={onClear}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t.clearBtn}
              </button>
            )}
            <button
              type="button"
              disabled={!htmlInput.trim()}
              onClick={() => onRunAudit(htmlInput, pageUrl, undefined, isDemoActive)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold shadow-sm hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <Play className="w-4 h-4 fill-current" />
              {t.runAuditBtn}
            </button>
          </div>
        </div>
      </section>

      {/* Audit Results Dashboard */}
      {report && (
        <>
          {/* Scorecard Overview */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex flex-col lg:flex-row items-center lg:items-start gap-6">
              <div className="flex flex-col items-center shrink-0 px-4">
                <ScoreGauge
                  score={report.overallScore}
                  grade={report.overallGrade}
                  size={136}
                  label={t.overallScore}
                />
                <div className="mt-3 flex items-center gap-2 text-xs font-semibold">
                  <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700">
                    {report.counts.critical} {t.critical}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800">
                    {report.counts.warning} {t.warning}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                    {report.counts.pass} {t.passed}
                  </span>
                </div>
              </div>

              <div className="flex-1 w-full">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Audited Target
                    </p>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 break-all">
                      {report.pageUrl}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {report.stats.wordCount.toLocaleString()} words ·{' '}
                      {report.stats.domNodes.toLocaleString()} DOM nodes ·{' '}
                      {report.stats.imageCount} images ·{' '}
                      {(report.stats.htmlBytes / 1024).toFixed(1)} KB HTML
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyMarkdown}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                    >
                      {copiedMd ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedMd ? t.copied : t.copyMarkdown}
                    </button>
                    <button
                      type="button"
                      onClick={onGoToWhiteLabel}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Client PDF / HTML Report
                    </button>
                  </div>
                </div>

                {/* Live Runtime Timing Strip (or Honest Static HTML Mode Banner) */}
                {report.runtimePerf ? (
                  <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-indigo-800">
                        <Gauge className="w-3.5 h-3.5" />
                        Live Browser Navigation Timing
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white">
                        <Clock className="w-3 h-3" />
                        Bookmarklet Live Capture
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="rounded-lg bg-white border border-indigo-100 px-3 py-2">
                        <div className="text-[11px] font-semibold text-slate-500">TTFB</div>
                        <div
                          className={`text-sm font-extrabold mt-0.5 ${
                            report.runtimePerf.ttfbMs === undefined
                              ? 'text-slate-700'
                              : report.runtimePerf.ttfbMs > 1800
                                ? 'text-rose-600'
                                : report.runtimePerf.ttfbMs > 800
                                  ? 'text-amber-600'
                                  : 'text-emerald-600'
                          }`}
                        >
                          {report.runtimePerf.ttfbMs !== undefined
                            ? `${report.runtimePerf.ttfbMs.toLocaleString()} ms`
                            : '—'}
                        </div>
                      </div>
                      <div className="rounded-lg bg-white border border-indigo-100 px-3 py-2">
                        <div className="text-[11px] font-semibold text-slate-500">DOM Ready</div>
                        <div
                          className={`text-sm font-extrabold mt-0.5 ${
                            report.runtimePerf.domContentLoadedMs === undefined
                              ? 'text-slate-700'
                              : report.runtimePerf.domContentLoadedMs > 3500
                                ? 'text-rose-600'
                                : report.runtimePerf.domContentLoadedMs > 1800
                                  ? 'text-amber-600'
                                  : 'text-emerald-600'
                          }`}
                        >
                          {report.runtimePerf.domContentLoadedMs !== undefined
                            ? `${report.runtimePerf.domContentLoadedMs.toLocaleString()} ms`
                            : '—'}
                        </div>
                      </div>
                      <div className="rounded-lg bg-white border border-indigo-100 px-3 py-2">
                        <div className="text-[11px] font-semibold text-slate-500">Full Load</div>
                        <div
                          className={`text-sm font-extrabold mt-0.5 ${
                            report.runtimePerf.loadEventMs === undefined
                              ? 'text-slate-700'
                              : report.runtimePerf.loadEventMs > 5000
                                ? 'text-rose-600'
                                : report.runtimePerf.loadEventMs > 2500
                                  ? 'text-amber-600'
                                  : 'text-emerald-600'
                          }`}
                        >
                          {report.runtimePerf.loadEventMs !== undefined
                            ? `${report.runtimePerf.loadEventMs.toLocaleString()} ms`
                            : '—'}
                        </div>
                      </div>
                      <div className="rounded-lg bg-white border border-indigo-100 px-3 py-2">
                        <div className="text-[11px] font-semibold text-slate-500">
                          Transfer Size
                        </div>
                        <div className="text-sm font-extrabold text-slate-900 mt-0.5">
                          {report.runtimePerf.transferSizeKB !== undefined
                            ? `${report.runtimePerf.transferSizeKB.toFixed(1)} KB`
                            : '—'}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        <strong>Static HTML mode</strong> — use Bookmarklet for live TTFB/Load
                        metrics.
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={onGoToWhiteLabel}
                      className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      Get 1-Click Bookmarklet →
                    </button>
                  </div>
                )}

                {/* 5 Pillar Score Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4">
                  {CATEGORIES.map((cat) => {
                    const c = report.categories[cat];
                    const palette = getScorePalette(c.score);
                    const isSelected = selectedCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() =>
                          setSelectedCategory((prev) => (prev === cat ? 'all' : cat))
                        }
                        className={`text-left p-3 rounded-xl border transition ${
                          isSelected
                            ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-200'
                            : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/80'
                        }`}
                      >
                        <div className="flex items-center justify-between text-slate-500 mb-1.5">
                          {CATEGORY_ICONS[cat]}
                          <span
                            className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${palette.badgeBg} ${palette.badgeText}`}
                          >
                            {c.grade}
                          </span>
                        </div>
                        <div className={`text-xl font-extrabold ${palette.text}`}>
                          {c.score}
                          <span className="text-xs font-medium text-slate-400">/100</span>
                        </div>
                        <div className="text-[11px] font-semibold text-slate-700 truncate mt-0.5">
                          {t.catLabels[cat]}
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mt-2">
                          <div
                            className={`h-full rounded-full ${palette.bar}`}
                            style={{ width: `${c.score}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Top Priority Quick Wins */}
          {report.quickWins.length > 0 && (
            <section className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-2xl p-5 sm:p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400" />
                  {t.quickWinsTitle} ({report.quickWins.length})
                </h3>
                <span className="text-[11px] text-indigo-200">
                  Sorted by impact &amp; severity — fix these first for the biggest score jump
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {report.quickWins.map((win) => (
                  <button
                    key={win.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(win.category);
                      setSelectedSeverity('all');
                      setExpandedIds((prev) => ({ ...prev, [win.id]: true }));
                    }}
                    className="text-left p-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 transition"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                        {t.catLabels[win.category]}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          win.severity === 'critical'
                            ? 'bg-rose-500/20 text-rose-200'
                            : 'bg-amber-500/20 text-amber-200'
                        }`}
                      >
                        {win.severity.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-white">{win.title}</p>
                    <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">{win.summary}</p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Filter Bar + Detailed Check List */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    selectedCategory === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t.allCategories} ({report.checks.length})
                </button>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      selectedCategory === cat
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {t.catLabels[cat]}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                {(['all', 'critical', 'warning', 'pass'] as const).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSelectedSeverity(sev)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                      selectedSeverity === sev
                        ? sev === 'critical'
                          ? 'bg-rose-600 text-white'
                          : sev === 'warning'
                            ? 'bg-amber-500 text-white'
                            : sev === 'pass'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {sev === 'all'
                      ? t.allSeverities
                      : sev === 'critical'
                        ? `${t.critical} (${report.counts.critical})`
                        : sev === 'warning'
                          ? `${t.warning} (${report.counts.warning})`
                          : `${t.passed} (${report.counts.pass})`}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              {filteredChecks.length === 0 ? (
                <div className="text-center py-10 text-sm text-slate-500">
                  No checks match the current filter.
                </div>
              ) : (
                filteredChecks.map((check) => {
                  const isExpanded = Boolean(expandedIds[check.id]);
                  return (
                    <div
                      key={check.id}
                      className="rounded-xl border border-slate-200 overflow-hidden transition hover:border-slate-300"
                    >
                      <button
                        type="button"
                        onClick={() => toggleExpand(check.id)}
                        className="w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 bg-white hover:bg-slate-50/70 transition"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {severityBadge(check)}
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                              {t.catLabels[check.category]}
                            </span>
                            <span className="text-sm font-bold text-slate-900">
                              {check.title}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1">{check.summary}</p>
                        </div>
                        <div className="shrink-0 text-slate-400">
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="px-4 pb-4 pt-2 bg-slate-50/80 border-t border-slate-100 space-y-3">
                          <p className="text-xs text-slate-700 leading-relaxed">
                            {check.details}
                          </p>

                          <div className="text-xs bg-white border border-slate-200 rounded-lg p-3">
                            <span className="font-bold text-slate-900">
                              {t.recommendedFix}:{' '}
                            </span>
                            <span className="text-slate-700">{check.recommendation}</span>
                          </div>

                          {check.excerpts && check.excerpts.length > 0 && (
                            <div>
                              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                {t.offendingElements}
                              </p>
                              <ul className="space-y-1">
                                {check.excerpts.map((ex, idx) => (
                                  <li
                                    key={idx}
                                    className="font-mono text-[11px] bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-rose-700 break-all"
                                  >
                                    {ex}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {check.fixSnippet && (
                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                                  <Code2 className="w-3.5 h-3.5" />
                                  Copy-Paste Fix Snippet
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopySnippet(check.id, check.fixSnippet!)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-600 text-white text-[11px] font-semibold hover:bg-indigo-700 transition"
                                >
                                  {copiedId === check.id ? (
                                    <Check className="w-3 h-3" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  {copiedId === check.id ? t.copied : t.copyFixCode}
                                </button>
                              </div>
                              <pre className="p-3 rounded-lg bg-slate-900 text-emerald-300 font-mono text-xs overflow-x-auto whitespace-pre-wrap break-all">
                                {check.fixSnippet}
                              </pre>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
