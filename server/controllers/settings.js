const Settings = require('../models/Settings');
const asyncHandler = require('../middleware/async');
const ErrorResponse = require('../utils/errorResponse');

// @desc    Get system settings
// @route   GET /api/v1/settings
// @access  Private/Admin
exports.getSettings = asyncHandler(async (req, res, next) => {
    let settings = await Settings.findOne();

    if (!settings) {
        // Initialize default settings if none exist
        settings = await Settings.create({});
    }

    res.status(200).json({
        success: true,
        data: settings
    });
});

// @desc    Update system settings
// @route   PUT /api/v1/settings
// @access  Private/Admin
exports.updateSettings = asyncHandler(async (req, res, next) => {
    let settings = await Settings.findOne();

    if (!settings) {
        settings = await Settings.create({});
    }

    settings = await Settings.findByIdAndUpdate(settings._id, req.body, {
        new: true,
        runValidators: true
    });

    res.status(200).json({
        success: true,
        data: settings
    });
});
