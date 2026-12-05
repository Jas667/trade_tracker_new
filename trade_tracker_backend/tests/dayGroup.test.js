const {
  localDayKey,
  isDayKey,
  dayStart,
  dayEndExclusive,
  groupByDay,
  queryDayBounds,
} = require('../services/dayGroup');

describe('localDayKey', () => {
  it('groups a morning trade to its own local day', () => {
    const d = new Date(2026, 11, 4, 9, 30); // 4 Dec 2026 09:30 local
    expect(localDayKey(d)).toBe('2026-12-04');
  });

  it('keeps a 23:59 trade on the same day', () => {
    const d = new Date(2026, 11, 3, 23, 59); // 3 Dec 2026 23:59 local
    expect(localDayKey(d)).toBe('2026-12-03');
  });

  it('moves a 00:15 trade to the next day', () => {
    const d = new Date(2026, 11, 4, 0, 15); // 4 Dec 2026 00:15 local
    expect(localDayKey(d)).toBe('2026-12-04');
  });

  it('pads single-digit months and days', () => {
    const d = new Date(2026, 0, 5, 12, 0); // 5 Jan 2026
    expect(localDayKey(d)).toBe('2026-01-05');
  });
});

describe('isDayKey', () => {
  it('accepts YYYY-MM-DD', () => {
    expect(isDayKey('2026-12-04')).toBe(true);
  });
  it('rejects other formats', () => {
    expect(isDayKey('04/12/2026')).toBe(false);
    expect(isDayKey('2026-12-04T00:00:00')).toBe(false);
    expect(isDayKey('')).toBe(false);
  });
});

describe('dayStart / dayEndExclusive', () => {
  it('day range covers exactly the local day', () => {
    const start = dayStart('2026-12-04');
    const end = dayEndExclusive('2026-12-04');

    expect(start.getTime()).toBe(new Date(2026, 11, 4, 0, 0, 0, 0).getTime());
    expect(end.getTime()).toBe(new Date(2026, 11, 5, 0, 0, 0, 0).getTime());

    // Last second of the day is inside, first instant of next day is outside
    expect(new Date(2026, 11, 4, 23, 59, 59).getTime()).toBeLessThan(end.getTime());
    expect(new Date(2026, 11, 5, 0, 0, 0).getTime()).toBe(end.getTime());
    expect(start.getTime()).toBeLessThanOrEqual(new Date(2026, 11, 4, 0, 0, 0).getTime());
  });
});

describe('groupByDay', () => {
  it('groups trades by local open day', () => {
    const trades = [
      { open_time: new Date(2026, 11, 4, 9, 0) },
      { open_time: new Date(2026, 11, 4, 14, 0) },
      { open_time: new Date(2026, 11, 3, 23, 30) },
    ];
    const groups = groupByDay(trades);
    expect(groups.get('2026-12-04')).toHaveLength(2);
    expect(groups.get('2026-12-03')).toHaveLength(1);
  });

  it('returns empty map for empty input', () => {
    expect(groupByDay([]).size).toBe(0);
  });
});

describe('queryDayBounds', () => {
  it('makes `to` inclusive of the whole day', () => {
    const { start, endExclusive } = queryDayBounds('2026-12-04', '2026-12-04');
    // A trade at 15:00 on the `to` day must be included
    expect(start.getTime()).toBe(new Date(2026, 11, 4, 0, 0).getTime());
    expect(new Date(2026, 11, 4, 15, 0).getTime()).toBeLessThan(endExclusive.getTime());
    // A trade at 00:00 the next day must not be
    expect(new Date(2026, 11, 5, 0, 0).getTime()).toBe(endExclusive.getTime());
  });

  it('handles missing bounds', () => {
    const { start, endExclusive } = queryDayBounds(undefined, undefined);
    expect(start).toBeNull();
    expect(endExclusive).toBeNull();
  });

  it('handles from-only and to-only', () => {
    const fromOnly = queryDayBounds('2026-12-01', null);
    expect(fromOnly.start).not.toBeNull();
    expect(fromOnly.endExclusive).toBeNull();

    const toOnly = queryDayBounds(null, '2026-12-04');
    expect(toOnly.start).toBeNull();
    expect(toOnly.endExclusive).not.toBeNull();
  });
});
