import React, { useState } from 'react';
import {
  BookOpen,
  Upload,
  Sparkles,
  FileSpreadsheet,
  Highlighter,
  Film,
  Feather,
  Download,
  ShieldCheck,
  Loader2,
  AlertCircle,
  ExternalLink,
  Usb,
} from 'lucide-react';

interface LandingViewProps {
  onOpenImport: () => void;
  onLoadDemoArchive: () => Promise<void>;
}

interface ExportGuideCard {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  badge: string;
  formats: string;
  accent: string;
  steps: Array<React.ReactNode>;
  links?: Array<{ label: string; href: string }>;
}

const EXPORT_GUIDES: ExportGuideCard[] = [
  {
    id: 'goodreads',
    icon: FileSpreadsheet,
    title: 'Goodreads Library',
    badge: 'Recommended first',
    formats: '.csv · DSAR .zip · Public Profile URL',
    accent: 'text-[var(--accent-primary)]',
    steps: [
      <>
        Open <strong>My Books → Import and export</strong> on Goodreads using the button below.
      </>,
      <>
        Click <strong>Export Library</strong> and wait a few seconds for the{' '}
        <code className="px-1 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-ledger)] text-[11px]">
          goodreads_library_export.csv
        </code>{' '}
        download link to appear.
      </>,
      <>
        <em>Optional (richer history):</em> Request your full account archive for reading-session
        durations, quotes, and yearly goals, then drop the resulting{' '}
        <code className="px-1 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-ledger)] text-[11px]">
          .zip
        </code>{' '}
        into the importer.
      </>,
    ],
    links: [
      { label: 'Export Goodreads CSV', href: 'https://www.goodreads.com/review/import' },
      { label: 'Request Full Archive (.zip)', href: 'https://www.goodreads.com/user/request_data' },
    ],
  },
  {
    id: 'kindle',
    icon: Highlighter,
    title: 'Kindle Highlights',
    badge: 'USB or App',
    formats: 'My Clippings.txt · Notebook.html',
    accent: 'text-[var(--accent-gold)]',
    steps: [
      <>
        Plug your Kindle into your computer with a <strong>USB data cable</strong> (charging-only
        cables won&apos;t mount storage) and unlock the screen if prompted.
      </>,
      <>
        Open the mounted <strong>Kindle</strong> drive and navigate to the{' '}
        <code className="px-1 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-ledger)] text-[11px]">
          documents/
        </code>{' '}
        folder.
      </>,
      <>
        Copy{' '}
        <code className="px-1 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-ledger)] text-[11px]">
          My Clippings.txt
        </code>{' '}
        and drop it into the importer. <em>No USB?</em> Export a book&apos;s Notebook as{' '}
        <code className="px-1 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-ledger)] text-[11px]">
          .html
        </code>{' '}
        from the Kindle app and import that instead.
      </>,
    ],
  },
  {
    id: 'scriptor',
    icon: Feather,
    title: 'Scriptor (Obsidian)',
    badge: 'Writing stats',
    formats: 'data.json · scriptor_telemetry_*.json',
    accent: 'text-emerald-600 dark:text-emerald-400',
    steps: [
      <>
        <strong>Install:</strong> Copy the{' '}
        <code className="px-1 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-ledger)] text-[11px]">
          scriptor
        </code>{' '}
        plugin folder into{' '}
        <code className="px-1 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-ledger)] text-[11px]">
          &lt;your-vault&gt;/.obsidian/plugins/scriptor/
        </code>{' '}
        (Community Plugins listing coming soon).
      </>,
      <>
        In Obsidian, open <strong>Settings → Community plugins</strong>, click{' '}
        <strong>Reload plugins</strong>, and enable <strong>Scriptor</strong>.
      </>,
      <>
        <strong>Export:</strong> Grab{' '}
        <code className="px-1 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-ledger)] text-[11px]">
          data.json
        </code>{' '}
        from that plugin folder (or any{' '}
        <code className="px-1 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-ledger)] text-[11px]">
          scriptor_telemetry_*.json
        </code>{' '}
        export) and drop it into Ex Libris to unlock <strong>The Scriptorium</strong> and writing
        stats in <strong>The Almanac</strong>.
      </>,
    ],
  },
  {
    id: 'letterboxd',
    icon: Film,
    title: 'Letterboxd Diary',
    badge: 'Optional',
    formats: '.zip · diary.csv / watched.csv',
    accent: 'text-sky-600 dark:text-sky-400',
    steps: [
      <>
        Open your Letterboxd account <strong>Settings → Import &amp; Export</strong> page below.
      </>,
      <>
        Click <strong>Export Your Data</strong> to download your personal{' '}
        <code className="px-1 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-ledger)] text-[11px]">
          .zip
        </code>{' '}
        archive.
      </>,
      <>
        Drop the untouched{' '}
        <code className="px-1 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-ledger)] text-[11px]">
          .zip
        </code>{' '}
        directly into Ex Libris to cross-reference watched films and adaptations alongside your
        books.
      </>,
    ],
    links: [
      { label: 'Export Letterboxd Data', href: 'https://letterboxd.com/settings/data/' },
    ],
  },
];

