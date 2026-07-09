const express = require('express');
const router = express.Router();
const {
    getSuperAdminStats,
    getAuditLogs,
    createNotification,
    getNotifications,
    deleteNotification
} = require('../controllers/superadmin');
const { protect, authorize } = require('../middleware/auth');

// Protect all routes
router.use(protect);
router.use(authorize('superadmin'));

router.get('/stats', getSuperAdminStats);
router.get('/audit-logs', getAuditLogs);

router.route('/notifications')
    .get(getNotifications)
    .post(createNotification);

router.route('/notifications/:id')
    .delete(deleteNotification);

module.exports = router;
