export type Lang = 'en' | 'vi';

export interface Translations {
  tagline: string;
  privacyBadge: string;
  proActive: string;
  upgradePro: string;
  tabSingle: string;
  tabSocial: string;
  tabBulk: string;
  tabWhiteLabel: string;
  demoPreviewBadge: string;
  pasteHtmlTitle: string;
  pasteHtmlPlaceholder: string;
  pageUrlLabel: string;
  pageUrlPlaceholder: string;
  uploadHtmlBtn: string;
  runAuditBtn: string;
  clearBtn: string;
  loadDemo1: string;
  loadDemo2: string;
  overallScore: string;
  quickWinsTitle: string;
  copyMarkdown: string;
  copied: string;
  allCategories: string;
  allSeverities: string;
  critical: string;
  warning: string;
  passed: string;
  copyFixCode: string;
  offendingElements: string;
  recommendedFix: string;
  catLabels: {
    seo: string;
    social: string;
    accessibility: string;
    performance: string;
    security: string;
  };
  socialTitle: string;
  socialSubtitle: string;
  googleSerpPreview: string;
  twitterCardPreview: string;
  ogCardPreview: string;
  quickMetaBuilder: string;
  copyMetaTags: string;
  bulkTitle: string;
  bulkSubtitle: string;
  bulkDropHint: string;
  bulkDemoBtn: string;
  bulkExportBtn: string;
  bulkInspectBtn: string;
  whiteLabelTitle: string;
  whiteLabelSubtitle: string;
  downloadHtmlReport: string;
  printPdfReport: string;
  bookmarkletTitle: string;
  bookmarkletSubtitle: string;
  copyBookmarklet: string;
  unlockProCta: string;
  proModalTitle: string;
  proModalSubtitle: string;
  buyLifetimeBtn: string;
  activateKeyLabel: string;
  activateBtn: string;
  deactivateBtn: string;
}

