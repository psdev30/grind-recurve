import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  calculateNextReview,
  isReviewDue,
  getReviewStatus,
  getDaysUntilReview,
  getRetentionEstimate,
  getSkipNextReview,
  formatTime,
  DEFAULT_EASE,
} from './spacedRepetition';
import type { ReviewData, NoteEntry } from './spacedRepetition';

// ─── calculateNextReview ────────────────────────────────────────────────────

describe('calculateNextReview', () => {
  describe('failure (score < 3)', () => {
    it('resets to 14 days on score 1', () => {
      const { newInterval, newSuccessCount } = calculateNextReview(1, 3, 2, 45, 2.5);
      expect(newInterval).toBe(14);
      expect(newSuccessCount).toBe(0);
    });

    it('resets to 14 days on score 2', () => {
      const { newInterval, newSuccessCount } = calculateNextReview(2, 1, 0, 0, 2.5);
      expect(newInterval).toBe(14);
      expect(newSuccessCount).toBe(0);
    });

    it('resets successCount to 0 regardless of history', () => {
      const { newSuccessCount } = calculateNextReview(1, 10, 8, 200, 3.0);
      expect(newSuccessCount).toBe(0);
    });
  });

  describe('first successful review (successCount === 0)', () => {
    it('score 3 → 21 days', () => {
      const { newInterval } = calculateNextReview(3, 1, 0, 0, DEFAULT_EASE);
      expect(newInterval).toBe(21);
    });

    it('score 4 → 45 days', () => {
      const { newInterval } = calculateNextReview(4, 1, 0, 0, DEFAULT_EASE);
      expect(newInterval).toBe(45);
    });

    it('score 5 → 90 days', () => {
      const { newInterval } = calculateNextReview(5, 1, 0, 0, DEFAULT_EASE);
      expect(newInterval).toBe(90);
    });

    it('increments successCount to 1', () => {
      const { newSuccessCount } = calculateNextReview(5, 1, 0, 0, DEFAULT_EASE);
      expect(newSuccessCount).toBe(1);
    });
  });

  describe('second successful review (successCount === 1)', () => {
    it('score 3 → 45 days', () => {
      const { newInterval } = calculateNextReview(3, 2, 1, 21, DEFAULT_EASE);
      expect(newInterval).toBe(45);
    });

    it('score 4 → 120 days', () => {
      const { newInterval } = calculateNextReview(4, 2, 1, 45, DEFAULT_EASE);
      expect(newInterval).toBe(120);
    });

    it('score 5 → 240 days', () => {
      const { newInterval } = calculateNextReview(5, 2, 1, 90, DEFAULT_EASE);
      expect(newInterval).toBe(240);
    });

    it('increments successCount to 2', () => {
      const { newSuccessCount } = calculateNextReview(5, 2, 1, 90, DEFAULT_EASE);
      expect(newSuccessCount).toBe(2);
    });
  });

  describe('subsequent reviews (successCount >= 2)', () => {
    it('grows interval by EF with score boost for score 5', () => {
      const { newInterval, newEaseFactor } = calculateNextReview(5, 3, 2, 240, DEFAULT_EASE);
      // EF is updated before interval is calculated, so use newEaseFactor
      const expected = Math.round(240 * newEaseFactor * 1.3);
      expect(newInterval).toBe(Math.max(90, expected));
    });

    it('grows interval by EF for score 4', () => {
      const { newInterval } = calculateNextReview(4, 3, 2, 120, DEFAULT_EASE);
      const expected = Math.round(120 * DEFAULT_EASE * 1.0);
      expect(newInterval).toBe(Math.max(45, expected));
    });

    it('enforces minimum interval of 90 for score 5', () => {
      const { newInterval } = calculateNextReview(5, 3, 2, 10, 1.3);
      expect(newInterval).toBeGreaterThanOrEqual(90);
    });

    it('enforces minimum interval of 45 for score 4', () => {
      const { newInterval } = calculateNextReview(4, 3, 2, 10, 1.3);
      expect(newInterval).toBeGreaterThanOrEqual(45);
    });

    it('enforces minimum interval of 30 for score 3', () => {
      const { newInterval } = calculateNextReview(3, 3, 2, 10, 1.3);
      expect(newInterval).toBeGreaterThanOrEqual(30);
    });
  });

  describe('ease factor updates', () => {
    it('increases EF on score 5', () => {
      const { newEaseFactor } = calculateNextReview(5, 1, 0, 0, 2.5);
      expect(newEaseFactor).toBeGreaterThan(2.5);
    });

    it('decreases EF on score 3', () => {
      const { newEaseFactor } = calculateNextReview(3, 1, 0, 0, 2.5);
      expect(newEaseFactor).toBeLessThan(2.5);
    });

    it('never drops EF below 1.3', () => {
      const { newEaseFactor } = calculateNextReview(1, 5, 0, 0, 1.3);
      expect(newEaseFactor).toBeGreaterThanOrEqual(1.3);
    });

    it('next review date is in the future', () => {
      const { nextDate } = calculateNextReview(5, 1, 0, 0, DEFAULT_EASE);
      expect(nextDate.getTime()).toBeGreaterThan(Date.now());
    });
  });
});

