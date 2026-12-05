// Parses one statement line into a TradeDetail payload, e.g.
// Germany 40 DFT 04 Dec 2026 09:15 12345 USD Buy Market 1 8500.5 1.5 Open
// Returns null if the line does not match the expected format.
function parseTradeLine(line) {
  const regex =
    /^(.+?)\s+(\d{2}\s+[A-Za-z]+\s+\d{4}\s+\d{2}:\d{2})\s+(\d+)\s+(\w+)\s+(Buy|Sell)\s+(Market|Stop|Limit)\s+([-\d.]+)\s+([\d.]+)\s+([-\d.]+)\s+(Open|Full Close)$/i;
  const match = line.match(regex);
  if (!match) return null;

  const [
    ,
    market,
    dateTimeStr,
    reference,
    tradeCcy,
    buySell,
    orderType,
    quantity,
    price,
    spread,
    openClose,
  ] = match;
  const dateTime = new Date(
    dateTimeStr.replace(/(\d{2})\s+([A-Za-z]+)\s+(\d{4})/, '$1 $2 $3'),
  );

  return {
    dateTime,
    reference: parseInt(reference),
    market: market.trim(),
    tradeCcy,
    buySell: buySell === 'Sell' ? 'Sell' : 'Buy',
    orderType,
    quantity: parseFloat(quantity),
    price: parseFloat(price),
    spread: parseFloat(spread),
    openClose: openClose === 'Full Close' ? 'Full Close' : 'Open',
  };
}

module.exports = { parseTradeLine };
