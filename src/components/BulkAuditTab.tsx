import React, { useRef } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FolderUp,
  Layers,
  Lock,
  Sparkles,
} from 'lucide-react';
import { auditMultiplePages } from '../engine/auditor';
import { generateBulkWhiteLabelHtmlReport } from '../engine/reportGenerator';
import { DEMO_BULK_PACK } from '../engine/sampleSites';
import { AgencyBranding, AuditCategory, AuditReport, MultiPageSummary } from '../engine/types';
import { Translations } from '../i18n';
import { getScorePalette, ScoreGauge } from './ScoreGauge';

interface BulkAuditTabProps {
  t: Translations;
  isPro: boolean;
  summary: MultiPageSummary | null;
  isBulkDemo: boolean;
  branding: AgencyBranding;
  onSetBulkSummary: (summary: MultiPageSummary, isDemo: boolean) => void;
  onInspectPage: (report: AuditReport, rawHtml: string, isDemo: boolean) => void;
  onOpenProModal: () => void;
}

const CATEGORIES: AuditCategory[] = [
  'seo',
  'social',
  'accessibility',
  'performance',
  'security',
];

export const BulkAuditTab: React.FC<BulkAuditTabProps> = ({
  t,
  isPro,
  summary,
  isBulkDemo,
  branding,
  onSetBulkSummary,
  onInspectPage,
  onOpenProModal,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const rawPagesRef = useRef<Record<string, string>>({});

  const handleLoadDemoPack = () => {
    const map: Record<string, string> = {};
    DEMO_BULK_PACK.forEach((p) => {
      map[p.fileName] = p.html;
    });
    rawPagesRef.current = map;
    const result = auditMultiplePages(DEMO_BULK_PACK);
    onSetBulkSummary(result, true);
  };

  const processFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    if (!isPro) {
      onOpenProModal();
      return;
    }

    const htmlFiles = Array.from(fileList).filter((f) =>
      /\.(html?|txt)$/i.test(f.name)
    );
    if (htmlFiles.length === 0) return;

    const pages = await Promise.all(
      htmlFiles.map(
        (file) =>
          new Promise<{ fileName: string; html: string }>((resolve) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({ fileName: file.name, html: String(reader.result || '') });
            reader.onerror = () => resolve({ fileName: file.name, html: '' });
            reader.readAsText(file);
          })
      )
    );

    const map: Record<string, string> = {};
    pages.forEach((p) => {
      map[p.fileName] = p.html;
    });
    rawPagesRef.current = map;
    const result = auditMultiplePages(pages);
    onSetBulkSummary(result, false);
  };

  const handleExportBulkReport = () => {
    if (!summary) return;
    if (!isPro) {
      onOpenProModal();
      return;
    }
    const html = generateBulkWhiteLabelHtmlReport(summary, branding, {
      isDemoPreview: false,
    });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `site-audit-report-${new Date().toISOString().slice(0, 10)}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-6">
      {/* Header & Dropzone */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">{t.bulkTitle}</h2>
              {!isPro && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-700">
                  <Lock className="w-3 h-3" /> PRO
                </span>
              )}
              {isBulkDemo && summary && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
                  {t.demoPreviewBadge}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{t.bulkSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={handleLoadDemoPack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold hover:bg-indigo-100 transition shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {t.bulkDemoBtn}
          </button>
        </div>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".html,.htm"
          className="hidden"
          onChange={(e) => {
            void processFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void processFiles(e.dataTransfer.files);
          }}
          onClick={() => {
            if (!isPro) {
              onOpenProModal();
            } else {
              inputRef.current?.click();
            }
          }}
          className={`rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition ${
            isPro
              ? 'border-indigo-300 bg-indigo-50/40 hover:bg-indigo-50/80'
              : 'border-slate-300 bg-slate-50 hover:border-indigo-300'
          }`}
        >
          <FolderUp
            className={`w-9 h-9 mx-auto mb-2 ${isPro ? 'text-indigo-600' : 'text-slate-400'}`}
          />
          <p className="text-sm font-bold text-slate-800">{t.bulkDropHint}</p>
          <p className="text-xs text-slate-500 mt-1">
            {isPro
              ? 'Supports unlimited local HTML files — processed instantaneously in your browser.'
              : 'Click "Preview 3-Page Demo Pack" above to explore free, or unlock Pro to upload your own client site files.'}
          </p>
        </div>
      </section>

      {/* Bulk Results */}
      {summary && summary.totalPages > 0 && (
        <>
          {/* Site-Wide Executive Scorecard */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex flex-col lg:flex-row items-center lg:items-start gap-6">
              <div className="shrink-0 px-4">
                <ScoreGauge
                  score={summary.averageScore}
                  grade={summary.overallGrade}
                  size={132}
                  label={`${summary.totalPages} Pages Average`}
                />
              </div>

              <div className="flex-1 w-full">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-50 text-rose-700">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {summary.totalCritical} Critical
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-800">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {summary.totalWarnings} Warnings
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {summary.totalPassed} Passed
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleExportBulkReport}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition"
                  >
                    {!isPro ? <Lock className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                    {t.bulkExportBtn}
                  </button>
                </div>

                {/* Category Averages */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4">
                  {CATEGORIES.map((cat) => {
                    const avg = summary.categoryAverages[cat];
                    const palette = getScorePalette(avg);
                    return (
                      <div
                        key={cat}
                        className="p-3 rounded-xl border border-slate-200 bg-slate-50/60"
                      >
                        <div className="text-[11px] font-semibold text-slate-600 truncate">
                          {t.catLabels[cat]}
                        </div>
                        <div className={`text-xl font-extrabold mt-1 ${palette.text}`}>
                          {avg}
                          <span className="text-xs font-medium text-slate-400">/100</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mt-2">
                          <div
                            className={`h-full rounded-full ${palette.bar}`}
                            style={{ width: `${avg}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Page-by-Page Breakdown Table */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Page-by-Page Breakdown ({summary.totalPages} pages)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="px-6 py-3 font-bold">Page / File</th>
                    <th className="px-4 py-3 font-bold">Score</th>
                    <th className="px-4 py-3 font-bold">Critical</th>
                    <th className="px-4 py-3 font-bold">Warnings</th>
                    <th className="px-4 py-3 font-bold">Words</th>
                    <th className="px-6 py-3 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.reports.map((rep) => {
                    const palette = getScorePalette(rep.overallScore);
                    return (
                      <tr key={rep.id} className="hover:bg-slate-50/70 transition">
                        <td className="px-6 py-3.5">
                          <div className="font-bold text-slate-900">
                            {rep.fileName || rep.pageUrl}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-xs">
                            {rep.preview.title || '(Missing title)'}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold ${palette.badgeBg} ${palette.badgeText}`}
                          >
                            {rep.overallScore}/100 · {rep.overallGrade}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-bold text-rose-600">
                          {rep.counts.critical}
                        </td>
                        <td className="px-4 py-3.5 font-bold text-amber-600">
                          {rep.counts.warning}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {rep.stats.wordCount.toLocaleString()}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              const raw =
                                (rep.fileName && rawPagesRef.current[rep.fileName]) ||
                                DEMO_BULK_PACK.find((p) => p.fileName === rep.fileName)?.html ||
                                '';
                              onInspectPage(rep, raw, isBulkDemo);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 transition"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {t.bulkInspectBtn}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Top Recurring Site-Wide Issues */}
          {summary.topSiteWideIssues.length > 0 && (
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">
                  Top Recurring Site-Wide Issues (Template Fixes)
                </h3>
              </div>
              <div className="divide-y divide-slate-100">
                {summary.topSiteWideIssues.map((issue) => (
                  <div
                    key={issue.checkId}
                    className="px-6 py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          issue.severity === 'critical'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {issue.severity}
                      </span>
                      <span className="font-bold text-slate-900 truncate">{issue.title}</span>
                      <span className="text-slate-400 hidden sm:inline">
                        · {t.catLabels[issue.category]}
                      </span>
                    </div>
                    <span className="shrink-0 font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg">
                      {issue.affectedPages} / {issue.totalPages} pages
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
