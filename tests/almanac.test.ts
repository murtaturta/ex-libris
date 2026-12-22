import { describe, it, expect } from 'vitest';
import { computeAnnualAlmanac, getAvailableAlmanacYears } from '../src/lib/analytics/almanac';
import type { Book, LibraryBundle, UserLocalState } from '../src/types/library';

describe('Annual Almanac Analytics', () => {
  const sampleBundle = {
    books: [
      {
        id: 'b1',
        title: 'Dune',
        cleanTitle: 'Dune',
        author: 'Frank Herbert',
        pageCount: 600,
        myRating: 5,
        averageRating: 4.2,
        exclusiveShelf: 'read',
        dateRead: '2026/01/20',
        originalPublicationYear: 1965,
        publisher: 'Chilton',
        readCount: 1,
        readingSessions: [{ startedAt: '2026-01-01', endedAt: '2026-01-20', state: 'COMPLETED', durationDays: 19 }],
      },
      {
        id: 'b2',
        title: 'Short Classic',
        cleanTitle: 'Short Classic',
        author: 'Albert Camus',
        pageCount: 120,
        myRating: 5,
        averageRating: 4.0,
        exclusiveShelf: 'read',
        dateRead: '2026/03/05',
        originalPublicationYear: 1942,
        publisher: 'Gallimard',
        readCount: 2,
        readingSessions: [{ startedAt: '2026-03-03', endedAt: '2026-03-05', state: 'COMPLETED', durationDays: 2 }],
      },
      {
        id: 'b3',
        title: 'Overhyped Book',
        cleanTitle: 'Overhyped Book',
        author: 'Famous Author',
        pageCount: 300,
        myRating: 2,
        averageRating: 4.3,
        exclusiveShelf: 'read',
        dateRead: '2026/03/28',
        originalPublicationYear: 2022,
        publisher: 'Big House',
        readCount: 1,
        readingSessions: [{ startedAt: '2026-03-20', endedAt: '2026-03-28', state: 'COMPLETED', durationDays: 8 }],
      },
      {
        id: 'b4',
        title: 'Prev Year Novel',
        cleanTitle: 'Prev Year Novel',
        author: 'Frank Herbert',
        pageCount: 400,
        myRating: 4,
        averageRating: 4.0,
        exclusiveShelf: 'read',
        dateRead: '2025/06/10',
        originalPublicationYear: 1969,
        publisher: 'Chilton',
        readCount: 1,
        readingSessions: [],
      },
      {
        id: 'dnf1',
        title: 'Abandoned Book',
        cleanTitle: 'Abandoned Book',
        author: 'Nobody',
        pageCount: 500,
        myRating: null,
        averageRating: 3.5,
        exclusiveShelf: 'did-not-finish',
        dateRead: '2026/05/01',
        readCount: 0,
        readingSessions: [],
      },
    ] as unknown as Book[],
  } as LibraryBundle;

  const sampleUserState: UserLocalState = {
    version: '0.2.0',
    updatedAt: '2026-12-21T00:00:00Z',
    showCovers: false,
    bookOverrides: {},
    kindleClippings: [
      {
        id: 'c1',
        rawTitle: 'Dune',
        cleanTitle: 'Dune',
        author: 'Frank Herbert',
        matchedBookId: 'b1',
        type: 'highlight',
        page: 12,
        locationStart: 100,
        locationEnd: 120,
        addedAt: '2026-01-05',
        content: 'I must not fear. Fear is the mind-killer. Fear is the little-death that brings total obliteration.',
      },
    ],
    writingTelemetry: {
      version: '1',
      updatedAt: '2026-12-21T00:00:00Z',
      source: 'scriptor',
      totalWords: 4000,
      totalChars: 20000,
      dailyGoal: 500,
      completedGoalDaysCount: 3,
      completedGoalDates: ['2026-02-01', '2026-02-02', '2026-02-03'],
      activeDaysCount: 4,
      dailyTotals: {
        '2026-02-01': 600,
        '2026-02-02': 900,
        '2026-02-03': 700,
        '2026-02-10': 300,
        '2025-11-15': 1500,
      },
      hourlyTotals: [],
      projects: [],
      matchedReviews: {},
      dailyFiles: {
        '2026-02-02': [
          { filePath: 'Fiction/ch1.md', fileName: 'ch1.md', folder: 'Fiction', words: 900 },
        ],
        '2026-02-01': [
          { filePath: 'Essays/notes.md', fileName: 'notes.md', folder: 'Essays', words: 600 },
        ],
      },
    },
    letterboxdData: {
      version: '1',
      updatedAt: '2026-12-21T00:00:00Z',
      totalWatchedCount: 2,
      totalDiaryCount: 2,
      totalReviewsCount: 0,
      totalWatchlistCount: 0,
      ratingsMap: {},
      reviewsMap: {},
      watchlist: [],
      watches: [
        { id: 'f1', name: 'Arrival', year: 2016, uri: 'https://boxd.it/1', rating: 5, rewatch: true, date: '2026-03-14', source: 'diary' },
        { id: 'f2', name: 'Stalker', year: 1979, uri: 'https://boxd.it/2', rating: 4.5, rewatch: false, date: '2026-08-20', source: 'diary' },
      ],
    },
  };

  it('discovers available years dynamically in descending order', () => {
    const years = getAvailableAlmanacYears(sampleBundle, sampleUserState);
    expect(years).toEqual([2026, 2025]);
  });

  it('computes real reading pacing, extremes, and contrarian deltas', () => {
    const almanac = computeAnnualAlmanac(2026, sampleBundle, sampleUserState, {});

    expect(almanac.volumesRead).toBe(3);
    expect(almanac.pagesRead).toBe(1020);
    expect(almanac.reReadsCount).toBe(1);
    expect(almanac.dnfCount).toBe(1);
    expect(almanac.averageRating).toBe(4);
    expect(almanac.canon5StarBooks).toHaveLength(2);

    // Durations: [2, 8, 19] -> true median is 8
    expect(almanac.medianDaysToFinish).toBe(8);
    expect(almanac.fastestSprint?.id).toBe('b2');
    expect(almanac.deepestSavor?.id).toBe('b1');
    expect(almanac.oldestWork?.id).toBe('b2');
    expect(almanac.newestWork?.id).toBe('b3');

    // Contrarian picks
    expect(almanac.contrarianLoves[0]?.id).toBe('b2'); // +1.0
    expect(almanac.contrarianPans[0]?.id).toBe('b3'); // -2.3
  });

  it('aggregates Scriptor writing telemetry, streak, best day, and folders for the year', () => {
    const almanac = computeAnnualAlmanac(2026, sampleBundle, sampleUserState, {});

    expect(almanac.writing.hasData).toBe(true);
    expect(almanac.writing.totalWords).toBe(2500);
    expect(almanac.writing.activeDays).toBe(4);
    expect(almanac.writing.goalDaysHit).toBe(3);
    expect(almanac.writing.longestStreak).toBe(3);
    expect(almanac.writing.bestDay?.date).toBe('2026-02-02');
    expect(almanac.writing.bestDay?.words).toBe(900);
    expect(almanac.writing.bestDay?.files[0]?.fileName).toBe('ch1.md');
    expect(almanac.writing.topFolders[0]?.folder).toBe('Fiction');
    expect(almanac.monthly[1].wordsWritten).toBe(2500); // Feb
  });

  it('aggregates Letterboxd cinema, Kindle highlights, and YoY deltas', () => {
    const almanac = computeAnnualAlmanac(2026, sampleBundle, sampleUserState, {});

    expect(almanac.cinema.hasData).toBe(true);
    expect(almanac.cinema.filmsWatched).toBe(2);
    expect(almanac.cinema.rewatchesCount).toBe(1);
    expect(almanac.highlightsCount).toBe(1);
    expect(almanac.deltaVsPrevious?.previousYear).toBe(2025);
    expect(almanac.deltaVsPrevious?.volumesDelta).toBe(2);
    expect(almanac.deltaVsPrevious?.pagesDelta).toBe(620);
    expect(almanac.deltaVsPrevious?.wordsDelta).toBe(1000);
  });
});
