const {
  calculatePnL,
  recalculateFromDetails,
} = require('../services/pnlCalc');

describe('calculatePnL', () => {
  it('profits on a long that rises', () => {
    expect(calculatePnL(100, 110, 2, 'Buy')).toBe(20);
  });

  it('loses on a long that falls', () => {
    expect(calculatePnL(100, 90, 2, 'Buy')).toBe(-20);
  });

  it('profits on a short that falls', () => {
    expect(calculatePnL(100, 90, 2, 'Sell')).toBe(20);
  });
});

describe('recalculateFromDetails', () => {
  it('open leg only: remaining qty, no pnl, stays open', () => {
    const result = recalculateFromDetails([
      { quantity: 3, openClose: 'Open', buySell: 'Buy', price: 100, dateTime: '2026-12-04T09:00:00' },
    ]);
    expect(result.remaining_quantity).toBe(3);
    expect(result.realized_pnl).toBe(0);
    expect(result.status).toBe('open');
    expect(result.close_time).toBeNull();
  });

  it('open + full close: computes pnl and closes', () => {
    const result = recalculateFromDetails([
      { quantity: 2, openClose: 'Open', buySell: 'Buy', price: 100, dateTime: '2026-12-04T09:00:00' },
      { quantity: 2, openClose: 'Full Close', buySell: 'Sell', price: 110, dateTime: '2026-12-04T10:00:00' },
    ]);
    expect(result.remaining_quantity).toBe(0);
    expect(result.realized_pnl).toBe(20);
    expect(result.status).toBe('closed');
    expect(result.close_time).toBe('2026-12-04T10:00:00');
  });

  it('partial close keeps trade open and keeps remaining qty', () => {
    const result = recalculateFromDetails([
      { quantity: 5, openClose: 'Open', buySell: 'Buy', price: 100, dateTime: '2026-12-04T09:00:00' },
      { quantity: 2, openClose: 'Full Close', buySell: 'Sell', price: 105, dateTime: '2026-12-04T10:00:00' },
    ]);
    expect(result.remaining_quantity).toBe(3);
    expect(result.realized_pnl).toBe(10);
    expect(result.status).toBe('open');
    expect(result.close_time).toBeNull();
  });

  it('short trade pnl works', () => {
    const result = recalculateFromDetails([
      { quantity: 1, openClose: 'Open', buySell: 'Sell', price: 200, dateTime: '2026-12-04T09:00:00' },
      { quantity: 1, openClose: 'Full Close', buySell: 'Buy', price: 180, dateTime: '2026-12-04T10:00:00' },
    ]);
    expect(result.realized_pnl).toBe(20);
    expect(result.status).toBe('closed');
  });

  it('never returns negative remaining quantity', () => {
    const result = recalculateFromDetails([
      { quantity: 1, openClose: 'Open', buySell: 'Buy', price: 100, dateTime: '2026-12-04T09:00:00' },
      { quantity: 3, openClose: 'Full Close', buySell: 'Sell', price: 110, dateTime: '2026-12-04T10:00:00' },
    ]);
    expect(result.remaining_quantity).toBe(0);
    expect(result.status).toBe('closed');
  });

  it('no matching open leg for a close: no pnl crash, still updates qty', () => {
    const result = recalculateFromDetails([
      { quantity: 1, openClose: 'Full Close', buySell: 'Buy', price: 100, dateTime: '2026-12-04T10:00:00' },
    ]);
    expect(result.realized_pnl).toBe(0);
    expect(result.status).toBe('closed');
  });
});
