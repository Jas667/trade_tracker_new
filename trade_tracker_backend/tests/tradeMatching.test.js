const { findTradeToAttach } = require('../services/tradeMatching');

describe('findTradeToAttach', () => {
  const trade = (id, open_time, remaining_quantity) => ({
    id,
    open_time,
    remaining_quantity,
  });

  it('returns null when no open trades', () => {
    expect(findTradeToAttach('Germany 40 DFT', 1, [])).toBeNull();
    expect(findTradeToAttach('Germany 40 DFT', 1, null)).toBeNull();
  });

  it('picks the oldest trade when it can cover the close qty', () => {
    const oldest = trade('a', '2026-12-01T09:00:00', 5);
    const newer = trade('b', '2026-12-03T09:00:00', 10);
    expect(findTradeToAttach('X', 2, [newer, oldest])).toBe(oldest);
  });

  it('falls back to the largest position when oldest is too small', () => {
    const oldest = trade('a', '2026-12-01T09:00:00', 1);
    const largest = trade('b', '2026-12-03T09:00:00', 10);
    const mid = trade('c', '2026-12-02T09:00:00', 4);
    expect(findTradeToAttach('X', 5, [oldest, largest, mid])).toBe(largest);
  });

  it('uses absolute value of closing quantity', () => {
    const oldest = trade('a', '2026-12-01T09:00:00', 5);
    expect(findTradeToAttach('X', -3, [oldest])).toBe(oldest);
  });
});
