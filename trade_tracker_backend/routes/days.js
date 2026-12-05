const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/dayController');

router.get('/', ctrl.listDays);
router.get('/:date', ctrl.getDay);
router.put('/:date', ctrl.saveDayNote);

module.exports = router;