// ─── isReviewDue ────────────────────────────────────────────────────────────

describe('isReviewDue', () => {
  it('returns true for past dates', () => {
    expect(isReviewDue('2020-01-01')).toBe(true);
  });

  it('returns true for today', () => {
    const today = new Date().toISOString();
    expect(isReviewDue(today)).toBe(true);
  });

  it('returns false for future dates', () => {
    const future = new Date();
    future.setDate(future.getDate() + 5);
    expect(isReviewDue(future.toISOString())).toBe(false);
  });
});

// ─── getReviewStatus ────────────────────────────────────────────────────────

describe('getReviewStatus', () => {
  it('returns "new" for undefined reviewData', () => {
    expect(getReviewStatus(undefined)).toBe('new');
  });

  it('returns "retired" for retired problems', () => {
    const data = makeReviewData({ retired: true, nextReview: futureDate(10) });
    expect(getReviewStatus(data)).toBe('retired');
  });

  it('returns "due" when nextReview is in the past', () => {
    const data = makeReviewData({ nextReview: '2020-01-01T00:00:00Z' });
    expect(getReviewStatus(data)).toBe('due');
  });

  it('returns "mastered" for well-reviewed problems with long interval', () => {
    const data = makeReviewData({
      successCount: 4,
      score: 5,
      interval: 90,
      nextReview: futureDate(30),
    });
    expect(getReviewStatus(data)).toBe('mastered');
  });

  it('returns "upcoming" for scheduled but not mastered problems', () => {
    const data = makeReviewData({ successCount: 1, score: 4, interval: 45, nextReview: futureDate(10) });
    expect(getReviewStatus(data)).toBe('upcoming');
  });

  it('does not return "mastered" if successCount < 3', () => {
    const data = makeReviewData({ successCount: 2, score: 5, interval: 90, nextReview: futureDate(30) });
    expect(getReviewStatus(data)).toBe('upcoming');
  });

  it('does not return "mastered" if interval < 60', () => {
    const data = makeReviewData({ successCount: 4, score: 5, interval: 45, nextReview: futureDate(30) });
    expect(getReviewStatus(data)).toBe('upcoming');
  });
});

// ─── getDaysUntilReview ─────────────────────────────────────────────────────

describe('getDaysUntilReview', () => {
  it('returns 0 for today', () => {
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    expect(getDaysUntilReview(today.toISOString())).toBe(0);
  });

  it('returns positive days for future dates', () => {
    expect(getDaysUntilReview(futureDate(7))).toBe(7);
  });

  it('returns negative days for past dates', () => {
    expect(getDaysUntilReview(pastDate(3))).toBe(-3);
  });
});

// ─── getRetentionEstimate ───────────────────────────────────────────────────

