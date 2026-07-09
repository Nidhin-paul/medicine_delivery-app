const Order = require('../models/Order');

const Medicine = require('../models/Medicine');
const User = require('../models/User');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');
const path = require('path');

// @desc    Get all orders
// @route   GET /api/v1/orders
// @access  Private/Admin
exports.getOrders = asyncHandler(async (req, res, next) => {
  const orders = await Order.find().populate('user', 'name email').sort('-createdAt');

  res.status(200).json({
    success: true,
    count: orders.length,
    data: orders
  });
});

// @desc    Get single order
// @route   GET /api/v1/orders/:id
// @access  Private
exports.getOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');

  if (!order) {
    return next(
      new ErrorResponse(`No order found with the id of ${req.params.id}`, 404)
    );
  }

  // Make sure user is order owner or admin
  if (order.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(
      new ErrorResponse(
        `User ${req.user.id} is not authorized to view this order`,
        401
      )
    );
  }

  res.status(200).json({
    success: true,
    data: order
  });
});

// @desc    Get orders for logged in user
// @route   GET /api/v1/orders/myorders
// @access  Private
exports.getMyOrders = asyncHandler(async (req, res, next) => {
  const orders = await Order.find({ user: req.user.id });

  res.status(200).json({
    success: true,
    count: orders.length,
    data: orders
  });
});

// @desc    Create new order
// @route   POST /api/v1/orders
// @access  Private
exports.createOrder = asyncHandler(async (req, res, next) => {
  const {
    orderItems,
    shippingAddress,
    paymentMethod,
    prescription,
    prescriptionApproved
  } = req.body;

  if (orderItems && orderItems.length === 0) {
    return next(new ErrorResponse('No order items', 400));
  }

  // Check if all items exist and are in stock
  for (const item of orderItems) {
    const medicine = await Medicine.findById(item.medicine);

    if (!medicine) {
      return next(
        new ErrorResponse(`Medicine not found with ID: ${item.medicine}`, 404)
      );
    }

    if (medicine.stock < item.quantity) {
      return next(
        new ErrorResponse(
          `Not enough stock for ${medicine.name}. Only ${medicine.stock} available`,
          400
        )
      );
    }
  }

  // Calculate prices
  const items = await Promise.all(
    orderItems.map(async (item) => {
      const medicine = await Medicine.findById(item.medicine);
      return {
        name: medicine.name,
        quantity: item.quantity,
        image: medicine.image,
        price: medicine.price,
        medicine: item.medicine,
        totalPrice: medicine.price * item.quantity
      };
    })
  );

  // Calculate total price
  const itemsPrice = items.reduce((acc, item) => acc + item.totalPrice, 0);
  const taxPrice = Number((itemsPrice * 0.05).toFixed(2)); // 5% tax
  const shippingPrice = itemsPrice > 100 ? 0 : 10; // Free shipping over $100
  const totalPrice = itemsPrice + taxPrice + shippingPrice;

  // Create order
  const order = new Order({
    user: req.user.id,
    orderItems: items,
    shippingAddress,
    paymentMethod,
    itemsPrice,
    taxPrice,
    shippingPrice,
    totalPrice,
    prescription,
    prescriptionApproved: req.user.role === 'admin' ? prescriptionApproved : false
  });

  // Payment Handling
  const user = await User.findById(req.user.id);
  const cashbackAmount = totalPrice * 0.05; // 5% Cashback

  if (paymentMethod === 'Wallet') {
    if (user.wallet.balance < totalPrice) {
      return next(new ErrorResponse('Insufficient wallet balance', 400));
    }

    // Deduct from wallet
    user.wallet.balance -= totalPrice;
    user.wallet.transactions.push({
      amount: -totalPrice,
      type: 'debit',
      description: `Payment for Order`
    });

    order.isPaid = true;
    order.paidAt = Date.now();
  }

  // Handle Saved Cards
  if (req.body.saveCard && req.body.cardDetails) {
    // Simple duplicate check
    const cardExists = user.savedCards.some(c => c.last4 === req.body.cardDetails.last4);
    if (!cardExists) {
      user.savedCards.push(req.body.cardDetails);
    }
  }

  // Credit Cashback (Instant gratification for demo)
  user.wallet.balance = (user.wallet.balance || 0) + cashbackAmount;
  user.wallet.transactions.push({
    amount: cashbackAmount,
    type: 'credit',
    description: `Cashback for Order` // using ID later would be better but order not saved yet
  });

  await user.save();
  const createdOrder = await order.save();

  // Update stock
  for (const item of orderItems) {
    const medicine = await Medicine.findById(item.medicine);
    medicine.stock -= item.quantity;
    await medicine.save();
  }

  // Populate user details for real-time display
  await createdOrder.populate('user', 'name email');

  // Emit event to admin
  const io = req.app.get('socketio');
  if (io) {
    io.to('admin').emit('new_order', createdOrder);
  }

  res.status(201).json({
    success: true,
    data: createdOrder
  });
});

