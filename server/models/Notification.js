const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Please add a notification title'],
        trim: true,
        maxlength: [100, 'Title cannot be more than 100 characters']
    },
    message: {
        type: String,
        required: [true, 'Please add a message'],
        maxlength: [500, 'Message cannot be more than 500 characters']
    },
    scope: {
        type: String,
        enum: ['ALL', 'USERS', 'PHARMACIES', 'DELIVERY', 'ADMINS'],
        default: 'ALL'
    },
    type: {
        type: String,
        enum: ['INFO', 'ALERT', 'ANNOUNCEMENT', 'POLICY_UPDATE'],
        default: 'INFO'
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Notification', NotificationSchema);
