const AuditLog = require('../models/AuditLog');

const logEvent = async ({ user, action, details, ip, userAgent, severity = 'INFO' }) => {
    try {
        await AuditLog.create({
            user,
            action,
            details,
            ip,
            userAgent,
            severity
        });
    } catch (err) {
        console.error('Failed to write audit log:', err);
    }
};

module.exports = { logEvent };
