// @desc    Get Super Admin Dashboard Stats
// @route   GET /api/v1/users/superadmin/stats
// @access  Private/SuperAdmin
const User = require('../models/User');
const Order = require('../models/Order');
const AuditLog = require('../models/AuditLog');
const asyncHandler = require('../middleware/async');

exports.getSuperAdminStats = asyncHandler(async (req, res, next) => {
    // 1. Total Pharmacies (role: 'admin')
    const totalPharmacies = await User.countDocuments({ role: 'admin' });

    // 2. Total Users (role: 'user')
    const totalUsers = await User.countDocuments({ role: 'user' });

    // 3. Total Delivery Agents (role: 'delivery')
    const totalDeliveryAgents = await User.countDocuments({ role: 'delivery' });

    // 4. Total Transactions & Revenue
    // Aggregate all orders to sum up totalPrice
    const revenueAggregation = await Order.aggregate([
        {
            $group: {
                _id: null,
                totalRevenue: { $sum: '$totalPrice' },
                count: { $sum: 1 }
            }
        }
    ]);
    const totalRevenue = revenueAggregation.length > 0 ? revenueAggregation[0].totalRevenue : 0;
    const totalTransactions = revenueAggregation.length > 0 ? revenueAggregation[0].count : 0; // Total count of orders

    // 5. Orders Overview (Status Distribution)
    const statusAggregation = await Order.aggregate([
        {
            $group: {
                _id: '$status',
                count: { $sum: 1 }
            }
        }
    ]);

    // Map status aggregation to desired format [ { name, value, color } ]
    // Define colors for common statuses
    const statusColors = {
        'pending': '#3b82f6', // blue
        'processing': '#8b5cf6', // purple
        'shipped': '#f59e0b', // orange
        'delivered': '#10b981', // green
        'cancelled': '#ef4444', // red
    };

    const ordersOverview = statusAggregation.map(s => ({
        name: s._id.charAt(0).toUpperCase() + s._id.slice(1),
        value: s.count,
        color: statusColors[s._id.toLowerCase()] || '#94a3b8' // default gray
    }));

    // 6. Recent Transactions (Latest 5 orders)
    const recentOrders = await Order.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('user', 'name email');

    const recentTransactions = recentOrders.map(order => ({
        id: order._id.toString().slice(-6).toUpperCase(), // Short ID
        user: order.user ? order.user.name : (order.shippingAddress ? order.shippingAddress.fullName : 'Guest'),
        amount: order.totalPrice,
        status: order.status.charAt(0).toUpperCase() + order.status.slice(1)
    }));

    // 7. Revenue Analytics (Monthly for current year)
    const currentYear = new Date().getFullYear();
    const monthlyRevenue = await Order.aggregate([
        {
            $match: {
                createdAt: {
                    $gte: new Date(`${currentYear}-01-01`),
                    $lte: new Date(`${currentYear}-12-31`)
                }
            }
        },
        {
            $group: {
                _id: { $month: "$createdAt" },
                total: { $sum: "$totalPrice" }
            }
        },
        { $sort: { _id: 1 } }
    ]);

    // Fill in missing months
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const revenueData = monthNames.map((name, index) => {
        const monthData = monthlyRevenue.find(m => m._id === index + 1);
        return {
            name,
            value: monthData ? monthData.total : 0
        };
    });

    // 8. Best Performing Pharmacies (Mock logic or real if pharmacies are linked to orders)
    // Currently orders aren't linked to specific pharmacies in the schema shown previously (single vendor system implied?)
    // If it's single vendor, we can just list top spending users or similar.
    // However, user renamed 'Admin' to 'Pharmacies', implying multi-vendor intent or just renaming.
    // I'll list top spending users for now as a proxy, or mock it if strictly pharmacies needed.
    // Let's list top 5 users by spend for "Best Performing" table strictly to be functional using real DB data.
    const topSpenders = await Order.aggregate([
        {
            $group: {
                _id: "$user",
                totalSpent: { $sum: "$totalPrice" },
                orderCount: { $sum: 1 }
            }
        },
        { $sort: { totalSpent: -1 } },
        { $limit: 4 }
    ]);

    // We need to populate user names for these IDs
    const topPharmacies = await Promise.all(topSpenders.map(async (spender) => {
        if (!spender._id) return { name: 'Guest User', orders: spender.orderCount, revenue: spender.totalSpent, trend: 'stable' };

        const user = await User.findById(spender._id);
        return {
            name: user ? user.name : 'Unknown User',
            orders: spender.orderCount,
            revenue: spender.totalSpent,
            trend: 'up' // static for now
        };
    }));


    res.status(200).json({
        success: true,
        data: {
            totalPharmacies,
            totalUsers,
            totalDeliveryAgents,
            totalRevenue,
            totalTransactions,
            ordersOverview,
            recentTransactions,
            revenueData,
            topPharmacies
        }
    });
});

