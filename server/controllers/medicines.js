const Medicine = require('../models/Medicine');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');
const path = require('path');

// @desc    Get all medicines
// @route   GET /api/v1/medicines
// @route   GET /api/v1/categories/:categoryId/medicines
// @access  Public
exports.getMedicines = asyncHandler(async (req, res, next) => {
  let query;

  // Copy req.query
  const reqQuery = { ...req.query };

  // Fields to exclude
  const removeFields = ['select', 'sort', 'page', 'limit'];

  // Loop over removeFields and delete them from reqQuery
  removeFields.forEach(param => delete reqQuery[param]);

  // Create query string
  let queryStr = JSON.stringify(reqQuery);

  // Create operators ($gt, $gte, etc)
  queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, match => `$${match}`);

  // Finding resource
  query = Medicine.find(JSON.parse(queryStr));

  // Select Fields
  if (req.query.select) {
    const fields = req.query.select.split(',').join(' ');
    query = query.select(fields);
  }

  // Sort
  if (req.query.sort) {
    const sortBy = req.query.sort.split(',').join(' ');
    query = query.sort(sortBy);
  } else {
    query = query.sort('-createdAt');
  }

  // Pagination
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 25;
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;
  const total = await Medicine.countDocuments();

  query = query.skip(startIndex).limit(limit);

  // Executing query
  const medicines = await query;

  // Pagination result
  const pagination = {};

  if (endIndex < total) {
    pagination.next = {
      page: page + 1,
      limit
    };
  }

  if (startIndex > 0) {
    pagination.prev = {
      page: page - 1,
      limit
    };
  }

  res.status(200).json({
    success: true,
    count: medicines.length,
    pagination,
    data: medicines
  });
});

// @desc    Get single medicine
// @route   GET /api/v1/medicines/:id
// @access  Public
exports.getMedicine = asyncHandler(async (req, res, next) => {
  const medicine = await Medicine.findById(req.params.id);

  if (!medicine) {
    return next(
      new ErrorResponse(`Medicine not found with id of ${req.params.id}`, 404)
    );
  }

  res.status(200).json({
    success: true,
    data: medicine
  });
});

// @desc    Create new medicine
// @route   POST /api/v1/medicines
// @access  Private/Admin
exports.createMedicine = asyncHandler(async (req, res, next) => {
  // Add user to req.body if model supported it, but it doesn't and route is admin only.

  const medicine = await Medicine.create(req.body);

  res.status(201).json({
    success: true,
    data: medicine
  });
});

// @desc    Update medicine
// @route   PUT /api/v1/medicines/:id
// @access  Private/Admin
exports.updateMedicine = asyncHandler(async (req, res, next) => {
  let medicine = await Medicine.findById(req.params.id);

  if (!medicine) {
    return next(
      new ErrorResponse(`Medicine not found with id of ${req.params.id}`, 404)
    );
  }

  // Check if user is admin (Routes are protected, but good for sanity)
  if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
    return next(new ErrorResponse(`User ${req.user.id} is not authorized to update this medicine`, 401));
  }

  medicine = await Medicine.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  res.status(200).json({ success: true, data: medicine });
});

// @desc    Delete medicine
// @route   DELETE /api/v1/medicines/:id
// @access  Private/Admin
exports.deleteMedicine = asyncHandler(async (req, res, next) => {
  const medicine = await Medicine.findById(req.params.id);

  if (!medicine) {
    return next(
      new ErrorResponse(`Medicine not found with id of ${req.params.id}`, 404)
    );
  }

  if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
    return next(new ErrorResponse(`User ${req.user.id} is not authorized to delete this medicine`, 401));
  }

  await Medicine.findByIdAndDelete(req.params.id);

  res.status(200).json({ success: true, data: {} });
});

// @desc    Upload photo for medicine
// @route   PUT /api/v1/medicines/:id/photo
// @access  Private/Admin
exports.medicinePhotoUpload = asyncHandler(async (req, res, next) => {
  const medicine = await Medicine.findById(req.params.id);

  if (!medicine) {
    return next(
      new ErrorResponse(`Medicine not found with id of ${req.params.id}`, 404)
    );
  }

  if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
    return next(new ErrorResponse(`User ${req.user.id} is not authorized to update this medicine`, 401));
  }

  if (!req.files) {
    return next(new ErrorResponse(`Please upload a file`, 400));
  }

  const file = req.files.file;

  // Make sure the image is a photo
  if (!file.mimetype.startsWith('image')) {
    return next(new ErrorResponse(`Please upload an image file`, 400));
  }

  // Check file size
  if (file.size > process.env.MAX_FILE_UPLOAD) {
    return next(
      new ErrorResponse(
        `Please upload an image less than ${process.env.MAX_FILE_UPLOAD}`,
        400
      )
    );
  }

  // Create custom filename
  file.name = `photo_${medicine._id}${path.parse(file.name).ext}`;

  file.mv(`${process.env.FILE_UPLOAD_PATH}/${file.name}`, async (err) => {
    if (err) {
      console.error(err);
      return next(new ErrorResponse(`Problem with file upload`, 500));
    }

    await Medicine.findByIdAndUpdate(req.params.id, { photo: file.name });

    res.status(200).json({
      success: true,
      data: file.name
    });
  });
});

// @desc    Get medicines by category
// @route   GET /api/v1/medicines/category/:category
// @access  Public
exports.getMedicinesByCategory = asyncHandler(async (req, res, next) => {
  const { category } = req.params;
  const query = { category };

  // If search query is provided, add it to the filter
  if (req.query.name) {
    query.name = { $regex: req.query.name, $options: 'i' };
  }

  // Filter by price range
  if (req.query.price) {
    const [min, max] = req.query.price.split('-')
      .map(Number)
      .sort((a, b) => a - b);
    query.price = { $gte: min, $lte: max };
  }

  // Filter by prescription required
  if (req.query.prescriptionRequired) {
    query.prescriptionRequired = req.query.prescriptionRequired === 'true';
  }

  // Filter by in stock
  if (req.query.inStock === 'true') {
    query.stock = { $gt: 0 };
  }

  // Sorting
  let sort = {};
  if (req.query.sort) {
    const sortBy = req.query.sort.split(',');
    sortBy.forEach((item) => {
      const [field, order] = item.split(':');
      sort[field] = order === 'desc' ? -1 : 1;
    });
  } else {
    sort = { createdAt: -1 }; // Default sort by newest
  }

  // Pagination
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;
  const total = await Medicine.countDocuments(query);

  const medicines = await Medicine.find(query)
    .sort(sort)
    .skip(startIndex)
    .limit(limit);

  // Pagination result
  const pagination = {};

  if (endIndex < total) {
    pagination.next = {
      page: page + 1,
      limit
    };
  }

  if (startIndex > 0) {
    pagination.prev = {
      page: page - 1,
      limit
    };
  }

  res.status(200).json({
    success: true,
    count: medicines.length,
    pagination,
    data: medicines
  });
});

// @desc    Search medicines
// @route   GET /api/v1/medicines/search
// @access  Public
exports.searchMedicines = asyncHandler(async (req, res, next) => {
  const { q } = req.query;

  if (!q) {
    return next(new ErrorResponse('Please provide a search query', 400));
  }

  const medicines = await Medicine.find({
    $text: { $search: q }
  });

  res.status(200).json({
    success: true,
    count: medicines.length,
    data: medicines
  });
});
