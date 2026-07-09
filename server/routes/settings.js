const express = require('express');
const router = express.Router();
const { getSettings, updateSettings } = require('../controllers/settings');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('admin'));

router
    .route('/')
    .get(getSettings)
    .put(updateSettings);

module.exports = router;
