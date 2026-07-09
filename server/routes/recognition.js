const express = require('express');
const router = express.Router();
const { identifyMedicine } = require('../controllers/recognition');
const { protect } = require('../middleware/auth');

router.post('/identify', protect, identifyMedicine);

module.exports = router;
