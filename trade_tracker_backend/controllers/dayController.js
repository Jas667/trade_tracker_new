const { Trade, TradeDetail, Tag, TradeImage, DayNote } = require('../models');
const { Op } = require('sequelize');
const {
  isDayKey,
  dayStart,
  dayEndExclusive,
  groupByDay,
} = require('../services/dayGroup');

module.exports = {
  // GET /days — summary list of trading days (newest first)
  async listDays(req, res) {
    try {
      const trades = await Trade.findAll({
        attributes: ['open_time', 'realized_pnl'],
        raw: true,
      });
      const notes = await DayNote.findAll({ raw: true });
      const notesByDate = new Map(notes.map((n) => [n.date, n.notes]));

      const groups = groupByDay(trades);
      const days = [];
      for (const [date, list] of groups) {
        const totalPnl = list.reduce(
          (sum, t) => sum + parseFloat(t.realized_pnl || 0),
          0,
        );
        days.push({
          date,
          trade_count: list.length,
          total_pnl: Number(totalPnl.toFixed(2)),
          has_note: Boolean(notesByDate.get(date)),
        });
      }
      days.sort((a, b) => (a.date < b.date ? 1 : -1));
      res.json(days);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // GET /days/:date — day note + that day's trades (with details, tags, images)
  async getDay(req, res) {
    try {
      const { date } = req.params;
      if (!isDayKey(date)) {
        return res.status(400).json({ error: 'date must be YYYY-MM-DD' });
      }

      const trades = await Trade.findAll({
        where: {
          open_time: { [Op.gte]: dayStart(date), [Op.lt]: dayEndExclusive(date) },
        },
        include: [TradeDetail, Tag, TradeImage],
        order: [['open_time', 'ASC']],
      });

      const dayNote = await DayNote.findOne({ where: { date } });
      res.json({ date, notes: dayNote?.notes || '', trades });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // PUT /days/:date — upsert the day note
  async saveDayNote(req, res) {
    try {
      const { date } = req.params;
      if (!isDayKey(date)) {
        return res.status(400).json({ error: 'date must be YYYY-MM-DD' });
      }
      const { notes } = req.body;

      const [dayNote] = await DayNote.findOrCreate({ where: { date } });
      await dayNote.update({ notes: notes ?? '' });
      res.json(dayNote);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  },
};
