// Pure P&L helpers — no DB access, so they can be unit tested directly.

function calculatePnL(openPrice, closePrice, qty, openBuySell) {
  const priceDiff =
    openBuySell === 'Buy' ? closePrice - openPrice : openPrice - closePrice;
  return priceDiff * qty;
}

// Recalculates trade state from its legs (ordered by dateTime ASC).
// Same simplified matching as before: each close leg is priced against the
// first open leg on the opposite side.
function recalculateFromDetails(details) {
  let remaining = 0;
  let realizedPnl = 0;

  for (const d of details) {
    const qty = parseFloat(d.quantity);
    if (d.openClose === 'Open') {
      remaining += qty;
    } else {
      remaining -= Math.abs(qty);
      const openDetail = details.find(
        (x) => x.openClose === 'Open' && x.buySell !== d.buySell,
      );
      if (openDetail) {
        const pnl = calculatePnL(
          parseFloat(openDetail.price),
          parseFloat(d.price),
          Math.abs(qty),
          openDetail.buySell,
        );
        realizedPnl += pnl;
      }
    }
  }

  const closed = remaining <= 0;

  return {
    remaining_quantity: Math.max(0, remaining),
    realized_pnl: realizedPnl,
    status: closed ? 'closed' : 'open',
    close_time: closed ? details[details.length - 1]?.dateTime || null : null,
  };
}

module.exports = { calculatePnL, recalculateFromDetails };
