const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../utils/fileUpload');
const ErrorResponse = require('../utils/errorResponse');

const Prescription = require('../models/Prescription');

// @desc    Get prescription stats
// @route   GET /api/v1/upload/stats
// @access  Private/Admin
router.get('/stats', protect, async (req, res) => {
  try {
    const pendingCount = await Prescription.countDocuments({ status: 'pending' });
    res.status(200).json({ success: true, pendingCount });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
});

// @desc    Upload prescription
// @route   POST /api/v1/upload/prescription
// @access  Private
router.post(
  '/prescription',
  protect,
  upload.single('prescription'),
  async (req, res, next) => {
    if (!req.file) {
      return next(new ErrorResponse(`Please upload a prescription file`, 400));
    }

    try {
      const prescription = await Prescription.create({
        user: req.user.id,
        file: req.file.path,
        status: 'pending'
      });

      // Emit event to admin
      const io = req.app.get('socketio');
      if (io) {
        io.to('admin').emit('new_prescription', {
          count: await Prescription.countDocuments({ status: 'pending' })
        });
      }

      res.status(200).json({
        success: true,
        data: prescription
      });
    } catch (err) {
      console.error(err);
      return next(new ErrorResponse('Prescription upload failed', 500));
    }
  }
);

// @desc    Upload medicine image
// @route   POST /api/v1/upload/medicine
// @access  Private
router.post(
  '/medicine',
  protect,
  upload.single('image'),
  (req, res, next) => {
    if (!req.file) {
      return next(new ErrorResponse(`Please upload an image file`, 400));
    }

    res.status(200).json({
      success: true,
      data: req.file.path
    });
  }
);

module.exports = router;