export const LandingView: React.FC<LandingViewProps> = ({
  onOpenImport,
  onLoadDemoArchive,
}) => {
  const [isLoadingDemo, setIsLoadingDemo] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  const handleLoadDemo = async () => {
    if (isLoadingDemo) return;
    setIsLoadingDemo(true);
    setDemoError(null);
    try {
      await onLoadDemoArchive();
    } catch (err: any) {
      setDemoError(err?.message || 'Could not load demo archive.');
    } finally {
      setIsLoadingDemo(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-6 sm:py-10 space-y-8 animate-fadeIn">
      {/* 1. Hero Card */}
      <section className="p-6 sm:p-10 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-ledger)] shadow-xs relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-72 h-72 rounded-full bg-[var(--accent-primary)]/5 blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-ledger)] text-[11px] font-mono-tabular text-[var(--text-muted)]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Local-first &amp; private — your reading data never leaves your browser</span>
          </div>

          <div className="space-y-2.5">
            <h1 className="font-serif-editorial text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-ink)]">
              Welcome to Ex Libris
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-muted)] max-w-2xl leading-relaxed">
              A personal reading archive, writing log, and annual almanac. Follow the quick export
              steps below to bring in your Goodreads, Kindle, Scriptor, or Letterboxd files—or take
              a tour with our fictional demo archive.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenImport}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer shadow-xs"
            >
              <Upload className="w-4 h-4" />
              <span>Import Your Archive</span>
            </button>

            <button
              type="button"
              onClick={handleLoadDemo}
              disabled={isLoadingDemo}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-ledger)] hover:border-[var(--accent-gold)] text-[var(--text-ink)] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {isLoadingDemo ? (
                <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-gold)]" />
              ) : (
                <Sparkles className="w-4 h-4 text-[var(--accent-gold)]" />
              )}
              <span>{isLoadingDemo ? 'Loading Demo Archive...' : 'Load Demo Archive'}</span>
            </button>
          </div>

          {demoError && (
            <div className="inline-flex items-center gap-2 text-xs text-red-600 dark:text-red-400 font-mono-tabular">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{demoError}</span>
            </div>
          )}
        </div>
      </section>

      {/* 2. Step-by-Step Export Guide */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-[var(--border-ledger)]">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            <h2 className="font-serif-editorial text-xl sm:text-2xl font-bold text-[var(--text-ink)]">
              How to Export Your Data
            </h2>
          </div>
          <span className="text-xs font-mono-tabular text-[var(--text-muted)]">
            Start with Goodreads, then layer in Kindle, Scriptor, or Letterboxd anytime
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EXPORT_GUIDES.map((guide) => {
            const Icon = guide.icon;
            return (
              <article
                key={guide.id}
                className="p-5 sm:p-6 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] shadow-2xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${guide.accent}`} />
                      <h3 className="font-serif-editorial text-lg font-bold text-[var(--text-ink)]">
                        {guide.title}
                      </h3>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono-tabular bg-[var(--bg-surface)] border border-[var(--border-ledger)] text-[var(--text-muted)] shrink-0">
                      {guide.badge}
                    </span>
                  </div>

                  <div className="text-[11px] font-mono-tabular text-[var(--text-muted)] flex items-center gap-1.5">
                    {guide.id === 'kindle' && <Usb className="w-3 h-3 shrink-0" />}
                    <span>{guide.formats}</span>
                  </div>

                  <ol className="space-y-2 text-xs text-[var(--text-ink)]/90 leading-relaxed list-decimal list-inside marker:font-mono-tabular marker:text-[var(--text-muted)]">
                    {guide.steps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                </div>

                {guide.links && guide.links.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--border-ledger)]/70">
                    {guide.links.map((link) => (
                      <a
                        key={link.href}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-ledger)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-ink)] transition-colors"
                      >
                        <span>{link.label}</span>
                        <ExternalLink className="w-3 h-3 text-[var(--text-muted)]" />
                      </a>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-[var(--text-muted)]">
            Ready with your files? Everything is parsed right in your browser—no account or upload
            required.
          </p>
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-ledger)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-ink)] transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>Open Importer</span>
          </button>
        </div>
      </section>

      {/* 3. Review Demo Files */}
      <section className="p-5 sm:p-6 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-ledger)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-serif-editorial text-base font-bold text-[var(--text-ink)]">
            Want to inspect the sample files first?
          </h3>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            Download our fictional demo files to check the expected format or drag them into the
            importer yourself.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 font-mono-tabular text-xs">
          <a
            href="./demo/demo_goodreads_library.csv"
            download="demo_goodreads_library.csv"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-ledger)] hover:border-[var(--accent-primary)] text-[var(--text-ink)] transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>demo_goodreads_library.csv</span>
          </a>
          <a
            href="./demo/demo_my_clippings.txt"
            download="demo_my_clippings.txt"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-ledger)] hover:border-[var(--accent-gold)] text-[var(--text-ink)] transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
            <span>demo_my_clippings.txt</span>
          </a>
        </div>
      </section>
    </div>
  );
};

export default LandingView;
