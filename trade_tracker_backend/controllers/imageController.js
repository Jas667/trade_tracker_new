const path = require('path');
const fs = require('fs/promises');
const crypto = require('crypto');
const multer = require('multer');
const { Trade, TradeImage } = require('../models');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

const ALLOWED_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PNG, JPEG, GIF or WebP images are allowed'));
    }
  },
});

// Wraps multer so upload errors (bad type, too large) become clean 400 JSON.
function uploadSingle(name) {
  const middleware = upload.single(name);
  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (err) return res.status(400).json({ error: err.message });
      next();
    });
  };
}

module.exports = {
  uploadSingle,
  UPLOADS_DIR,

  // POST /trades/:id/images (multipart, field name "image")
  async addImage(req, res) {
    try {
      const trade = await Trade.findByPk(req.params.id);
      if (!trade) {
        if (req.file) await fs.unlink(req.file.path).catch(() => {});
        return res.status(404).json({ error: 'Trade not found' });
      }
      if (!req.file) return res.status(400).json({ error: 'No image provided' });

      const image = await TradeImage.create({
        trade_id: trade.id,
        filename: req.file.filename,
        original_name: req.file.originalname,
        mime_type: req.file.mimetype,
        size: req.file.size,
      });
      res.status(201).json(image);
    } catch (err) {
      if (req.file) await fs.unlink(req.file.path).catch(() => {});
      res.status(400).json({ error: err.message });
    }
  },

  // DELETE /trades/images/:imageId
  async deleteImage(req, res) {
    try {
      const image = await TradeImage.findByPk(req.params.imageId);
      if (!image) return res.status(404).json({ error: 'Image not found' });

      await image.destroy();
      await fs.unlink(path.join(UPLOADS_DIR, image.filename)).catch(() => {});
      res.json({ success: true });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  },
};