export const DICT: Record<Lang, Translations> = {
  en: {
    tagline: 'Offline SEO, Accessibility & White-Label Client Auditor',
    privacyBadge: '100% Local · 0 Bytes Uploaded',
    proActive: 'Pro Active',
    upgradePro: 'Upgrade Pro',
    tabSingle: '1. Single-Page Audit',
    tabSocial: '2. Social & SERP Previews',
    tabBulk: '3. Bulk Site Audit',
    tabWhiteLabel: '4. White-Label Client Report',
    demoPreviewBadge: 'Demo Preview',
    pasteHtmlTitle: 'Paste HTML Source or Upload .html File',
    pasteHtmlPlaceholder:
      'Paste full page HTML here (View Page Source → Ctrl+A → Ctrl+C, or use our 1-Click Live-Tab Bookmarklet)...',
    pageUrlLabel: 'Target Page URL (optional)',
    pageUrlPlaceholder: 'https://client-website.com/',
    uploadHtmlBtn: 'Upload .html',
    runAuditBtn: 'Run 37-Point Audit',
    clearBtn: 'Clear',
    loadDemo1: 'Demo 1: Broken Prospect (D)',
    loadDemo2: 'Demo 2: Optimized SaaS (A+)',
    overallScore: 'Overall Audit Score',
    quickWinsTitle: 'Top Priority Quick Wins',
    copyMarkdown: 'Copy Markdown Checklist',
    copied: 'Copied!',
    allCategories: 'All Pillars',
    allSeverities: 'All Statuses',
    critical: 'Critical',
    warning: 'Warnings',
    passed: 'Passed',
    copyFixCode: 'Copy Fix Snippet',
    offendingElements: 'Detected Offending Elements',
    recommendedFix: 'Recommended Fix',
    catLabels: {
      seo: 'Technical SEO',
      social: 'Social & OpenGraph',
      accessibility: 'Accessibility (WCAG)',
      performance: 'Performance',
      security: 'Security & Trust',
    },
    socialTitle: 'Live Google SERP & Social Share Previews',
    socialSubtitle:
      'See exactly how this page renders on Google Search, X (Twitter), LinkedIn & Facebook — and fix missing tags instantly.',
    googleSerpPreview: 'Google Search (SERP) Preview',
    twitterCardPreview: 'X / Twitter Card Preview',
    ogCardPreview: 'LinkedIn / Facebook / Slack Card',
    quickMetaBuilder: 'Interactive Meta Tag Fixer',
    copyMetaTags: 'Copy Fixed <head> Meta Tags',
    bulkTitle: 'Bulk Multi-Page Site Audit',
    bulkSubtitle:
      'Drop multiple HTML files at once to generate a unified site-wide scorecard, detect recurring template bugs, and export a multi-page client report.',
    bulkDropHint: 'Drop multiple .html / .htm files here or click to browse',
    bulkDemoBtn: 'Preview 3-Page Demo Pack',
    bulkExportBtn: 'Export White-Label Site Report',
    bulkInspectBtn: 'Inspect Page',
    whiteLabelTitle: 'White-Label Client Report Studio',
    whiteLabelSubtitle:
      'Customize with your agency branding, accent color, logo, and proposal pitch — then download a standalone HTML report or Print to PDF in 1 click.',
    downloadHtmlReport: 'Download Client HTML Report',
    printPdfReport: 'Print / Save as PDF',
    bookmarkletTitle: '1-Click Live-Tab DOM + Timing Capture Bookmarklet',
    bookmarkletSubtitle:
      'Capture the live rendered HTML AND real browser Navigation Timing (TTFB, DOM Ready, Full Load, Transfer Size) of any website — including localhost, staging, or logged-in pages — directly to your clipboard in 1 click.',
    copyBookmarklet: 'Copy Bookmarklet Code',
    unlockProCta: 'Unlock Pro Lifetime',
    proModalTitle: 'Upgrade to PageAudit Local Pro',
    proModalSubtitle:
      'One-time payment. No subscriptions. 100% offline forever. Win more web dev & SEO clients with branded reports.',
    buyLifetimeBtn: 'Get Pro Lifetime',
    activateKeyLabel: 'Already bought? Activate your Gumroad License Key',
    activateBtn: 'Activate License',
    deactivateBtn: 'Deactivate License',
  },
  vi: {
    tagline: 'Kiểm Tra SEO, WCAG & Xuất Báo Cáo Khách Hàng 100% Offline',
    privacyBadge: '100% Cục Bộ · 0 Byte Tải Lên',
    proActive: 'Đã Mở Pro',
    upgradePro: 'Nâng Cấp Pro',
    tabSingle: '1. Kiểm Tra 1 Trang',
    tabSocial: '2. Xem Trước SERP & MXH',
    tabBulk: '3. Quét Hàng Loạt',
    tabWhiteLabel: '4. Báo Cáo Thương Hiệu Riêng',
    demoPreviewBadge: 'Xem Thử Demo',
    pasteHtmlTitle: 'Dán Mã HTML Hoặc Tải Lên File .html',
    pasteHtmlPlaceholder:
      'Dán mã HTML đầy đủ của trang web tại đây (Ctrl+U → Ctrl+A → Ctrl+C, hoặc dùng Bookmarklet 1 chạm)...',
    pageUrlLabel: 'URL Trang Web (tuỳ chọn)',
    pageUrlPlaceholder: 'https://website-khach-hang.com/',
    uploadHtmlBtn: 'Tải file .html',
    runAuditBtn: 'Chạy 37 Tiêu Chí',
    clearBtn: 'Xoá',
    loadDemo1: 'Demo 1: Web Lỗi (Hạng D)',
    loadDemo2: 'Demo 2: SaaS Chuẩn (Hạng A+)',
    overallScore: 'Điểm Tổng Thể',
    quickWinsTitle: 'Ưu Tiên Khắc Phục Nhanh',
    copyMarkdown: 'Copy Checklist Markdown',
    copied: 'Đã Copy!',
    allCategories: 'Tất Cả Nhóm',
    allSeverities: 'Tất Cả Mức Độ',
    critical: 'Nghiêm Trọng',
    warning: 'Cảnh Báo',
    passed: 'Đạt Chuẩn',
    copyFixCode: 'Copy Code Sửa Lỗi',
    offendingElements: 'Thẻ HTML Phát Hiện Lỗi',
    recommendedFix: 'Khuyến Nghị Sửa',
    catLabels: {
      seo: 'SEO Kỹ Thuật',
      social: 'Mạng Xã Hội & OG',
      accessibility: 'Trợ Năng (WCAG)',
      performance: 'Hiệu Năng',
      security: 'Bảo Mật & Tin Cậy',
    },
    socialTitle: 'Xem Trước Trực Tiếp Google SERP & Thẻ Mạng Xã Hội',
    socialSubtitle:
      'Kiểm tra cách trang hiển thị trên Google, X (Twitter), LinkedIn & Facebook — chỉnh sửa trực tiếp và copy thẻ meta chuẩn.',
    googleSerpPreview: 'Xem Trước Google Tìm Kiếm (SERP)',
    twitterCardPreview: 'Xem Trước Thẻ X / Twitter',
    ogCardPreview: 'Xem Trước Thẻ Facebook / LinkedIn / Slack',
    quickMetaBuilder: 'Trình Tạo Nhanh Thẻ Meta Chuẩn',
    copyMetaTags: 'Copy Thẻ Meta <head> Đã Sửa',
    bulkTitle: 'Quét Hàng Loạt Nhiều Trang Web',
    bulkSubtitle:
      'Kéo thả nhiều file HTML cùng lúc để xem điểm tổng toàn site, phát hiện lỗi lặp lại theo template và xuất báo cáo đa trang.',
    bulkDropHint: 'Kéo thả nhiều file .html / .htm vào đây hoặc bấm chọn file',
    bulkDemoBtn: 'Xem Thử Gói Demo 3 Trang',
    bulkExportBtn: 'Xuất Báo Cáo Tổng Toàn Site',
    bulkInspectBtn: 'Xem Chi Tiết',
    whiteLabelTitle: 'Xưởng Tạo Báo Cáo Khách Hàng Thương Hiệu Riêng',
    whiteLabelSubtitle:
      'Gắn tên Agency, logo, màu thương hiệu và lời đề xuất dự án — tải về file HTML độc lập hoặc In ra PDF sắc nét chỉ với 1 cú bấm.',
    downloadHtmlReport: 'Tải Báo Cáo HTML Khách Hàng',
    printPdfReport: 'In / Lưu Thành PDF',
    bookmarkletTitle: 'Bookmarklet 1-Chạm Lấy DOM + Tốc Độ Tải Thực Tế',
    bookmarkletSubtitle:
      'Lấy nguyên mã HTML đang hiển thị CÙNG thông số tốc độ tải thật từ trình duyệt (TTFB, DOM Ready, Full Load, Transfer Size) của bất kỳ trang web nào — kể cả localhost hay trang đăng nhập — vào clipboard chỉ bằng 1 click.',
    copyBookmarklet: 'Copy Mã Bookmarklet',
    unlockProCta: 'Mở Khóa Pro Trọn Đời',
    proModalTitle: 'Nâng Cấp PageAudit Local Pro',
    proModalSubtitle:
      'Thanh toán 1 lần dùng trọn đời. Không thuê bao tháng. 100% offline. Chốt khách thiết kế web & SEO chuyên nghiệp hơn.',
    buyLifetimeBtn: 'Mua Bản Pro Trọn Đời',
    activateKeyLabel: 'Đã mua? Nhập License Key Gumroad để kích hoạt',
    activateBtn: 'Kích Hoạt Key',
    deactivateBtn: 'Gỡ License Key',
  },
};
