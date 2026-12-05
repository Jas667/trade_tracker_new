require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { sequelize } = require('./models');
const tradeRoutes = require('./routes/trades');
const dayRoutes = require('./routes/days');
const { UPLOADS_DIR } = require('./controllers/imageController');

const app = express();
app.use(cors());
app.use(express.json());

// Trade screenshots live on disk in uploads/ and are served statically
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOADS_DIR));

app.use('/trades', tradeRoutes);
app.use('/days', dayRoutes);

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await sequelize.sync({ alter: true });
    console.log('Database synced (Trade + TradeDetail + Tag + TradeImage + DayNote)');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (err) {
    console.error('Failed to start:', err);
  }
}

start();
