import type {
  Book,
  BookFormat,
  EnrichmentCacheMap,
  LanguageCode,
  LibraryBundle,
  LetterboxdFilmWatch,
  UserLocalState,
} from '../../types/library';
import {
  classifyBookLanguageAndFormat,
  FORMAT_LABELS,
  LANGUAGE_LABELS,
} from '../classifiers/languageAndFormat';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface AlmanacMonthBucket {
  month: number; // 1..12
  label: string;
  booksFinished: number;
  pagesRead: number;
  wordsWritten: number;
  filmsWatched: number;
  highlightsCount: number;
}

export interface AlmanacSpineBook {
  id: string;
  title: string;
  author: string;
  pageCount: number;
  myRating: number | null;
  dateRead: string | null;
  month: number | null;
  isReread: boolean;
  editionLanguage: LanguageCode;
  originalLanguage: LanguageCode;
  isTranslation: boolean;
  format: BookFormat;
  publicationYear: number | null;
  coverUrl: string | null;
}

export interface AlmanacPaceRecord {
  id: string;
  title: string;
  author: string;
  pageCount: number;
  durationDays: number;
  pagesPerDay: number;
  source: 'session' | 'added-to-read';
}

export interface AlmanacContrarianItem {
  id: string;
  title: string;
  author: string;
  myRating: number;
  communityRating: number;
  delta: number; // myRating - communityRating
  coverUrl: string | null;
}

export interface AlmanacLanguageStat {
  code: LanguageCode;
  label: string;
  count: number;
  pages: number;
}

export interface AlmanacFlowStat {
  flow: string;
  count: number;
}

export interface AlmanacFormatStat {
  format: BookFormat;
  label: string;
  count: number;
  pages: number;
}

export interface AlmanacAuthorStat {
  author: string;
  booksRead: number;
  pagesRead: number;
  avgRating: number | null;
}

export interface AlmanacEraStat {
  id: string;
  label: string;
  count: number;
}

export interface AlmanacHighlightItem {
  id: string;
  bookId: string | null;
  bookTitle: string;
  author: string | null;
  content: string;
  addedAt: string | null;
  page: number | null;
}

export interface AlmanacReviewExcerpt {
  bookId: string;
  title: string;
  author: string;
  myRating: number | null;
  excerpt: string;
}

export interface AlmanacWritingFolderStat {
  folder: string;
  words: number;
  filesCount: number;
  sharePct: number;
}

export interface AlmanacWritingSummary {
  hasData: boolean;
  totalWords: number;
  activeDays: number;
  goalDaysHit: number;
  dailyGoal: number;
  avgWordsPerActiveDay: number;
  longestStreak: number;
  bestDay: {
    date: string;
    words: number;
    files: Array<{ fileName: string; folder: string; words: number }>;
  } | null;
  topFolders: AlmanacWritingFolderStat[];
  peakMonth: AlmanacMonthBucket | null;
}

export interface AlmanacCinemaSummary {
  hasData: boolean;
  filmsWatched: number;
  rewatchesCount: number;
  averageRating: number | null;
  topRatedFilms: LetterboxdFilmWatch[];
  peakMonth: AlmanacMonthBucket | null;
}

export interface AlmanacYearDelta {
  previousYear: number;
  volumesDelta: number;
  pagesDelta: number;
  wordsDelta: number | null;
  filmsDelta: number | null;
  avgRatingDelta: number | null;
  avgPagesDelta: number | null;
}

export interface AnnualAlmanacData {
  year: number;
  volumesRead: number;
  pagesRead: number;
  avgPagesPerBook: number;
  averageRating: number | null;
  ratedCount: number;
  reReadsCount: number;
  dnfCount: number;
  ratingDistribution: Record<number, number>;

  // Pacing & Extremes
  medianDaysToFinish: number | null;
  trackedSessionsCount: number;
  fastestSprint: AlmanacPaceRecord | null;
  deepestSavor: AlmanacPaceRecord | null;
  shortestBook: AlmanacSpineBook | null;
  longestBook: AlmanacSpineBook | null;
  oldestWork: AlmanacSpineBook | null;
  newestWork: AlmanacSpineBook | null;

