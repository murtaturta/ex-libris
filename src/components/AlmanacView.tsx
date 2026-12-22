import React, { useMemo, useState, useEffect } from 'react';
import {
  BookOpen,
  Calendar,
  Compass,
  Feather,
  Film,
  Flame,
  Globe,
  Layers,
  Quote,
  Scale,
  Sparkles,
  Star,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import type {
  Book,
  EnrichmentCacheMap,
  LibraryBundle,
  UserLocalState,
} from '../types/library';
import {
  computeAnnualAlmanac,
  getAvailableAlmanacYears,
  type AlmanacSpineBook,
} from '../lib/analytics/almanac';
import { formatPublicationYear } from '../lib/formatters';

export interface AlmanacViewProps {
  bundle: LibraryBundle;
  userState: UserLocalState;
  enrichmentCache: EnrichmentCacheMap;
  onSelectBook: (book: Book) => void;
  onSelectBookById: (bookId: string | null, fallbackTitle?: string) => void;
}

type RhythmMode = 'all' | 'reading' | 'writing' | 'cinema';

function formatDelta(val: number | null | undefined, suffix = ''): { text: string; positive: boolean; neutral: boolean } | null {
  if (val === null || val === undefined) return null;
  if (val === 0) return { text: `±0${suffix}`, positive: false, neutral: true };
  const sign = val > 0 ? '+' : '';
  return {
    text: `${sign}${Number.isInteger(val) ? val.toLocaleString() : val.toFixed(2)}${suffix}`,
    positive: val > 0,
    neutral: false,
  };
}

function getSpinePalette(book: AlmanacSpineBook): { bg: string; border: string; text: string } {
  const r = book.myRating;
  if (r === null || r === undefined || r <= 0) {
    return { bg: '#D6CEBC', border: '#9E937C', text: '#1C1B18' }; // Unrated Parchment
  }
  if (r >= 4.5) {
    return { bg: '#9E3B24', border: '#7B2C19', text: '#FAF8F2' }; // Archival Terracotta (4.5–5★)
  }
  if (r >= 3.5) {
    return { bg: '#2F4858', border: '#1E303B', text: '#FAF8F2' }; // Deep Slate Ink (3.5–4.4★)
  }
  if (r >= 2.5) {
    return { bg: '#5C6658', border: '#41493E', text: '#FAF8F2' }; // Muted Sage (2.5–3.4★)
  }
  return { bg: '#847467', border: '#61554B', text: '#FAF8F2' }; // Warm Umber (≤2.4★, readable in dark mode)
}

function getSpineWidth(pages: number): number {
  if (!pages || pages <= 0) return 30;
  return Math.max(26, Math.min(64, Math.round(18 + pages / 18)));
}

const UNIFORM_SPINE_HEIGHT = 188;

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const AlmanacView: React.FC<AlmanacViewProps> = ({
  bundle,
  userState,
  enrichmentCache,
  onSelectBookById,
}) => {
  const availableYears = useMemo(
    () => getAvailableAlmanacYears(bundle, userState),
    [bundle, userState]
  );

  const [selectedYear, setSelectedYear] = useState<number>(
    () => availableYears[0] ?? new Date().getFullYear()
  );

  useEffect(() => {
    if (availableYears.length > 0 && !availableYears.includes(selectedYear)) {
      setSelectedYear(availableYears[0]);
    }
  }, [availableYears, selectedYear]);

  const [rhythmMode, setRhythmMode] = useState<RhythmMode>('all');
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);
  const [hoveredSpine, setHoveredSpine] = useState<AlmanacSpineBook | null>(null);

  const almanac = useMemo(
    () => computeAnnualAlmanac(selectedYear, bundle, userState, enrichmentCache),
    [selectedYear, bundle, userState, enrichmentCache]
  );

  const booksByMonth = useMemo(() => {
    const groups = new Map<number, AlmanacSpineBook[]>();
    for (const book of almanac.booksRead) {
      const m = book.month ?? 0;
      const list = groups.get(m) || [];
      list.push(book);
      groups.set(m, list);
    }
    return Array.from(groups.entries())
      .sort(([a], [b]) => {
        if (a === 0) return 1;
        if (b === 0) return -1;
        return a - b;
      })
      .map(([month, books]) => ({
        month,
        label: month >= 1 && month <= 12 ? SHORT_MONTHS[month - 1] : 'Undated',
        books,
      }));
  }, [almanac.booksRead]);

  const maxMonthlyPages = useMemo(
    () => Math.max(1, ...almanac.monthly.map((m) => m.pagesRead)),
    [almanac.monthly]
  );
  const maxMonthlyWords = useMemo(
    () => Math.max(1, ...almanac.monthly.map((m) => m.wordsWritten)),
    [almanac.monthly]
  );
  const maxMonthlyFilms = useMemo(
    () => Math.max(1, ...almanac.monthly.map((m) => m.filmsWatched)),
    [almanac.monthly]
  );

  const activeMonthBucket = useMemo(() => {
    if (hoveredMonth !== null) {
      return almanac.monthly.find((m) => m.month === hoveredMonth) || null;
    }
    return almanac.peakReadingMonth || almanac.writing.peakMonth || almanac.cinema.peakMonth || null;
  }, [hoveredMonth, almanac]);

  const totalTranslatedDenom = Math.max(1, almanac.translatedCount + almanac.originalCount);
  const translatedPct = Math.round((almanac.translatedCount / totalTranslatedDenom) * 100);

  if (availableYears.length === 0) {
    return (
      <section className="p-10 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] text-center space-y-3">
        <Calendar className="w-8 h-8 mx-auto text-[var(--accent-primary)] opacity-80" />
        <h1 className="font-serif-editorial text-2xl font-bold text-[var(--text-ink)]">
          The Annual Almanac
        </h1>
        <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto font-serif-editorial italic">
          No dated reading, writing, or cinema records found yet. Import your Goodreads archive,
          Scriptor telemetry, or Letterboxd export to assemble your yearly chronicle.
        </p>
      </section>
    );
  }

  const volDelta = formatDelta(almanac.deltaVsPrevious?.volumesDelta);
  const pageDelta = formatDelta(almanac.deltaVsPrevious?.pagesDelta);
  const wordDelta = formatDelta(almanac.deltaVsPrevious?.wordsDelta);
  const filmDelta = formatDelta(almanac.deltaVsPrevious?.filmsDelta);
  const ratingDelta = formatDelta(almanac.deltaVsPrevious?.avgRatingDelta, '★');

  const showReadingBar = rhythmMode === 'all' || rhythmMode === 'reading';
  const showWritingBar = (rhythmMode === 'all' || rhythmMode === 'writing') && almanac.writing.hasData;
  const showCinemaBar = (rhythmMode === 'all' || rhythmMode === 'cinema') && almanac.cinema.hasData;

  return (
    <div className="space-y-10 pb-20">
      {/* 1. Editorial Masthead & Dynamic Year Switcher */}
      <section className="relative p-6 sm:p-8 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] shadow-xs overflow-hidden">
        <div className="absolute -top-12 -right-12 w-80 h-80 bg-[var(--accent-primary)]/5 rounded-full blur-3xl pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] border border-[var(--accent-primary)]/20 text-[11px] font-mono-tabular font-semibold uppercase tracking-wider">
              <Calendar className="w-3.5 h-3.5" />
              <span>Annual Monograph</span>
            </div>
            <h1 className="font-serif-editorial text-3xl sm:text-5xl font-bold tracking-tight text-[var(--text-ink)]">
              The {almanac.year} Almanac
            </h1>
            <p className="font-serif-editorial text-base sm:text-lg italic text-[var(--text-muted)] leading-relaxed">
              A proper year in review — reading, writing, cinema, pacing, and taste divergence,
              with zero corporate fluff.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-ledger)] self-start lg:self-auto">
            {availableYears.map((yr) => {
              const active = yr === selectedYear;
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => {
                    setSelectedYear(yr);
                    setHoveredMonth(null);
                    setHoveredSpine(null);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono-tabular transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-primary)] text-white font-bold shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-card)]'
                  }`}
                >
                  {yr}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Hero Ledger KPI Band (with YoY Deltas) */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <KpiCard
          label="Volumes Read"
          value={almanac.volumesRead.toLocaleString()}
          sub={`${almanac.reReadsCount} re-reads · ${almanac.dnfCount} DNF`}
          delta={volDelta}
          prevYear={almanac.deltaVsPrevious?.previousYear}
          icon={<BookOpen className="w-4 h-4 text-[var(--accent-primary)]" />}
        />
        <KpiCard
          label="Pages Read"
          value={almanac.pagesRead.toLocaleString()}
          sub={almanac.volumesRead > 0 ? `${almanac.avgPagesPerBook} pp avg / book` : 'No finished volumes'}
          delta={pageDelta}
          prevYear={almanac.deltaVsPrevious?.previousYear}
          icon={<Layers className="w-4 h-4 text-[var(--accent-secondary)]" />}
        />
        <KpiCard
          label="Words Written"
          value={almanac.writing.hasData ? almanac.writing.totalWords.toLocaleString() : '—'}
          sub={
            almanac.writing.hasData
              ? `${almanac.writing.activeDays} active days · ${almanac.writing.goalDaysHit} goals`
              : 'No Scriptor data in year'
          }
          delta={wordDelta}
          prevYear={almanac.deltaVsPrevious?.previousYear}
          icon={<Feather className="w-4 h-4 text-[var(--accent-primary)]" />}
        />
        <KpiCard
          label="Films Watched"
          value={almanac.cinema.hasData ? almanac.cinema.filmsWatched.toLocaleString() : '—'}
          sub={
            almanac.cinema.hasData
              ? `${almanac.cinema.rewatchesCount} rewatches${almanac.cinema.averageRating ? ` · ${almanac.cinema.averageRating}★` : ''}`
              : 'No Letterboxd logs in year'
          }
          delta={filmDelta}
          prevYear={almanac.deltaVsPrevious?.previousYear}
          icon={<Film className="w-4 h-4 text-[var(--accent-secondary)]" />}
        />
        <KpiCard
          label="Mean Rating"
          value={almanac.averageRating !== null ? `${almanac.averageRating.toFixed(2)}★` : '—'}
          sub={`${almanac.canon5StarBooks.length} five-star · ${almanac.ratedCount} rated`}
          delta={ratingDelta}
          prevYear={almanac.deltaVsPrevious?.previousYear}
          icon={<Star className="w-4 h-4 text-[var(--accent-gold)]" />}
          className="col-span-2 lg:col-span-1"
        />
      </section>

      {/* 3. Proportional Physical Year Shelf */}
      {almanac.booksRead.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-[var(--border-ledger)]">
            <div>
              <h2 className="font-serif-editorial text-xl sm:text-2xl font-bold text-[var(--text-ink)]">
                The {almanac.year} Shelf
              </h2>
              <p className="text-xs text-[var(--text-muted)] font-serif-editorial">
                Every volume finished in chronological order — spine width scaled by page count,
                color by rating. Click any spine to open its dossier.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[10px] font-mono-tabular text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs" style={{ background: '#9E3B24' }} /> 4.5–5★
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs" style={{ background: '#2F4858' }} /> 3.5–4.4★
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs" style={{ background: '#5C6658' }} /> 2.5–3.4★
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs" style={{ background: '#847467' }} /> ≤2.4★
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs border border-[#9E937C]" style={{ background: '#D6CEBC' }} /> Unrated
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-6 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] shadow-xs space-y-4">
            <div className="overflow-x-auto pb-2">
              <div className="flex items-end gap-4 min-h-[224px] px-1 w-max min-w-full">
                {booksByMonth.map((group, groupIdx) => (
                  <div
                    key={group.month}
                    className={`flex flex-col shrink-0 ${
                      groupIdx > 0 ? 'pl-4 border-l border-[var(--border-ledger)]/70' : ''
                    }`}
                  >
                    <div className="flex items-end gap-1.5 border-b-4 border-[var(--text-ink)]/20 pb-0.5">
                      {group.books.map((book) => {
                        const palette = getSpinePalette(book);
                        const w = getSpineWidth(book.pageCount);
                        const isHovered = hoveredSpine?.id === book.id;
                        return (
                          <button
                            key={book.id}
                            type="button"
                            onMouseEnter={() => setHoveredSpine(book)}
                            onMouseLeave={() => setHoveredSpine(null)}
                            onFocus={() => setHoveredSpine(book)}
                            onClick={() => onSelectBookById(book.id, book.title)}
                            style={{
                              width: `${w}px`,
                              height: `${UNIFORM_SPINE_HEIGHT}px`,
                              backgroundColor: palette.bg,
                              borderColor: palette.border,
                              color: palette.text,
                            }}
                            className={`group relative shrink-0 rounded-t-xs border-x border-t flex flex-col items-center justify-between py-2.5 px-0.5 transition-all duration-150 cursor-pointer shadow-xs ${
                              isHovered
                                ? '-translate-y-2 shadow-md ring-2 ring-[var(--accent-gold)]/70'
                                : 'hover:-translate-y-1.5'
                            }`}
                            title={`${book.title} — ${book.author} (${book.pageCount || '?'} pp)`}
                          >
                            <span className="text-[8px] font-mono-tabular opacity-75 leading-none">
                              {book.editionLanguage}
                            </span>
                            <span
                              className="font-serif-editorial text-[10px] font-semibold leading-tight tracking-wide truncate max-h-[126px]"
                              style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
                            >
                              {book.title}
                            </span>
                            <span className="text-[8px] font-mono-tabular opacity-80 leading-none">
                              {book.myRating ? `${book.myRating}★` : '—'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="pt-1.5 text-center text-[10px] font-mono-tabular uppercase tracking-wider text-[var(--text-muted)]">
                      {group.label}
                      {group.books.length > 1 ? ` · ${group.books.length}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Spine Inspector Bar (fixed height on both mobile & desktop so hover never shifts layout) */}
            <div className="h-[28px] overflow-hidden flex items-center justify-between gap-2 text-xs font-mono-tabular text-[var(--text-muted)] whitespace-nowrap">
              {hoveredSpine ? (
                <>
                  <div className="flex items-center gap-2 min-w-0 truncate">
                    <span className="font-serif-editorial font-bold text-sm text-[var(--text-ink)] truncate">
                      {hoveredSpine.title}
                    </span>
                    <span className="hidden sm:inline truncate">by {hoveredSpine.author}</span>
                  </div>
                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <span className="hidden sm:inline">{hoveredSpine.dateRead || '—'}</span>
                    <span className="hidden sm:inline">·</span>
                    <span>{hoveredSpine.pageCount > 0 ? `${hoveredSpine.pageCount} pp` : '— pp'}</span>
                    <span>·</span>
                    <span className="text-[var(--accent-gold)] font-bold">
                      {hoveredSpine.myRating ? `${hoveredSpine.myRating}★` : 'Unrated'}
                    </span>
                  </div>
                </>
              ) : (
                <span className="truncate">
                  Tap/hover spine · {almanac.booksRead.length} vols ·{' '}
                  <strong className="text-[var(--text-ink)]">{almanac.pagesRead.toLocaleString()}</strong> pp
                </span>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 4. 12-Month Cross-Media Rhythm (Reading · Writing · Cinema) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-2 border-b border-[var(--border-ledger)]">
          <div>
            <h2 className="font-serif-editorial text-xl sm:text-2xl font-bold text-[var(--text-ink)]">
              Monthly Rhythm
            </h2>
            <p className="text-xs text-[var(--text-muted)] font-serif-editorial">
              Pages read, words written, and films watched across {almanac.year}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-ledger)] self-start sm:self-auto">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'reading', label: 'Reading' },
                ...(almanac.writing.hasData ? [{ id: 'writing', label: 'Writing' }] : []),
                ...(almanac.cinema.hasData ? [{ id: 'cinema', label: 'Cinema' }] : []),
              ] as Array<{ id: RhythmMode; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRhythmMode(opt.id)}
                className={`px-2.5 py-1 rounded text-[11px] font-mono-tabular transition-colors cursor-pointer ${
                  rhythmMode === opt.id
                    ? 'bg-[var(--bg-card)] text-[var(--text-ink)] font-bold shadow-2xs border border-[var(--border-ledger)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 sm:p-6 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] shadow-xs space-y-5">
          <div className="grid grid-cols-12 gap-1.5 sm:gap-2.5 items-end h-48 pt-4">
            {almanac.monthly.map((m) => {
              const pHeight = m.pagesRead > 0 ? Math.max(6, Math.round((m.pagesRead / maxMonthlyPages) * 100)) : 0;
              const wHeight = m.wordsWritten > 0 ? Math.max(6, Math.round((m.wordsWritten / maxMonthlyWords) * 100)) : 0;
              const fHeight = m.filmsWatched > 0 ? Math.max(6, Math.round((m.filmsWatched / maxMonthlyFilms) * 100)) : 0;
              const isSelected = activeMonthBucket?.month === m.month;

              return (
                <button
                  key={m.month}
                  type="button"
                  onMouseEnter={() => setHoveredMonth(m.month)}
                  onFocus={() => setHoveredMonth(m.month)}
                  onClick={() => setHoveredMonth(m.month)}
                  className={`flex flex-col items-center h-full justify-end gap-2 group cursor-pointer rounded-md p-1 transition-colors ${
                    isSelected ? 'bg-[var(--bg-surface)]' : 'hover:bg-[var(--bg-surface)]/60'
                  }`}
                >
                  <div className="w-full flex-1 flex items-end justify-center gap-0.5 sm:gap-1 px-0.5">
                    {showReadingBar && (
                      <div
                        className="flex-1 max-w-[14px] rounded-t-xs bg-[var(--accent-primary)] transition-all duration-300"
                        style={{ height: `${pHeight}%`, opacity: pHeight > 0 ? (isSelected ? 1 : 0.85) : 0 }}
                        title={`${m.label}: ${m.pagesRead.toLocaleString()} pp (${m.booksFinished} books)`}
                      />
                    )}
                    {showWritingBar && (
                      <div
                        className="flex-1 max-w-[14px] rounded-t-xs bg-[var(--accent-gold)] transition-all duration-300"
                        style={{ height: `${wHeight}%`, opacity: wHeight > 0 ? (isSelected ? 1 : 0.85) : 0 }}
                        title={`${m.label}: ${m.wordsWritten.toLocaleString()} words`}
                      />
                    )}
                    {showCinemaBar && (
                      <div
                        className="flex-1 max-w-[14px] rounded-t-xs bg-[var(--accent-secondary)] transition-all duration-300"
                        style={{ height: `${fHeight}%`, opacity: fHeight > 0 ? (isSelected ? 1 : 0.85) : 0 }}
                        title={`${m.label}: ${m.filmsWatched} films`}
                      />
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-mono-tabular ${
                      isSelected ? 'text-[var(--text-ink)] font-bold' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {m.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[var(--border-ledger)] text-xs font-mono-tabular">
            <div className="flex flex-wrap items-center gap-4 text-[var(--text-muted)]">
              {showReadingBar && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[var(--accent-primary)]" />
                  <span>Pages Read</span>
                </span>
              )}
              {showWritingBar && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[var(--accent-gold)]" />
                  <span>Words Written</span>
                </span>
              )}
              {showCinemaBar && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[var(--accent-secondary)]" />
                  <span>Films Watched</span>
                </span>
              )}
            </div>

            {activeMonthBucket && (
              <div className="flex flex-wrap items-center gap-2 text-[var(--text-ink)]">
                <span className="font-bold">{activeMonthBucket.label} {almanac.year}:</span>
                <span>{activeMonthBucket.booksFinished} books ({activeMonthBucket.pagesRead.toLocaleString()} pp)</span>
                {almanac.writing.hasData && (
                  <>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span>{activeMonthBucket.wordsWritten.toLocaleString()} words</span>
                  </>
                )}
                {almanac.cinema.hasData && (
                  <>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span>{activeMonthBucket.filmsWatched} films</span>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. The Scriptorium Year in Review (Writing Telemetry) */}
      {almanac.writing.hasData && (
        <section className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--border-ledger)]">
            <div className="flex items-center gap-2">
              <Feather className="w-5 h-5 text-[var(--accent-gold)]" />
              <div>
                <h2 className="font-serif-editorial text-xl sm:text-2xl font-bold text-[var(--text-ink)]">
                  The Writing Year
                </h2>
                <p className="text-xs text-[var(--text-muted)] font-serif-editorial">
                  Output, cadence, streaks, and drafted folders from Scriptor telemetry
                </p>
              </div>
            </div>
            <span className="text-xs font-mono-tabular text-[var(--text-muted)]">
              Goal: {almanac.writing.dailyGoal.toLocaleString()} words/day
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Writing Core Stats */}
            <div className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <MiniStat label="Total Words" value={almanac.writing.totalWords.toLocaleString()} />
                <MiniStat label="Active Days" value={almanac.writing.activeDays.toString()} />
                <MiniStat label="Avg / Active Day" value={almanac.writing.avgWordsPerActiveDay.toLocaleString()} />
                <MiniStat
                  label="Longest Streak"
                  value={`${almanac.writing.longestStreak} day${almanac.writing.longestStreak === 1 ? '' : 's'}`}
                  icon={<Flame className="w-3.5 h-3.5 text-[var(--accent-primary)]" />}
                />
              </div>

              <div className="pt-3 border-t border-[var(--border-ledger)] text-xs font-mono-tabular flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Daily goals met</span>
                <span className="font-bold text-[var(--text-ink)]">
                  {almanac.writing.goalDaysHit} / {almanac.writing.activeDays} active days
                </span>
              </div>
            </div>

            {/* Best Single Writing Day */}
            <div className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[var(--accent-gold)] font-bold">
                  Best Single Day
                </span>
                <Zap className="w-4 h-4 text-[var(--accent-gold)]" />
              </div>

              {almanac.writing.bestDay ? (
                <>
                  <div>
                    <div className="font-serif-editorial text-2xl font-bold text-[var(--text-ink)]">
                      {almanac.writing.bestDay.words.toLocaleString()} words
                    </div>
                    <div className="text-xs font-mono-tabular text-[var(--text-muted)]">
                      {almanac.writing.bestDay.date}
                    </div>
                  </div>

                  {almanac.writing.bestDay.files.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-[var(--border-ledger)]">
                      {almanac.writing.bestDay.files.slice(0, 4).map((f, idx) => (
                        <div
                          key={`${f.fileName}-${idx}`}
                          className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular"
                        >
                          <span className="truncate text-[var(--text-ink)]">{f.fileName}</span>
                          <span className="shrink-0 text-[var(--text-muted)]">
                            {f.words.toLocaleString()} w
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-xs text-[var(--text-muted)] italic">No daily log recorded.</p>
              )}
            </div>

            {/* Top Folders / Projects */}
            <div className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] space-y-3">
              <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[var(--text-muted)] font-bold">
                Most Active Draft Folders
              </div>
              {almanac.writing.topFolders.length > 0 ? (
                <div className="space-y-2.5">
                  {almanac.writing.topFolders.map((folder) => (
                    <div key={folder.folder} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-mono-tabular">
                        <span className="text-[var(--text-ink)] truncate pr-2">{folder.folder}</span>
                        <span className="text-[var(--text-muted)] shrink-0">
                          {folder.words.toLocaleString()} w ({folder.sharePct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--accent-gold)]"
                          style={{ width: `${Math.max(4, folder.sharePct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)] italic font-serif-editorial">
                  Per-folder breakdown will appear once Scriptor exports include `dailyFiles`.
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 6. Pacing Forensics & Extremes */}
      {almanac.volumesRead > 0 && (
        <section className="space-y-4">
          <div className="pb-2 border-b border-[var(--border-ledger)]">
            <h2 className="font-serif-editorial text-xl sm:text-2xl font-bold text-[var(--text-ink)]">
              Pacing, Length &amp; Time Span
            </h2>
            <p className="text-xs text-[var(--text-muted)] font-serif-editorial">
              {almanac.medianDaysToFinish !== null
                ? `True median of ${almanac.medianDaysToFinish} days per book across ${almanac.trackedSessionsCount} tracked reading session${almanac.trackedSessionsCount === 1 ? '' : 's'}.`
                : 'No completed reading sessions with start/end durations in this year — showing length and publication span.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <ExtremeCard
              tag="Fastest Sprint"
              accent="text-emerald-600 dark:text-emerald-400"
              bookId={almanac.fastestSprint?.id}
              title={almanac.fastestSprint?.title}
              author={almanac.fastestSprint?.author}
              meta={
                almanac.fastestSprint
                  ? `${almanac.fastestSprint.durationDays}d · ${almanac.fastestSprint.pagesPerDay} pp/day`
                  : undefined
              }
              emptyText="No tracked duration"
              onSelect={onSelectBookById}
            />
            <ExtremeCard
              tag="Deepest Savor"
              accent="text-[var(--accent-primary)]"
              bookId={almanac.deepestSavor?.id}
              title={almanac.deepestSavor?.title}
              author={almanac.deepestSavor?.author}
              meta={
                almanac.deepestSavor
                  ? `${almanac.deepestSavor.durationDays} days · ${almanac.deepestSavor.pageCount || '?'} pp`
                  : undefined
              }
              emptyText="No tracked duration"
              onSelect={onSelectBookById}
            />
            <ExtremeCard
              tag="Longest Tome"
              accent="text-[var(--accent-secondary)]"
              bookId={almanac.longestBook?.id}
              title={almanac.longestBook?.title}
              author={almanac.longestBook?.author}
              meta={almanac.longestBook ? `${almanac.longestBook.pageCount.toLocaleString()} pages` : undefined}
              emptyText="No page counts"
              onSelect={onSelectBookById}
            />
            <ExtremeCard
              tag="Shortest Read"
              accent="text-[var(--text-muted)]"
              bookId={almanac.shortestBook?.id}
              title={almanac.shortestBook?.title}
              author={almanac.shortestBook?.author}
              meta={almanac.shortestBook ? `${almanac.shortestBook.pageCount.toLocaleString()} pages` : undefined}
              emptyText="No page counts"
              onSelect={onSelectBookById}
            />
            <ExtremeCard
              tag="Oldest Work Read"
              accent="text-[var(--accent-gold)]"
              bookId={almanac.oldestWork?.id}
              title={almanac.oldestWork?.title}
              author={almanac.oldestWork?.author}
              meta={
                almanac.oldestWork?.publicationYear !== null && almanac.oldestWork?.publicationYear !== undefined
                  ? `First published ${formatPublicationYear(almanac.oldestWork.publicationYear)}`
                  : undefined
              }
              emptyText="No publication year"
              onSelect={onSelectBookById}
            />
            <ExtremeCard
              tag="Newest Work Read"
              accent="text-[var(--accent-primary)]"
              bookId={almanac.newestWork?.id}
              title={almanac.newestWork?.title}
              author={almanac.newestWork?.author}
              meta={
                almanac.newestWork?.publicationYear !== null && almanac.newestWork?.publicationYear !== undefined
                  ? `First published ${formatPublicationYear(almanac.newestWork.publicationYear)}`
                  : undefined
              }
              emptyText="No publication year"
              onSelect={onSelectBookById}
            />
          </div>
        </section>
      )}

      {/* 7. 5-Star Canon & Contrarian Index */}
      {almanac.volumesRead > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-[var(--border-ledger)]">
            <Scale className="w-5 h-5 text-[var(--accent-gold)]" />
            <div>
              <h2 className="font-serif-editorial text-xl sm:text-2xl font-bold text-[var(--text-ink)]">
                5★ Canon &amp; Taste Divergence
              </h2>
              <p className="text-xs text-[var(--text-muted)] font-serif-editorial">
                Rating distribution, every 5-star work, and where you disagreed sharpest with the crowd
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Rating Distribution */}
            <div className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] space-y-3">
              <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[var(--text-muted)] font-bold">
                Rating Distribution
              </div>
              <div className="space-y-2.5">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = almanac.ratingDistribution[star] || 0;
                  const pct = almanac.ratedCount > 0 ? Math.round((count / almanac.ratedCount) * 100) : 0;
                  return (
                    <div key={star} className="flex items-center gap-2.5 text-xs font-mono-tabular">
                      <span className="w-7 font-bold text-[var(--accent-gold)]">{star}★</span>
                      <div className="flex-1 h-2.5 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor:
                              star === 5
                                ? '#C58F28'
                                : star === 4
                                ? '#2F4858'
                                : star === 3
                                ? '#9E3B24'
                                : '#7B746A',
                          }}
                        />
                      </div>
                      <span className="w-12 text-right text-[var(--text-muted)]">
                        {count} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Hidden Champions (Positive Delta) */}
            <div className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] space-y-3">
              <div className="flex items-center gap-1.5 text-[10px] font-mono-tabular uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-bold">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Hidden Champions (You &gt; Crowd)</span>
              </div>
              {almanac.contrarianLoves.length > 0 ? (
                <div className="space-y-2">
                  {almanac.contrarianLoves.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectBookById(item.id, item.title)}
                      className="w-full text-left p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-ledger)] hover:border-emerald-500/50 transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-serif-editorial font-bold text-xs text-[var(--text-ink)] truncate">
                          {item.title}
                        </div>
                        <div className="text-[10px] font-mono-tabular text-[var(--text-muted)]">
                          You {item.myRating}★ vs {item.communityRating}★ avg
                        </div>
                      </div>
                      <span className="text-xs font-mono-tabular font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                        +{item.delta.toFixed(2)}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)] italic font-serif-editorial">
                  No major positive outliers recorded this year.
                </p>
              )}
            </div>

            {/* Sacred Cows Slain (Negative Delta) */}
            <div className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] space-y-3">
              <div className="flex items-center gap-1.5 text-[10px] font-mono-tabular uppercase tracking-wider text-[var(--accent-primary)] font-bold">
                <TrendingDown className="w-3.5 h-3.5" />
                <span>Sacred Cows Slain (You &lt; Crowd)</span>
              </div>
              {almanac.contrarianPans.length > 0 ? (
                <div className="space-y-2">
                  {almanac.contrarianPans.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectBookById(item.id, item.title)}
                      className="w-full text-left p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-ledger)] hover:border-[var(--accent-primary)]/50 transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-serif-editorial font-bold text-xs text-[var(--text-ink)] truncate">
                          {item.title}
                        </div>
                        <div className="text-[10px] font-mono-tabular text-[var(--text-muted)]">
                          You {item.myRating}★ vs {item.communityRating}★ avg
                        </div>
                      </div>
                      <span className="text-xs font-mono-tabular font-bold text-[var(--accent-primary)] shrink-0">
                        {item.delta.toFixed(2)}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)] italic font-serif-editorial">
                  No major negative outliers recorded this year.
                </p>
              )}
            </div>
          </div>

          {/* Full 5-Star Canon */}
          {almanac.canon5StarBooks.length > 0 && (
            <div className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono-tabular uppercase tracking-wider text-[var(--accent-gold)] font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Complete 5★ Canon of {almanac.year}</span>
                </span>
                <span className="text-xs font-mono-tabular text-[var(--text-muted)]">
                  {almanac.canon5StarBooks.length} work{almanac.canon5StarBooks.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {almanac.canon5StarBooks.map((book) => (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => onSelectBookById(book.id, book.title)}
                    className="text-left p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-ledger)] hover:border-[var(--accent-gold)] transition-all cursor-pointer flex items-center justify-between gap-2 group"
                  >
                    <div className="min-w-0">
                      <div className="font-serif-editorial font-bold text-sm text-[var(--text-ink)] group-hover:text-[var(--accent-gold)] truncate">
                        {book.title}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] font-serif-editorial truncate">
                        {book.author}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono-tabular text-[var(--text-muted)] shrink-0">
                      {book.pageCount > 0 ? `${book.pageCount}p` : '★'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 8. Language Passport, Formats & Top Authors */}
      {almanac.volumesRead > 0 && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Language & Translation Passport */}
          <div className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-[var(--border-ledger)]">
              <Globe className="w-4 h-4 text-[var(--accent-secondary)]" />
              <h3 className="font-serif-editorial text-lg font-bold text-[var(--text-ink)]">
                Language Passport
              </h3>
            </div>
            <div className="flex items-center justify-between text-xs font-mono-tabular">
              <span className="text-[var(--text-muted)]">Translated</span>
              <span className="font-bold text-[var(--text-ink)]">
                {almanac.translatedCount} ({translatedPct}%)
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[var(--bg-surface)] overflow-hidden flex">
              <div
                className="h-full bg-[var(--accent-secondary)]"
                style={{ width: `${translatedPct}%` }}
              />
              <div
                className="h-full bg-[var(--accent-primary)]/70"
                style={{ width: `${100 - translatedPct}%` }}
              />
            </div>

            <div className="space-y-1.5 text-xs font-mono-tabular">
              <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-bold">
                Original Languages
              </div>
              {almanac.originalLanguages.slice(0, 6).map((lang) => (
                <div key={lang.code} className="flex items-center justify-between">
                  <span className="text-[var(--text-ink)]">{lang.label}</span>
                  <span className="text-[var(--text-muted)]">
                    {lang.count} · {lang.pages.toLocaleString()} pp
                  </span>
                </div>
              ))}
            </div>

            {almanac.translationFlows.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--border-ledger)]">
                {almanac.translationFlows.map((f) => (
                  <span
                    key={f.flow}
                    className="px-2 py-0.5 rounded text-[10px] font-mono-tabular bg-[var(--bg-surface)] border border-[var(--border-ledger)] text-[var(--text-muted)]"
                  >
                    {f.flow} ×{f.count}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Format & Era Mix */}
          <div className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-[var(--border-ledger)]">
              <Compass className="w-4 h-4 text-[var(--accent-primary)]" />
              <h3 className="font-serif-editorial text-lg font-bold text-[var(--text-ink)]">
                Formats &amp; Eras
              </h3>
            </div>

            <div className="space-y-2 text-xs font-mono-tabular">
              <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-bold">
                By Format
              </div>
              {almanac.formats.map((f) => (
                <div key={f.format} className="flex items-center justify-between">
                  <span className="text-[var(--text-ink)]">{f.label}</span>
                  <span className="text-[var(--text-muted)]">
                    {f.count} ({f.pages.toLocaleString()} pp)
                  </span>
                </div>
              ))}
            </div>

            {almanac.eras.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[var(--border-ledger)] text-xs font-mono-tabular">
                <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-bold">
                  By Publication Era
                </div>
                {almanac.eras.map((era) => (
                  <div key={era.id} className="flex items-center justify-between gap-2">
                    <span className="text-[var(--text-ink)] truncate">{era.label}</span>
                    <span className="text-[var(--text-muted)] shrink-0">{era.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top Authors & Publishers */}
          <div className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-[var(--border-ledger)]">
              <BookOpen className="w-4 h-4 text-[var(--accent-gold)]" />
              <h3 className="font-serif-editorial text-lg font-bold text-[var(--text-ink)]">
                Top Authors
              </h3>
            </div>

            <div className="space-y-2 text-xs font-mono-tabular">
              {almanac.topAuthors.slice(0, 6).map((a) => (
                <div key={a.author} className="flex items-center justify-between gap-2">
                  <span className="font-serif-editorial text-[13px] font-semibold text-[var(--text-ink)] truncate">
                    {a.author}
                  </span>
                  <span className="text-[var(--text-muted)] shrink-0">
                    {a.booksRead}v · {a.pagesRead.toLocaleString()}p
                  </span>
                </div>
              ))}
            </div>

            {almanac.topPublishers.length > 0 && (
              <div className="pt-2 border-t border-[var(--border-ledger)] space-y-1.5">
                <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[var(--text-muted)] font-bold">
                  Imprints &amp; Publishers
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {almanac.topPublishers.map((p) => (
                    <span
                      key={p.name}
                      className="px-2 py-0.5 rounded text-[10px] font-mono-tabular bg-[var(--bg-surface)] border border-[var(--border-ledger)] text-[var(--text-muted)]"
                    >
                      {p.name} ({p.count})
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 9. Cinema Sidecar (Letterboxd) */}
      {almanac.cinema.hasData && almanac.cinema.topRatedFilms.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--border-ledger)]">
            <div className="flex items-center gap-2">
              <Film className="w-5 h-5 text-[var(--accent-secondary)]" />
              <h2 className="font-serif-editorial text-xl sm:text-2xl font-bold text-[var(--text-ink)]">
                Cinema Highlights · {almanac.year}
              </h2>
            </div>
            <span className="text-xs font-mono-tabular text-[var(--text-muted)]">
              {almanac.cinema.filmsWatched} watched · {almanac.cinema.rewatchesCount} rewatches
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {almanac.cinema.topRatedFilms.map((film) => (
              <div
                key={film.id}
                className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-serif-editorial font-bold text-sm text-[var(--text-ink)] truncate">
                    {film.name}
                  </div>
                  <div className="text-[11px] font-mono-tabular text-[var(--text-muted)]">
                    {film.year} · Watched {film.date}
                    {film.rewatch ? ' · Rewatch' : ''}
                  </div>
                </div>
                <span className="text-xs font-mono-tabular font-bold text-[var(--accent-gold)] shrink-0">
                  {film.rating ? `${film.rating}★` : '—'}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 10. Selected Marginalia (Kindle Highlights & Reviews) */}
      {(almanac.selectedHighlights.length > 0 || almanac.reviewExcerpts.length > 0) && (
        <section className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--border-ledger)]">
            <div className="flex items-center gap-2">
              <Quote className="w-5 h-5 text-[var(--accent-primary)]" />
              <h2 className="font-serif-editorial text-xl sm:text-2xl font-bold text-[var(--text-ink)]">
                Marginalia &amp; Notes
              </h2>
            </div>
            {almanac.highlightsCount > 0 && (
              <span className="text-xs font-mono-tabular text-[var(--text-muted)]">
                {almanac.highlightsCount} Kindle highlights captured in {almanac.year}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {almanac.selectedHighlights.map((clip) => (
              <blockquote
                key={clip.id}
                onClick={() => clip.bookId && onSelectBookById(clip.bookId, clip.bookTitle)}
                className={`p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] space-y-2.5 ${
                  clip.bookId ? 'cursor-pointer hover:border-[var(--accent-primary)]/50 transition-colors' : ''
                }`}
              >
                <p className="font-serif-editorial text-sm leading-relaxed text-[var(--text-ink)] italic">
                  “{clip.content}”
                </p>
                <footer className="text-[11px] font-mono-tabular text-[var(--text-muted)] flex items-center justify-between gap-2">
                  <span className="truncate">
                    {clip.bookTitle}
                    {clip.author ? ` — ${clip.author}` : ''}
                  </span>
                  <span className="shrink-0">{clip.addedAt}</span>
                </footer>
              </blockquote>
            ))}

            {almanac.selectedHighlights.length === 0 &&
              almanac.reviewExcerpts.map((rev) => (
                <div
                  key={rev.bookId}
                  onClick={() => onSelectBookById(rev.bookId, rev.title)}
                  className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] space-y-2.5 cursor-pointer hover:border-[var(--accent-primary)]/50 transition-colors"
                >
                  <p className="font-serif-editorial text-sm leading-relaxed text-[var(--text-ink)]">
                    “{rev.excerpt}”
                  </p>
                  <div className="text-[11px] font-mono-tabular text-[var(--text-muted)] flex items-center justify-between gap-2">
                    <span className="truncate">
                      {rev.title} — {rev.author}
                    </span>
                    {rev.myRating && (
                      <span className="text-[var(--accent-gold)] font-bold shrink-0">
                        {rev.myRating}★
                      </span>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}
    </div>
  );
};

interface KpiCardProps {
  label: string;
  value: string;
  sub: string;
  delta: { text: string; positive: boolean; neutral: boolean } | null;
  prevYear?: number;
  icon: React.ReactNode;
  className?: string;
}

const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  sub,
  delta,
  prevYear,
  icon,
  className = '',
}) => (
  <div
    className={`p-4 sm:p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] shadow-2xs flex flex-col justify-between gap-2 ${className}`}
  >
    <div className="flex items-center justify-between">
      <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[var(--text-muted)] font-semibold">
        {label}
      </span>
      {icon}
    </div>
    <div className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[var(--text-ink)] leading-tight">
      {value}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono-tabular text-[var(--text-muted)]">
      <span className="truncate">{sub}</span>
      {delta && prevYear && (
        <span
          className={`px-1.5 py-0.5 rounded font-semibold shrink-0 ${
            delta.neutral
              ? 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
              : delta.positive
              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              : 'bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]'
          }`}
          title={`Change vs ${prevYear}`}
        >
          {delta.text} vs ’{String(prevYear).slice(-2)}
        </span>
      )}
    </div>
  </div>
);

const MiniStat: React.FC<{ label: string; value: string; icon?: React.ReactNode }> = ({
  label,
  value,
  icon,
}) => (
  <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-ledger)] space-y-1">
    <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1">
      {icon}
      <span>{label}</span>
    </div>
    <div className="font-serif-editorial text-lg font-bold text-[var(--text-ink)]">{value}</div>
  </div>
);

interface ExtremeCardProps {
  tag: string;
  accent: string;
  bookId?: string;
  title?: string;
  author?: string;
  meta?: string;
  emptyText: string;
  onSelect: (bookId: string | null, fallbackTitle?: string) => void;
}

const ExtremeCard: React.FC<ExtremeCardProps> = ({
  tag,
  accent,
  bookId,
  title,
  author,
  meta,
  emptyText,
  onSelect,
}) => (
  <div
    onClick={() => bookId && onSelect(bookId, title)}
    className={`p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-ledger)] space-y-1.5 ${
      bookId ? 'cursor-pointer hover:border-[var(--accent-primary)]/60 transition-colors' : ''
    }`}
  >
    <div className={`text-[10px] font-mono-tabular uppercase tracking-wider font-bold ${accent}`}>
      {tag}
    </div>
    {title ? (
      <>
        <div className="font-serif-editorial text-sm font-bold text-[var(--text-ink)] truncate">
          {title}
        </div>
        <div className="text-[11px] font-serif-editorial text-[var(--text-muted)] truncate">
          {author}
        </div>
        {meta && (
          <div className="text-[11px] font-mono-tabular text-[var(--text-muted)] pt-1">{meta}</div>
        )}
      </>
    ) : (
      <div className="text-xs font-serif-editorial italic text-[var(--text-muted)] pt-1">
        {emptyText}
      </div>
    )}
  </div>
);

export default AlmanacView;