// ... (omitted)

// @desc    Update order status
// @desc    Update order to paid
// @route   PUT /api/v1/orders/:id/pay
// @access  Private
exports.updateOrderToPaid = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(
      new ErrorResponse(`No order found with the id of ${req.params.id}`, 404)
    );
  }

  // Make sure user is order owner or admin
  if (order.user.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(
      new ErrorResponse(
        `User ${req.user.id} is not authorized to update this order`,
        401
      )
    );
  }

  order.isPaid = true;
  order.paidAt = Date.now();
  order.paymentResult = {
    id: req.body.id,
    status: req.body.status,
    update_time: req.body.update_time,
    email_address: req.body.payer.email_address
  };

  const updatedOrder = await order.save();

  res.status(200).json({
    success: true,
    data: updatedOrder
  });
});

// @desc    Update order to delivered
// @route   PUT /api/v1/orders/:id/deliver
// @access  Private/Admin
exports.updateOrderToDelivered = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(
      new ErrorResponse(`No order found with the id of ${req.params.id}`, 404)
    );
  }

  order.isDelivered = true;
  order.deliveredAt = Date.now();
  order.deliveredBy = req.user.id;

  const updatedOrder = await order.save();

  res.status(200).json({
    success: true,
    data: updatedOrder
  });
});

// @desc    Update order status
// @route   PUT /api/v1/orders/:id/status
// @access  Private/Admin
exports.updateOrderStatus = asyncHandler(async (req, res, next) => {
  const { status } = req.body;
  const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

  if (!validStatuses.includes(status)) {
    return next(
      new ErrorResponse(
        `Invalid status. Valid statuses are: ${validStatuses.join(', ')}`,
        400
      )
    );
  }

  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(
      new ErrorResponse(`No order found with the id of ${req.params.id}`, 404)
    );
  }

  // If order is being cancelled, return items to stock
  if (status === 'cancelled' && order.status !== 'cancelled') {
    for (const item of order.orderItems) {
      const medicine = await Medicine.findById(item.medicine);
      medicine.stock += item.quantity;
      await medicine.save();
    }
  }

  order.status = status;

  // If order is marked as delivered, update deliveredAt
  if (status === 'delivered' && !order.isDelivered) {
    order.isDelivered = true;
    order.deliveredAt = Date.now();
    order.deliveredBy = req.user.id;
  }

  const updatedOrder = await order.save();

  // Emit event to admin and user (if tracking)
  const io = req.app.get('socketio');
  if (io) {
    io.to('admin').emit('order_updated', updatedOrder);
    // Notify the user specifically
    io.to(order.user.toString()).emit('order_updated', updatedOrder);
  }

  res.status(200).json({
    success: true,
    data: updatedOrder
  });
});

// @desc    Upload prescription for order
// @route   PUT /api/v1/orders/:id/prescription
// @access  Private
exports.uploadPrescription = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(
      new ErrorResponse(`No order found with the id of ${req.params.id}`, 404)
    );
  }

  // Make sure user is order owner or admin
  if (order.user.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(
      new ErrorResponse(
        `User ${req.user.id} is not authorized to update this order`,
        401
      )
    );
  }

  if (!req.files) {
    return next(new ErrorResponse(`Please upload a file`, 400));
  }

  const file = req.files.file;

  // Make sure the file is an image or PDF
  if (!file.mimetype.startsWith('image') && file.mimetype !== 'application/pdf') {
    return next(new ErrorResponse(`Please upload an image or PDF file`, 400));
  }

  // Check file size (max 2MB)
  const maxSize = 2 * 1024 * 1024; // 2MB
  if (file.size > maxSize) {
    return next(
      new ErrorResponse(`Please upload an image or PDF less than 2MB`, 400)
    );
  }

  // Create custom filename
  file.name = `prescription_${order._id}${path.parse(file.name).ext}`;
  const uploadPath = path.join(process.env.FILE_UPLOAD_PATH, 'prescriptions', file.name);

  file.mv(uploadPath, async (err) => {
    if (err) {
      console.error(err);
      return next(new ErrorResponse(`Problem with file upload`, 500));
    }

    order.prescription = `/uploads/prescriptions/${file.name}`;
    order.prescriptionApproved = false; // Reset approval status when new prescription is uploaded

    await order.save();

    res.status(200).json({
      success: true,
      data: order.prescription
    });
  });
});

