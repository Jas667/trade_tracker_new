const { Trade, TradeDetail, sequelize } = require("../models");
const { Op } = require("sequelize");

module.exports = {
  async getPlByHour(req, res) {
    try {
      const { from, to, tags } = req.query;
      const detailWhere = { openClose: "Full Close" };

      if (from && !isNaN(new Date(from))) {
        detailWhere.dateTime = { [Op.gte]: new Date(from) };
      }
      if (to && !isNaN(new Date(to))) {
        detailWhere.dateTime = detailWhere.dateTime
          ? { ...detailWhere.dateTime, [Op.lte]: new Date(to) }
          : { [Op.lte]: new Date(to) };
      }

      let includes = [
        {
          model: require("../models").TradeDetail,
          where: detailWhere,
        },
      ];

      if (tags) {
        const tagNames = tags.split(",").map((t) => t.trim());
        includes.push({
          model: require("../models").Tag,
          where: { name: { [Op.in]: tagNames } },
        });
      }

      const trades = await Trade.findAll({ include: includes });

      const buckets = {};
      for (let h = 7; h <= 16; h++) {
        buckets[`${h}-${h + 1}`] = 0;
      }

      trades.forEach((trade) => {
        const closingDetail = trade.TradeDetails?.[0];
        if (!closingDetail) return;

        const hour = new Date(closingDetail.dateTime).getHours();
        if (hour >= 7 && hour <= 16) {
          const key = `${hour}-${hour + 1}`;
          buckets[key] += parseFloat(trade.realized_pnl || 0);
        }
      });

      res.json(buckets);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  async getPlByDirection(req, res) {
    try {
      const { from, to, tags } = req.query;
      const where = {};
      const tagInclude = tags
        ? [
            {
              model: require("../models").Tag,
              where: {
                name: { [Op.in]: tags.split(",").map((t) => t.trim()) },
              },
            },
          ]
        : [];

      if (from) where.dateTime = { [Op.gte]: new Date(from) };
      if (to) where.dateTime = { ...where.dateTime, [Op.lte]: new Date(to) };

      const trades = await Trade.findAll({
        include: [
          {
            model: require("../models").TradeDetail,
            limit: 1,
            order: [["dateTime", "ASC"]],
          },
          ...tagInclude,
        ],
      });

      let buyPnl = 0;
      let sellPnl = 0;

      trades.forEach((trade) => {
        const firstDetail = trade.TradeDetails?.[0];
        const pnl = parseFloat(trade.realized_pnl || 0);

        if (firstDetail?.buySell === "Buy") {
          buyPnl += pnl;
        } else if (firstDetail?.buySell === "Sell") {
          sellPnl += pnl;
        }
      });

      res.json({
        buy: Number(buyPnl.toFixed(2)),
        sell: Number(sellPnl.toFixed(2)),
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  async getWinRate(req, res) {
    try {
      const { from, to, tags } = req.query;
      const where = {};
      const THRESHOLD = 10; // Ignore trades with |P&L| < £10 (break-evens / noise)

      // Date filter on Trade.open_time (cleaner than filtering on details)
      if (from && !isNaN(new Date(from))) {
        where.open_time = { [Op.gte]: new Date(from) };
      }
      if (to && !isNaN(new Date(to))) {
        where.open_time = where.open_time
          ? { ...where.open_time, [Op.lte]: new Date(to) }
          : { [Op.lte]: new Date(to) };
      }

      const includes = [
        {
          model: require("../models").TradeDetail,
          limit: 1,
          order: [["dateTime", "ASC"]],
        },
      ];

      if (tags) {
        const tagNames = tags.split(",").map((t) => t.trim());
        includes.push({
          model: require("../models").Tag,
          where: { name: { [Op.in]: tagNames } },
        });
      }

      const trades = await Trade.findAll({ where, include: includes });

      let overallWins = 0,
        overallLosses = 0;
      let buyWins = 0,
        buyLosses = 0;
      let sellWins = 0,
        sellLosses = 0;

      trades.forEach((trade) => {
        const pnl = parseFloat(trade.realized_pnl || 0);

        // Ignore break-even / small noise trades
        if (Math.abs(pnl) < THRESHOLD) return;

        const firstDetail = trade.TradeDetails?.[0];
        const direction = firstDetail?.buySell; // "Buy" or "Sell"

        if (pnl >= THRESHOLD) {
          // Win
          overallWins++;
          if (direction === "Buy") buyWins++;
          else if (direction === "Sell") sellWins++;
        } else if (pnl <= -THRESHOLD) {
          // Loss
          overallLosses++;
          if (direction === "Buy") buyLosses++;
          else if (direction === "Sell") sellLosses++;
        }
      });

      const calcRate = (wins, losses) => {
        const total = wins + losses;
        return total > 0 ? ((wins / total) * 100).toFixed(1) : "0.0";
      };

      res.json({
        winRate: calcRate(overallWins, overallLosses),
        buyWinRate: calcRate(buyWins, buyLosses),
        sellWinRate: calcRate(sellWins, sellLosses),
        // Optional counts (useful for debugging or future UI)
        overallWins,
        overallLosses,
        buyWins,
        buyLosses,
        sellWins,
        sellLosses,
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  async getAverageWinLoss(req, res) {
    try {
      const trades = await Trade.findAll();
      const wins = trades
        .filter((t) => parseFloat(t.realized_pnl) > 7)
        .map((t) => parseFloat(t.realized_pnl));
      const losses = trades
        .filter((t) => parseFloat(t.realized_pnl) < -7)
        .map((t) => parseFloat(t.realized_pnl));

      const avgWin =
        wins.length > 0
          ? (wins.reduce((a, b) => a + b, 0) / wins.length).toFixed(2)
          : 0;
      const avgLoss =
        losses.length > 0
          ? (losses.reduce((a, b) => a + b, 0) / losses.length).toFixed(2)
          : 0;

      res.json({ avgWin, avgLoss });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },
};
