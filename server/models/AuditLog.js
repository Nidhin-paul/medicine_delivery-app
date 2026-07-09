const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    action: {
        type: String,
        required: true,
        enum: ['LOGIN', 'REGISTER', 'LOGOUT', 'CREATE_ORDER', 'UPDATE_STATUS', 'DELETE_USER', 'SYSTEM_ALERT', 'ACCESS_DENIED', 'UPDATE_SETTINGS', 'VIEW_INVENTORY']
    },
    details: {
        type: String,
        required: true
    },
    ip: {
        type: String
    },
    userAgent: {
        type: String
    },
    severity: {
        type: String,
        enum: ['INFO', 'WARNING', 'CRITICAL'],
        default: 'INFO'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('AuditLog', AuditLogSchema);
