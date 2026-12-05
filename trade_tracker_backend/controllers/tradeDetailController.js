const { Trade, TradeDetail, Tag, TradeImage, sequelize } = require("../models");
const {
  findTradeToAttach,
  findOpenTradesByMarket,
} = require("../services/tradeMatching");
const { parseTradeLine } = require("../services/parseTradeLine");
const {
  calculatePnL,
  recalculateFromDetails,
} = require("../services/pnlCalc");
const { queryDayBounds } = require("../services/dayGroup");
const { Op } = require("sequelize");
const { UniqueConstraintError } = require("sequelize");

module.exports = {
  async createTradeDetailAndMatch(req, res) {
    const t = await sequelize.transaction();
    try {
      const detailData = req.body;

      // Create the TradeDetail first
      const detail = await TradeDetail.create(detailData, { transaction: t });

      let trade;
      const isClosing = detailData.openClose === "Full Close";
      const qty = Math.abs(parseFloat(detailData.quantity));

      if (!isClosing) {
        // Opening leg → always create new Trade
        trade = await Trade.create(
          {
            market: detailData.market,
            status: "open",
            open_time: detailData.dateTime,
            remaining_quantity: qty,
            realized_pnl: 0,
          },
          { transaction: t },
        );

        await detail.update({ trade_id: trade.id }, { transaction: t });
      } else {
        // Closing leg → use matching logic
        const openTrades = await findOpenTradesByMarket(detailData.market, t);

        const matchedTrade = findTradeToAttach(
          detailData.market,
          qty,
          openTrades,
        );

        if (!matchedTrade) {
          await t.rollback();
          return res
            .status(400)
            .json({ error: "No open trade found to close" });
        }

        trade = matchedTrade;

        // Calculate P&L against this trade's average open price (simplified: use first detail for now)
        const openDetails = await TradeDetail.findAll({
          where: { trade_id: trade.id, openClose: "Open" },
          transaction: t,
          order: [["dateTime", "ASC"]],
        });

        if (openDetails.length > 0) {
          const openPrice = parseFloat(openDetails[0].price);
          const openBuySell = openDetails[0].buySell;
          const closePrice = parseFloat(detailData.price);
          const pnl = calculatePnL(openPrice, closePrice, qty, openBuySell);

          const newRemaining = parseFloat(trade.remaining_quantity) - qty;
          const newPnl = parseFloat(trade.realized_pnl) + pnl;

          const updateData = {
            remaining_quantity: Math.max(0, newRemaining),
            realized_pnl: newPnl,
          };

          if (newRemaining <= 0) {
            updateData.status = "closed";
            updateData.close_time = detailData.dateTime;
          }

          await trade.update(updateData, { transaction: t });
        }

        await detail.update({ trade_id: trade.id }, { transaction: t });
      }

      await t.commit();

      // Return enriched result
      const result = await Trade.findByPk(trade.id, {
        include: [TradeDetail, Tag],
      });

      res.status(201).json(result);
    } catch (err) {
      await t.rollback();
      res.status(400).json({ error: err.message });
    }
  },

  async getAllTrades(req, res) {
    try {
      const { from, to, tags } = req.query;
      const where = {};
      const include = [TradeDetail, Tag, TradeImage];

      // `to` is inclusive of the whole selected day
      const { start, endExclusive } = queryDayBounds(from, to);
      if (start) where.open_time = { [Op.gte]: start };
      if (endExclusive) {
        where.open_time = { ...where.open_time, [Op.lt]: endExclusive };
      }

      // Tag filtering (OR logic by tag name)
      if (tags) {
        const tagNames = tags.split(",").map((t) => t.trim());
        include[1] = {
          model: Tag,
          where: { name: { [Op.in]: tagNames } },
        };
      }

      const trades = await Trade.findAll({
        where,
        include,
        order: [["open_time", "DESC"]],
      });
      res.json(trades);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  async deleteTrade(req, res) {
    const t = await sequelize.transaction();
    try {
      const { id } = req.params;
      const trade = await Trade.findByPk(id, { transaction: t });
      if (!trade) {
        await t.rollback();
        return res.status(404).json({ error: "Trade not found" });
      }
      // Collect image files before rows are removed
      const imageRows = await TradeImage.findAll({
        where: { trade_id: id },
        transaction: t,
      });
      await TradeDetail.destroy({ where: { trade_id: id }, transaction: t });
      await TradeImage.destroy({ where: { trade_id: id }, transaction: t });
      await trade.destroy({ transaction: t });
      await t.commit();

      // Remove image files from disk (after commit; best-effort)
      try {
        const fs = require("fs/promises");
        const path = require("path");
        const { UPLOADS_DIR } = require("./imageController");
        for (const img of imageRows) {
          await fs
            .unlink(path.join(UPLOADS_DIR, img.filename))
            .catch(() => {});
        }
      } catch (cleanupErr) {
        console.error("Image cleanup failed:", cleanupErr.message);
      }

      res.json({ success: true });
    } catch (err) {
      await t.rollback();
      res.status(400).json({ error: err.message });
    }
  },

  async updateTradeNotes(req, res) {
    try {
      const { id } = req.params;
      const { notes } = req.body;
      const trade = await Trade.findByPk(id);
      if (!trade) return res.status(404).json({ error: "Trade not found" });
      await trade.update({ notes: notes ?? null });
      res.json(trade);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  },

  async pasteTrades(req, res) {
    try {
      const { text } = req.body;
      if (!text) return res.status(400).json({ error: "No text provided" });

      const lines = text.split("\n").filter((l) => l.trim());
      let imported = 0;
      let skippedDuplicates = 0;
      let failed = 0;

      for (const line of lines) {
        const parsed = parseTradeLine(line.trim());
        if (!parsed) {
          failed++;
          continue;
        }

        const fakeReq = { body: parsed };
        let lastResponse = null;

        const fakeRes = {
          status: (code) => {
            lastResponse = { statusCode: code };
            return fakeRes;
          },
          json: (data) => {
            if (lastResponse) lastResponse.data = data;
            return fakeRes;
          },
        };

        try {
          await module.exports.createTradeDetailAndMatch(fakeReq, fakeRes);

          if (lastResponse && lastResponse.statusCode === 201) {
            imported++;
          } else if (
            lastResponse &&
            lastResponse.data &&
            lastResponse.data.error
          ) {
            const errMsg = lastResponse.data.error.toLowerCase();
            if (
              errMsg.includes("unique") ||
              errMsg.includes("duplicate") ||
              errMsg.includes("reference")
            ) {
              skippedDuplicates++;
            } else {
              failed++;
            }
          }
        } catch (err) {
          const msg = (err.message || "").toLowerCase();
          if (
            msg.includes("unique constraint") ||
            msg.includes("duplicate") ||
            err.name === "SequelizeUniqueConstraintError"
          ) {
            skippedDuplicates++;
          } else {
            failed++;
            console.error("Paste error on line:", line, err.message);
          }
        }
      }

      res.json({
        success: true,
        imported,
        skippedDuplicates,
        failed,
        totalLinesProcessed: lines.length,
      });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  },

  updateTradeDetail,
  deleteTradeDetail,
  createTradeDetail,
};

// ==================== RECALCULATION & EDIT HELPERS ====================

async function recalculateTrade(tradeId, transaction) {
  const trade = await Trade.findByPk(tradeId, { transaction });
  if (!trade) return;

  const details = await TradeDetail.findAll({
    where: { trade_id: tradeId },
    transaction,
    order: [["dateTime", "ASC"]],
  });

  await trade.update(recalculateFromDetails(details), { transaction });
}

async function updateTradeDetail(req, res) {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const detail = await TradeDetail.findByPk(id);
    if (!detail)
      return res.status(404).json({ error: "TradeDetail not found" });

    await detail.update(req.body, { transaction: t });
    await recalculateTrade(detail.trade_id, t);
    await t.commit();

    res.json({ success: true });
  } catch (err) {
    await t.rollback();
    res.status(400).json({ error: err.message });
  }
}

async function deleteTradeDetail(req, res) {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const detail = await TradeDetail.findByPk(id);
    if (!detail)
      return res.status(404).json({ error: "TradeDetail not found" });

    const tradeId = detail.trade_id;
    await detail.destroy({ transaction: t });
    await recalculateTrade(tradeId, t);
    await t.commit();

    res.json({ success: true });
  } catch (err) {
    await t.rollback();
    res.status(400).json({ error: err.message });
  }
}

async function createTradeDetail(req, res) {
  const t = await sequelize.transaction();
  try {
    const { trade_id, ...detailData } = req.body;
    if (!trade_id)
      return res.status(400).json({ error: "trade_id is required" });

    const detail = await TradeDetail.create(
      { ...detailData, trade_id },
      { transaction: t },
    );
    await recalculateTrade(trade_id, t);
    await t.commit();

    res.status(201).json(detail);
  } catch (err) {
    await t.rollback();
    res.status(400).json({ error: err.message });
  }
}