  // Monthly Ledger
  monthly: AlmanacMonthBucket[];
  peakReadingMonth: AlmanacMonthBucket | null;
  quietestActiveMonth: AlmanacMonthBucket | null;

  // Shelves & Lists
  booksRead: AlmanacSpineBook[];
  canon5StarBooks: AlmanacSpineBook[];
  contrarianLoves: AlmanacContrarianItem[];
  contrarianPans: AlmanacContrarianItem[];

  // Taxonomy
  originalLanguages: AlmanacLanguageStat[];
  editionLanguages: AlmanacLanguageStat[];
  translatedCount: number;
  originalCount: number;
  translationFlows: AlmanacFlowStat[];
  topTranslators: Array<{ name: string; count: number }>;
  formats: AlmanacFormatStat[];
  eras: AlmanacEraStat[];
  topAuthors: AlmanacAuthorStat[];
  topPublishers: Array<{ name: string; count: number }>;

  // Cross-Media
  writing: AlmanacWritingSummary;
  cinema: AlmanacCinemaSummary;
  highlightsCount: number;
  selectedHighlights: AlmanacHighlightItem[];
  reviewExcerpts: AlmanacReviewExcerpt[];

  // Year-over-Year comparison
  deltaVsPrevious: AlmanacYearDelta | null;
}

function parseDateParts(raw: string | null | undefined): { year: number; month: number; day: number; isoDate: string } | null {
  if (!raw) return null;
  const m = String(raw).trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { year, month, day, isoDate };
}

function getBookReadDateParts(book: Book): { year: number; month: number; day: number; isoDate: string } | null {
  const fromDateRead = parseDateParts(book.dateRead);
  if (fromDateRead) return fromDateRead;
  const completedSession = book.readingSessions?.find((s) => s.state === 'COMPLETED' && s.endedAt);
  if (completedSession) return parseDateParts(completedSession.endedAt);
  return null;
}

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function computeLongestStreak(sortedIsoDates: string[]): number {
  if (sortedIsoDates.length === 0) return 0;
  let longest = 1;
  let current = 1;
  for (let i = 1; i < sortedIsoDates.length; i++) {
    const prev = new Date(`${sortedIsoDates[i - 1]}T00:00:00Z`).getTime();
    const curr = new Date(`${sortedIsoDates[i]}T00:00:00Z`).getTime();
    const diffDays = Math.round((curr - prev) / 86_400_000);
    if (diffDays === 1) {
      current++;
      if (current > longest) longest = current;
    } else if (diffDays > 1) {
      current = 1;
    }
  }
  return longest;
}

function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 10) / 10;
  }
  return Math.round(sorted[mid] * 10) / 10;
}

export function getAvailableAlmanacYears(
  bundle?: LibraryBundle | null,
  userState?: UserLocalState | null
): number[] {
  const yearSet = new Set<number>();

  for (const book of bundle?.books || []) {
    if (book.exclusiveShelf === 'read' || book.exclusiveShelf === 'did-not-finish') {
      const parts = getBookReadDateParts(book);
      if (parts) yearSet.add(parts.year);
    }
  }

  for (const watch of userState?.letterboxdData?.watches || []) {
    const parts = parseDateParts(watch.date);
    if (parts) yearSet.add(parts.year);
  }

  for (const dateKey of Object.keys(userState?.writingTelemetry?.dailyTotals || {})) {
    const parts = parseDateParts(dateKey);
    if (parts && (userState?.writingTelemetry?.dailyTotals?.[dateKey] || 0) > 0) {
      yearSet.add(parts.year);
    }
  }

  for (const clip of userState?.kindleClippings || []) {
    const parts = parseDateParts(clip.addedAt);
    if (parts) yearSet.add(parts.year);
  }

  return Array.from(yearSet).sort((a, b) => b - a);
}