describe('getRetentionEstimate', () => {
  it('returns 0 for undefined reviewData', () => {
    expect(getRetentionEstimate(undefined)).toBe(0);
  });

  it('returns 100 when reviewed today', () => {
    const data = makeReviewData({ lastReviewed: new Date().toISOString(), interval: 90 });
    expect(getRetentionEstimate(data)).toBe(100);
  });

  it('returns less than 100 after some days have passed', () => {
    const data = makeReviewData({ lastReviewed: pastDate(10), interval: 90 });
    const retention = getRetentionEstimate(data);
    expect(retention).toBeLessThan(100);
    expect(retention).toBeGreaterThan(0);
  });

  it('retention decreases as more time passes', () => {
    const base = makeReviewData({ lastReviewed: pastDate(30), interval: 90 });
    const old = makeReviewData({ lastReviewed: pastDate(60), interval: 90 });
    expect(getRetentionEstimate(base)).toBeGreaterThan(getRetentionEstimate(old));
  });

  it('stays within 0-100 range', () => {
    const data = makeReviewData({ lastReviewed: pastDate(1000), interval: 10 });
    const retention = getRetentionEstimate(data);
    expect(retention).toBeGreaterThanOrEqual(0);
    expect(retention).toBeLessThanOrEqual(100);
  });
});

// ─── getSkipNextReview ───────────────────────────────────────────────────────

describe('getSkipNextReview', () => {
  it('returns a date in the future', () => {
    expect(getSkipNextReview().getTime()).toBeGreaterThan(Date.now());
  });

  it('returns tomorrow\'s date', () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(getSkipNextReview().getDate()).toBe(tomorrow.getDate());
  });

  it('returns a date at midnight (00:00:00)', () => {
    const result = getSkipNextReview();
    expect(result.getHours()).toBe(0);
    expect(result.getMinutes()).toBe(0);
    expect(result.getSeconds()).toBe(0);
  });
});

// ─── formatTime ─────────────────────────────────────────────────────────────

describe('formatTime', () => {
  it('formats zero seconds as 0:00', () => {
    expect(formatTime(0)).toBe('0:00');
  });

  it('formats seconds only (under one minute)', () => {
    expect(formatTime(45)).toBe('0:45');
  });

  it('pads single-digit seconds with a leading zero', () => {
    expect(formatTime(65)).toBe('1:05');
  });

  it('formats minutes and seconds without hours', () => {
    expect(formatTime(150)).toBe('2:30');
  });

  it('formats hours when duration is 3600 seconds or more', () => {
    expect(formatTime(3600)).toBe('1:00:00');
  });

  it('pads minutes and seconds when hours are present', () => {
    expect(formatTime(3661)).toBe('1:01:01');
  });

  it('formats large durations correctly', () => {
    // 2h 15m 30s = 8130 seconds
    expect(formatTime(8130)).toBe('2:15:30');
  });
});

// ─── NoteEntry with scratchNotes ─────────────────────────────────────────────

describe('NoteEntry scratchNotes field', () => {
  it('accepts an optional scratchNotes field', () => {
    const entry: NoteEntry = {
      date: new Date().toISOString(),
      notes: 'approach notes',
      score: 5,
      timeSpent: 300,
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(1)',
      scratchNotes: '<p>scratch pad thoughts</p>',
    };
    expect(entry.scratchNotes).toBe('<p>scratch pad thoughts</p>');
  });

  it('is valid without scratchNotes (field is optional)', () => {
    const entry: NoteEntry = {
      date: new Date().toISOString(),
      notes: '',
      score: 4,
      timeSpent: 120,
      timeComplexity: '',
      spaceComplexity: '',
    };
    expect(entry.scratchNotes).toBeUndefined();
  });
});

// ─── Helpers ────────────────────────────────────────────────────────────────

function futureDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function pastDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function makeReviewData(overrides: Partial<ReviewData> = {}): ReviewData {
  return {
    problemId: 1,
    lastReviewed: new Date().toISOString(),
    score: 4,
    reviewCount: 1,
    successCount: 1,
    nextReview: futureDate(45),
    notes: '',
    timeComplexity: '',
    spaceComplexity: '',
    easinessFactor: DEFAULT_EASE,
    interval: 45,
    retired: false,
    ...overrides,
  };
}
