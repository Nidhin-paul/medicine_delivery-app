const express = require('express');
const router = express.Router();
const {
  getMedicines,
  getMedicine,
  createMedicine,
  updateMedicine,
  deleteMedicine,
  medicinePhotoUpload,
  getMedicinesByCategory,
  searchMedicines,
} = require('../controllers/medicines');

const { protect, authorize } = require('../middleware/auth');

// Public routes
router.get('/', getMedicines);
router.get('/search', searchMedicines);
router.get('/category/:category', getMedicinesByCategory);
router.get('/:id', getMedicine);

// Protected routes (admin only)
router.use(protect);
router.use(authorize('admin', 'superadmin'));

router
  .route('/')
  .post(createMedicine);

router
  .route('/:id')
  .put(updateMedicine)
  .delete(deleteMedicine);

router
  .route('/:id/photo')
  .put(medicinePhotoUpload);

module.exports = router;