function computeSingleYearCore(
  year: number,
  bundle?: LibraryBundle | null,
  userState?: UserLocalState | null,
  enrichmentCache?: EnrichmentCacheMap | null
): Omit<AnnualAlmanacData, 'deltaVsPrevious'> {
  const books = bundle?.books || [];
  const watches = userState?.letterboxdData?.watches || [];
  const writingData = userState?.writingTelemetry;
  const clippings = userState?.kindleClippings || [];

  const monthly: AlmanacMonthBucket[] = MONTH_LABELS.map((label, idx) => ({
    month: idx + 1,
    label,
    booksFinished: 0,
    pagesRead: 0,
    wordsWritten: 0,
    filmsWatched: 0,
    highlightsCount: 0,
  }));

  // 1. Filter read & DNF books for this year
  const readEntries: Array<{ book: Book; dateParts: ReturnType<typeof getBookReadDateParts> }> = [];
  let dnfCount = 0;

  for (const b of books) {
    const parts = getBookReadDateParts(b);
    if (!parts || parts.year !== year) continue;
    if (b.exclusiveShelf === 'read') {
      readEntries.push({ book: b, dateParts: parts });
    } else if (b.exclusiveShelf === 'did-not-finish') {
      dnfCount++;
    }
  }

  // Sort chronologically ascending (Jan -> Dec)
  readEntries.sort((a, b) => {
    const da = a.dateParts?.isoDate || '9999-99-99';
    const db = b.dateParts?.isoDate || '9999-99-99';
    return da.localeCompare(db);
  });

  // 2. Build Spine items, taxonomy, rating spectrum, pacing, contrarian list
  const ratingDistribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let pagesRead = 0;
  let ratingSum = 0;
  let ratedCount = 0;
  let reReadsCount = 0;
  let translatedCount = 0;
  let originalCount = 0;

  const origLangMap = new Map<LanguageCode, { count: number; pages: number }>();
  const editLangMap = new Map<LanguageCode, { count: number; pages: number }>();
  const flowMap = new Map<string, number>();
  const translatorMap = new Map<string, number>();
  const formatMap = new Map<BookFormat, { count: number; pages: number }>();
  const authorMap = new Map<string, { booksRead: number; pagesRead: number; ratings: number[] }>();
  const publisherMap = new Map<string, number>();
  const eraDefs = [
    { id: 'classical', label: 'Antiquity (Pre-500)', min: -2000, max: 500 },
    { id: 'medieval', label: 'Medieval & Early Modern (501–1800)', min: 501, max: 1800 },
    { id: '19c', label: '19th Century (1801–1900)', min: 1801, max: 1900 },
    { id: 'modernist', label: 'Modernist (1901–1960)', min: 1901, max: 1960 },
    { id: 'postmodern', label: 'Late 20th C. (1961–2000)', min: 1961, max: 2000 },
    { id: 'contemporary', label: '21st Century (2001+)', min: 2001, max: 2100 },
  ];
  const eraCounts = new Map<string, number>(eraDefs.map((e) => [e.id, 0]));

  const paceRecords: AlmanacPaceRecord[] = [];
  const contrarianCandidates: AlmanacContrarianItem[] = [];
  const reviewExcerpts: AlmanacReviewExcerpt[] = [];
  const booksRead: AlmanacSpineBook[] = [];

  for (const { book, dateParts } of readEntries) {
    const override = userState?.bookOverrides?.[book.id];
    const profile = classifyBookLanguageAndFormat(book, override);
    const pages = book.pageCount && book.pageCount > 0 ? book.pageCount : 0;
    const isReread = (book.readCount || 0) > 1 || (book.readingSessions?.length || 0) > 1;
    const pubYear = book.originalPublicationYear ?? book.yearPublished ?? null;
    const coverUrl = enrichmentCache?.[book.id]?.coverUrl || null;

    if (isReread) reReadsCount++;
    pagesRead += pages;

    if (dateParts) {
      monthly[dateParts.month - 1].booksFinished += 1;
      monthly[dateParts.month - 1].pagesRead += pages;
    }

    if (book.myRating && book.myRating >= 1 && book.myRating <= 5) {
      const r = Math.floor(book.myRating);
      ratingDistribution[r] = (ratingDistribution[r] || 0) + 1;
      ratingSum += book.myRating;
      ratedCount++;
    }

    const spineItem: AlmanacSpineBook = {
      id: book.id,
      title: book.cleanTitle || book.title,
      author: book.author || 'Unknown Author',
      pageCount: pages,
      myRating: book.myRating ?? null,
      dateRead: dateParts?.isoDate || book.dateRead || null,
      month: dateParts?.month ?? null,
      isReread,
      editionLanguage: profile.editionLanguage,
      originalLanguage: profile.originalLanguage,
      isTranslation: profile.isTranslation,
      format: profile.format,
      publicationYear: pubYear,
      coverUrl,
    };
    booksRead.push(spineItem);

    // Languages & translations
    const oStat = origLangMap.get(profile.originalLanguage) || { count: 0, pages: 0 };
    oStat.count++;
    oStat.pages += pages;
    origLangMap.set(profile.originalLanguage, oStat);

    const eStat = editLangMap.get(profile.editionLanguage) || { count: 0, pages: 0 };
    eStat.count++;
    eStat.pages += pages;
    editLangMap.set(profile.editionLanguage, eStat);

    if (profile.isTranslation) {
      translatedCount++;
      if (profile.translationFlow) {
        flowMap.set(profile.translationFlow, (flowMap.get(profile.translationFlow) || 0) + 1);
      }
      for (const tr of profile.translators || []) {
        const clean = tr.trim();
        if (clean) translatorMap.set(clean, (translatorMap.get(clean) || 0) + 1);
      }
    } else {
      originalCount++;
    }

    // Format
    const fStat = formatMap.get(profile.format) || { count: 0, pages: 0 };
    fStat.count++;
    fStat.pages += pages;
    formatMap.set(profile.format, fStat);

    // Era
    if (pubYear !== null) {
      for (const def of eraDefs) {
        if (pubYear >= def.min && pubYear <= def.max) {
          eraCounts.set(def.id, (eraCounts.get(def.id) || 0) + 1);
          break;
        }
      }
    }

    // Author
    if (book.author) {
      const aStat = authorMap.get(book.author) || { booksRead: 0, pagesRead: 0, ratings: [] };
      aStat.booksRead++;
      aStat.pagesRead += pages;
      if (book.myRating && book.myRating > 0) aStat.ratings.push(book.myRating);
      authorMap.set(book.author, aStat);
    }

    // Publisher
    if (book.publisher && book.publisher.trim()) {
      const pub = book.publisher.trim();
      publisherMap.set(pub, (publisherMap.get(pub) || 0) + 1);
    }

    // Pacing (prefer real completed reading session duration)
    let matchedSessionDuration: number | null = null;
    for (const s of book.readingSessions || []) {
      const endParts = parseDateParts(s.endedAt);
      if (s.durationDays && s.durationDays > 0 && s.durationDays < 1825 && (!endParts || endParts.year === year)) {
        matchedSessionDuration = s.durationDays;
        break;
      }
    }

    if (matchedSessionDuration !== null) {
      const effPages = pages > 0 ? pages : 300;
      paceRecords.push({
        id: book.id,
        title: book.cleanTitle || book.title,
        author: book.author || 'Unknown Author',
        pageCount: pages,
        durationDays: matchedSessionDuration,
        pagesPerDay: Math.round(effPages / matchedSessionDuration),
        source: 'session',
      });
    }

    // Contrarian Index (myRating vs community/average rating)
    const commRating = enrichmentCache?.[book.id]?.communityRating ?? book.averageRating ?? null;
    if (book.myRating && book.myRating >= 1 && commRating !== null && commRating > 0) {
      const delta = Math.round((book.myRating - commRating) * 100) / 100;
      contrarianCandidates.push({
        id: book.id,
        title: book.cleanTitle || book.title,
        author: book.author || 'Unknown Author',
        myRating: book.myRating,
        communityRating: Math.round(commRating * 100) / 100,
        delta,
        coverUrl,
      });
    }

    // Review excerpts
    if (book.myReview && book.myReview.trim()) {
      const cleanReview = stripHtmlTags(book.myReview);
      if (cleanReview.length >= 25) {
        reviewExcerpts.push({
          bookId: book.id,
          title: book.cleanTitle || book.title,
          author: book.author || 'Unknown Author',
          myRating: book.myRating ?? null,
          excerpt: cleanReview.length > 260 ? `${cleanReview.slice(0, 257).trim()}…` : cleanReview,
        });
      }
    }
  }

  const volumesRead = booksRead.length;
  const averageRating = ratedCount > 0 ? Math.round((ratingSum / ratedCount) * 100) / 100 : null;
  const avgPagesPerBook = volumesRead > 0 ? Math.round(pagesRead / volumesRead) : 0;

  // Pace extremes (real durations)
  const medianDaysToFinish = computeMedian(paceRecords.map((p) => p.durationDays));
  const fastestSprint =
    paceRecords.length > 0
      ? [...paceRecords].sort((a, b) => a.durationDays - b.durationDays || b.pagesPerDay - a.pagesPerDay)[0]
      : null;
  const deepestSavor =
    paceRecords.length > 0
      ? [...paceRecords].sort((a, b) => b.durationDays - a.durationDays || b.pageCount - a.pageCount)[0]
      : null;

  // Length extremes
  const withPages = booksRead.filter((b) => b.pageCount > 0);
  const sortedByPages = [...withPages].sort((a, b) => a.pageCount - b.pageCount);
  const shortestBook = sortedByPages.length > 0 ? sortedByPages[0] : null;
  const longestBook = sortedByPages.length > 0 ? sortedByPages[sortedByPages.length - 1] : null;

  // Era extremes
  const withPubYear = booksRead.filter((b) => b.publicationYear !== null);
  const sortedByPubYear = [...withPubYear].sort((a, b) => (a.publicationYear || 0) - (b.publicationYear || 0));
  const oldestWork = sortedByPubYear.length > 0 ? sortedByPubYear[0] : null;
  const newestWork = sortedByPubYear.length > 0 ? sortedByPubYear[sortedByPubYear.length - 1] : null;

  // 5-star canon
  const canon5StarBooks = booksRead.filter((b) => b.myRating === 5);

  // Contrarian loves & pans
  const contrarianLoves = contrarianCandidates
    .filter((c) => c.delta >= 0.4)
    .sort((a, b) => b.delta - a.delta)
    .slice(0, 4);
  const contrarianPans = contrarianCandidates
    .filter((c) => c.delta <= -0.4)
    .sort((a, b) => a.delta - b.delta)
    .slice(0, 4);

  // 3. Kindle Highlights in this year
  const yearHighlights: AlmanacHighlightItem[] = [];
  for (const clip of clippings) {
    if (clip.type !== 'highlight' || !clip.content?.trim()) continue;
    const parts = parseDateParts(clip.addedAt);
    if (!parts || parts.year !== year) continue;
    monthly[parts.month - 1].highlightsCount += 1;
    yearHighlights.push({
      id: clip.id,
      bookId: clip.matchedBookId,
      bookTitle: clip.cleanTitle || clip.rawTitle,
      author: clip.author,
      content: clip.content.trim(),
      addedAt: parts.isoDate,
      page: clip.page,
    });
  }
  // Prefer substantive, readable highlights (60-320 chars)
  const selectedHighlights = [...yearHighlights]
    .sort((a, b) => {
      const score = (len: number) => (len >= 60 && len <= 320 ? 1000 - Math.abs(len - 180) : len > 320 ? 400 - (len - 320) * 0.1 : len);
      return score(b.content.length) - score(a.content.length);
    })
    .slice(0, 6);

  // 4. Letterboxd Cinema in this year
  const yearWatches = watches.filter((w) => {
    const parts = parseDateParts(w.date);
    return parts && parts.year === year;
  });
  let filmRatingSum = 0;
  let filmRatedCount = 0;
  let rewatchesCount = 0;
  for (const w of yearWatches) {
    const parts = parseDateParts(w.date);
    if (parts) monthly[parts.month - 1].filmsWatched += 1;
    if (w.rewatch) rewatchesCount++;
    if (w.rating !== null && w.rating > 0) {
      filmRatingSum += w.rating;
      filmRatedCount++;
    }
  }
  const topRatedFilms = [...yearWatches]
    .filter((w) => w.rating !== null && w.rating >= 4)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0) || b.date.localeCompare(a.date))
    .slice(0, 6);

  // 5. Scriptor Writing Telemetry in this year
  const dailyTotals = writingData?.dailyTotals || {};
  const dailyGoal = writingData?.dailyGoal || 500;
  const completedGoalSet = new Set(writingData?.completedGoalDates || []);
  const yearPrefix = `${year}-`;

  const activeDates: string[] = [];
  let totalWords = 0;
  let goalDaysHit = 0;
  let bestDayRaw: { date: string; words: number } | null = null;

  for (const [rawDate, rawWords] of Object.entries(dailyTotals)) {
    const words = Number(rawWords) || 0;
    if (words <= 0) continue;
    const parts = parseDateParts(rawDate);
    if (!parts || parts.year !== year) continue;

    totalWords += words;
    monthly[parts.month - 1].wordsWritten += words;
    activeDates.push(parts.isoDate);

    if (completedGoalSet.has(parts.isoDate) || completedGoalSet.has(rawDate) || words >= dailyGoal) {
      goalDaysHit++;
    }

    if (!bestDayRaw || words > bestDayRaw.words) {
      bestDayRaw = { date: parts.isoDate, words };
    }
  }

  activeDates.sort();
  const longestStreak = computeLongestStreak(activeDates);

  // Aggregate folders from dailyFiles for this year
  const folderMap = new Map<string, { words: number; files: Set<string> }>();
  if (writingData?.dailyFiles) {
    for (const [rawDate, files] of Object.entries(writingData.dailyFiles)) {
      if (!rawDate.startsWith(yearPrefix) && parseDateParts(rawDate)?.year !== year) continue;
      for (const f of files || []) {
        const folderName = (f.folder || 'Root').trim() || 'Root';
        const entry = folderMap.get(folderName) || { words: 0, files: new Set<string>() };
        entry.words += f.words || 0;
        entry.files.add(f.filePath || f.fileName);
        folderMap.set(folderName, entry);
      }
    }
  }
  const totalFolderWords = Math.max(
    1,
    Array.from(folderMap.values()).reduce((sum, item) => sum + item.words, 0)
  );
  const topFolders: AlmanacWritingFolderStat[] = Array.from(folderMap.entries())
    .map(([folder, item]) => ({
      folder,
      words: item.words,
      filesCount: item.files.size,
      sharePct: Math.round((item.words / totalFolderWords) * 100),
    }))
    .sort((a, b) => b.words - a.words)
    .slice(0, 6);

  const bestDayFiles = bestDayRaw
    ? (writingData?.dailyFiles?.[bestDayRaw.date] || []).map((f) => ({
        fileName: f.fileName,
        folder: f.folder,
        words: f.words,
      }))
    : [];

  const peakWritingMonth =
    totalWords > 0
      ? [...monthly].sort((a, b) => b.wordsWritten - a.wordsWritten)[0]
      : null;

  const peakReadingMonth =
    volumesRead > 0 || pagesRead > 0
      ? [...monthly].sort((a, b) => b.pagesRead - a.pagesRead || b.booksFinished - a.booksFinished)[0]
      : null;

  const activeReadingMonths = monthly.filter((m) => m.booksFinished > 0 || m.pagesRead > 0);
  const quietestActiveMonth =
    activeReadingMonths.length > 1
      ? [...activeReadingMonths].sort((a, b) => a.pagesRead - b.pagesRead || a.booksFinished - b.booksFinished)[0]
      : null;

  const peakCinemaMonth =
    yearWatches.length > 0
      ? [...monthly].sort((a, b) => b.filmsWatched - a.filmsWatched)[0]
      : null;

  return {
    year,
    volumesRead,
    pagesRead,
    avgPagesPerBook,
    averageRating,
    ratedCount,
    reReadsCount,
    dnfCount,
    ratingDistribution,
    medianDaysToFinish,
    trackedSessionsCount: paceRecords.length,
    fastestSprint,
    deepestSavor,
    shortestBook,
    longestBook,
    oldestWork,
    newestWork,
    monthly,
    peakReadingMonth,
    quietestActiveMonth,
    booksRead,
    canon5StarBooks,
    contrarianLoves,
    contrarianPans,
    originalLanguages: Array.from(origLangMap.entries())
      .map(([code, v]) => ({ code, label: LANGUAGE_LABELS[code] || code, count: v.count, pages: v.pages }))
      .sort((a, b) => b.count - a.count || b.pages - a.pages),
    editionLanguages: Array.from(editLangMap.entries())
      .map(([code, v]) => ({ code, label: LANGUAGE_LABELS[code] || code, count: v.count, pages: v.pages }))
      .sort((a, b) => b.count - a.count || b.pages - a.pages),
    translatedCount,
    originalCount,
    translationFlows: Array.from(flowMap.entries())
      .map(([flow, count]) => ({ flow, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    topTranslators: Array.from(translatorMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    formats: Array.from(formatMap.entries())
      .map(([format, v]) => ({ format, label: FORMAT_LABELS[format] || format, count: v.count, pages: v.pages }))
      .sort((a, b) => b.count - a.count),
    eras: eraDefs
      .map((def) => ({ id: def.id, label: def.label, count: eraCounts.get(def.id) || 0 }))
      .filter((e) => e.count > 0),
    topAuthors: Array.from(authorMap.entries())
      .map(([author, v]) => ({
        author,
        booksRead: v.booksRead,
        pagesRead: v.pagesRead,
        avgRating:
          v.ratings.length > 0
            ? Math.round((v.ratings.reduce((s, r) => s + r, 0) / v.ratings.length) * 100) / 100
            : null,
      }))
      .sort((a, b) => b.pagesRead - a.pagesRead || b.booksRead - a.booksRead)
      .slice(0, 8),
    topPublishers: Array.from(publisherMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    writing: {
      hasData: totalWords > 0,
      totalWords,
      activeDays: activeDates.length,
      goalDaysHit,
      dailyGoal,
      avgWordsPerActiveDay: activeDates.length > 0 ? Math.round(totalWords / activeDates.length) : 0,
      longestStreak,
      bestDay: bestDayRaw
        ? { date: bestDayRaw.date, words: bestDayRaw.words, files: bestDayFiles }
        : null,
      topFolders,
      peakMonth: peakWritingMonth,
    },
    cinema: {
      hasData: yearWatches.length > 0,
      filmsWatched: yearWatches.length,
      rewatchesCount,
      averageRating: filmRatedCount > 0 ? Math.round((filmRatingSum / filmRatedCount) * 100) / 100 : null,
      topRatedFilms,
      peakMonth: peakCinemaMonth,
    },
    highlightsCount: yearHighlights.length,
    selectedHighlights,
    reviewExcerpts: reviewExcerpts.slice(0, 6),
  };
}

export function computeAnnualAlmanac(
  year: number,
  bundle?: LibraryBundle | null,
  userState?: UserLocalState | null,
  enrichmentCache?: EnrichmentCacheMap | null
): AnnualAlmanacData {
  const core = computeSingleYearCore(year, bundle, userState, enrichmentCache);
  const prevYear = year - 1;
  const prev = computeSingleYearCore(prevYear, bundle, userState, enrichmentCache);

  const hasPrevious = prev.volumesRead > 0 || prev.writing.hasData || prev.cinema.hasData;
  const deltaVsPrevious: AlmanacYearDelta | null = hasPrevious
    ? {
        previousYear: prevYear,
        volumesDelta: core.volumesRead - prev.volumesRead,
        pagesDelta: core.pagesRead - prev.pagesRead,
        wordsDelta:
          core.writing.hasData || prev.writing.hasData
            ? core.writing.totalWords - prev.writing.totalWords
            : null,
        filmsDelta:
          core.cinema.hasData || prev.cinema.hasData
            ? core.cinema.filmsWatched - prev.cinema.filmsWatched
            : null,
        avgRatingDelta:
          core.averageRating !== null && prev.averageRating !== null
            ? Math.round((core.averageRating - prev.averageRating) * 100) / 100
            : null,
        avgPagesDelta:
          core.volumesRead > 0 && prev.volumesRead > 0
            ? core.avgPagesPerBook - prev.avgPagesPerBook
            : null,
      }
    : null;

  return {
    ...core,
    deltaVsPrevious,
  };
}