// @desc    Get Audit Logs for Security
// @route   GET /api/v1/superadmin/audit-logs
// @access  Private/SuperAdmin
exports.getAuditLogs = asyncHandler(async (req, res, next) => {
    const logs = await AuditLog.find()
        .populate('user', 'name email role')
        .sort('-createdAt')
        .limit(100);

    res.status(200).json({
        success: true,
        count: logs.length,
        data: logs
    });
});

// @desc    Create a new system notification
// @route   POST /api/v1/superadmin/notifications
// @access  Private/SuperAdmin
exports.createNotification = asyncHandler(async (req, res, next) => {
    const { title, message, scope, type } = req.body;

    // Use the Notification model
    const notification = await require('../models/Notification').create({
        title,
        message,
        scope,
        type,
        createdBy: req.user.id
    });

    // Determine the action log details based on scope
    const scopeMap = {
        'ALL': 'all users',
        'USERS': 'all customers',
        'PHARMACIES': 'all pharmacies',
        'DELIVERY': 'all delivery agents',
        'ADMINS': 'all admins'
    };

    // Log the event
    await require('../utils/logger').logEvent({
        user: req.user.id,
        action: 'SYSTEM_ALERT',
        details: `Sent ${type} to ${scopeMap[scope] || scope}: "${title}"`,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        severity: 'INFO'
    });

    // Broadcast notification via Socket.IO
    const io = req.app.get('socketio');
    if (io) {
        const emitNotification = (room) => {
            io.to(room).emit('new_system_alert', notification);
        };

        switch (scope) {
            case 'ALL':
                emitNotification('all_users');
                break;
            case 'USERS':
                emitNotification('role:user');
                break;
            case 'PHARMACIES':
                emitNotification('role:admin');
                break;
            case 'DELIVERY':
                emitNotification('role:delivery');
                break;
            case 'ADMINS':
                emitNotification('role:superadmin');
                emitNotification('role:admin');
                break;
            default:
                break;
        }
    }

    res.status(201).json({
        success: true,
        data: notification
    });
});

// @desc    Get all system notifications
// @route   GET /api/v1/superadmin/notifications
// @access  Private/SuperAdmin
exports.getNotifications = asyncHandler(async (req, res, next) => {
    const notifications = await require('../models/Notification').find()
        .sort('-createdAt')
        .populate('createdBy', 'name');

    res.status(200).json({
        success: true,
        count: notifications.length,
        data: notifications
    });
});

// @desc    Delete a notification
// @route   DELETE /api/v1/superadmin/notifications/:id
// @access  Private/SuperAdmin
exports.deleteNotification = asyncHandler(async (req, res, next) => {
    const Notification = require('../models/Notification');

    // Find notification first
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
        return res.status(404).json({ success: false, error: 'Notification not found' });
    }

    const scope = notification.scope;
    const notificationId = notification._id;

    await notification.deleteOne();

    // Broadcast deletion via Socket.IO
    const io = req.app.get('socketio');
    if (io) {
        const emitDeleteNotification = (room) => {
            io.to(room).emit('delete_system_alert', { id: notificationId });
        };

        switch (scope) {
            case 'ALL':
                emitDeleteNotification('all_users');
                break;
            case 'USERS':
                emitDeleteNotification('role:user');
                break;
            case 'PHARMACIES':
                emitDeleteNotification('role:admin');
                break;
            case 'DELIVERY':
                emitDeleteNotification('role:delivery');
                break;
            case 'ADMINS':
                emitDeleteNotification('role:superadmin');
                emitDeleteNotification('role:admin');
                break;
            default:
                break;
        }
    }

    res.status(200).json({
        success: true,
        data: {}
    });
});