// @desc    Approve prescription
// @route   PUT /api/v1/orders/:id/approve-prescription
// @access  Private/Admin
exports.approvePrescription = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(
      new ErrorResponse(`No order found with the id of ${req.params.id}`, 404)
    );
  }

  if (!order.prescription) {
    return next(
      new ErrorResponse('No prescription found for this order', 400)
    );
  }

  order.prescriptionApproved = true;
  await order.save();

  res.status(200).json({
    success: true,
    data: order
  });
});

// @desc    Get monthly orders for admin dashboard
// @route   GET /api/v1/orders/monthly-orders
// @access  Private/Admin
exports.getMonthlyOrders = asyncHandler(async (req, res, next) => {
  const date = new Date();
  const lastYear = new Date(date.setFullYear(date.getFullYear() - 1));

  const data = await Order.aggregate([
    { $match: { createdAt: { $gte: lastYear } } },
    {
      $project: {
        month: { $month: "$createdAt" },
        sales: "$totalPrice",
      },
    },
    {
      $group: {
        _id: "$month",
        total: { $sum: "$sales" },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  res.status(200).json({
    success: true,
    data
  });
});

// @desc    Get order statistics
// @route   GET /api/v1/orders/stats
// @access  Private/Admin
exports.getOrderStats = asyncHandler(async (req, res, next) => {
  const stats = await Order.aggregate([
    {
      $group: {
        _id: null,
        numOrders: { $sum: 1 },
        totalSales: { $sum: "$totalPrice" },
        avgOrderValue: { $avg: "$totalPrice" },
        minOrder: { $min: "$totalPrice" },
        maxOrder: { $max: "$totalPrice" },
        pending: {
          $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
        },
        processing: {
          $sum: { $cond: [{ $eq: ["$status", "processing"] }, 1, 0] },
        },
        shipped: {
          $sum: { $cond: [{ $eq: ["$status", "shipped"] }, 1, 0] },
        },
        delivered: {
          $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] },
        },
        cancelled: {
          $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] },
        },
      },
    },
  ]);

  res.status(200).json({
    success: true,
    data: stats[0] || {}
  });
});

// @desc    Update order
// @route   PUT /api/v1/orders/:id
// @access  Private/Admin
exports.updateOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!order) {
    return next(new ErrorResponse('Order not found', 404));
  }
  res.status(200).json({ success: true, data: order });
});

// @desc    Delete order
// @route   DELETE /api/v1/orders/:id
// @access  Private/Admin
exports.deleteOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findByIdAndDelete(req.params.id);
  if (!order) {
    return next(new ErrorResponse('Order not found', 404));
  }
  res.status(200).json({ success: true, message: 'Order deleted' });
});

// @desc    Cancel order
// @route   PUT /api/v1/orders/:id/cancel
// @access  Private
exports.cancelOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(
      new ErrorResponse(`No order found with the id of ${req.params.id}`, 404)
    );
  }

  // Make sure user is order owner or admin
  if (order.user.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(
      new ErrorResponse(
        `User ${req.user.id} is not authorized to cancel this order`,
        401
      )
    );
  }

  if (order.status !== 'pending') {
    return next(
      new ErrorResponse(
        `Order cannot be cancelled. Current status: ${order.status}`,
        400
      )
    );
  }

  // If order is being cancelled, return items to stock
  for (const item of order.orderItems) {
    const medicine = await Medicine.findById(item.medicine);
    if (medicine) {
      medicine.stock += item.quantity;
      await medicine.save();
    }
  }

  order.status = 'cancelled';
  await order.save();

  // Refund to Wallet if paid
  if (order.isPaid) {
    const user = await User.findById(order.user);
    user.wallet.balance += order.totalPrice;
    user.wallet.transactions.push({
      amount: order.totalPrice,
      type: 'credit',
      description: `Refund for Cancelled Order #${order._id}`
    });
    await user.save();
  }

  // Socket.io Emit
  const io = req.app.get('socketio');
  if (io) {
    // Populate user to ensure consistent data structure for frontend
    await order.populate('user', 'name email');
    io.to('admin').emit('order_updated', order);
    io.to(order.user._id.toString()).emit('order_updated', order);
  }

  res.status(200).json({
    success: true,
    data: order
  });
});
