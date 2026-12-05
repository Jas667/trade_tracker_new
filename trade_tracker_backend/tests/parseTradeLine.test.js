const { parseTradeLine } = require('../services/parseTradeLine');

describe('parseTradeLine', () => {
  const validLine =
    'Germany 40 DFT 04 Dec 2026 09:15 12345 USD Buy Market 1 8500.5 1.5 Open';

  it('parses a valid opening line', () => {
    const parsed = parseTradeLine(validLine);
    expect(parsed).not.toBeNull();
    expect(parsed.market).toBe('Germany 40 DFT');
    expect(parsed.reference).toBe(12345);
    expect(parsed.tradeCcy).toBe('USD');
    expect(parsed.buySell).toBe('Buy');
    expect(parsed.orderType).toBe('Market');
    expect(parsed.quantity).toBe(1);
    expect(parsed.price).toBe(8500.5);
    expect(parsed.spread).toBe(1.5);
    expect(parsed.openClose).toBe('Open');
    expect(parsed.dateTime.getFullYear()).toBe(2026);
    expect(parsed.dateTime.getMonth()).toBe(11); // Dec
    expect(parsed.dateTime.getDate()).toBe(4);
  });

  it('parses a full close line with Sell', () => {
    const parsed = parseTradeLine(
      'Germany 40 DFT 04 Dec 2026 10:30 12346 GBP Sell Stop -2 8510 1.25 Full Close',
    );
    expect(parsed.openClose).toBe('Full Close');
    expect(parsed.buySell).toBe('Sell');
    expect(parsed.quantity).toBe(-2);
    expect(parsed.orderType).toBe('Stop');
  });

  it('handles markets with multiple spaces', () => {
    const parsed = parseTradeLine(
      'US 500 Cash 01 Jan 2026 08:00 999 USD Buy Limit 0.5 6000.25 0.5 Open',
    );
    expect(parsed.market).toBe('US 500 Cash');
    expect(parsed.quantity).toBe(0.5);
  });

  it('returns null for garbage input', () => {
    expect(parseTradeLine('not a trade line')).toBeNull();
    expect(parseTradeLine('')).toBeNull();
    expect(parseTradeLine('Germany 40 DFT 04 Dec 2026 09:15')).toBeNull();
  });

  it('returns null when open/close token is invalid', () => {
    expect(
      parseTradeLine(
        'Germany 40 DFT 04 Dec 2026 09:15 12345 USD Buy Market 1 8500.5 1.5 Half',
      ),
    ).toBeNull();
  });

  it('returns null when buy/sell token is invalid', () => {
    expect(
      parseTradeLine(
        'Germany 40 DFT 04 Dec 2026 09:15 12345 USD Hold Market 1 8500.5 1.5 Open',
      ),
    ).toBeNull();
  });
});
