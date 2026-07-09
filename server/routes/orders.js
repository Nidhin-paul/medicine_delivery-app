const express = require('express');
const router = express.Router();
const {
  getOrders,
  getOrder,
  createOrder,
  updateOrder,
  deleteOrder,
  getMyOrders,
  updateOrderToPaid,
  updateOrderToDelivered,
  getMonthlyOrders,
  uploadPrescription,
  cancelOrder,
  updateOrderStatus,
  getOrderStats
} = require('../controllers/orders');

const { protect, authorize } = require('../middleware/auth');

// User routes
router.use(protect);

router
  .route('/myorders')
  .get(getMyOrders);

router
  .route('/')
  .post(createOrder);

router
  .route('/:id')
  .get(getOrder);

router
  .route('/:id/pay')
  .put(updateOrderToPaid);

router
  .route('/:id/prescription')
  .put(uploadPrescription);

router
  .route('/:id/cancel')
  .put(cancelOrder);

// Admin routes
router.use(authorize('admin', 'superadmin'));

router
  .route('/')
  .get(getOrders);

router
  .route('/stats')
  .get(getOrderStats);

router
  .route('/:id/deliver')
  .put(updateOrderToDelivered);

router
  .route('/:id/status')
  .put(updateOrderStatus)
  .patch(updateOrderStatus);

router
  .route('/monthly-orders')
  .get(getMonthlyOrders);

router
  .route('/:id')
  .put(updateOrder)
  .delete(deleteOrder);

module.exports = router;
