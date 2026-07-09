const mongoose = require('mongoose');

const SettingsSchema = new mongoose.Schema({
    paymentGateways: {
        stripe: {
            enabled: {
                type: Boolean,
                default: true
            },
            apiKey: {
                type: String,
                default: ''
            }
        },
        paypal: {
            enabled: {
                type: Boolean,
                default: false
            },
            clientId: {
                type: String,
                default: ''
            }
        }
    },
    maintenanceMode: {
        type: Boolean,
        default: false
    },
    notifications: {
        emailAlerts: {
            type: Boolean,
            default: true
        }
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Create a singleton-like behavior or ensuring only one document exists usually happens in controller
// But here we just define the schema.

module.exports = mongoose.model('Settings', SettingsSchema);
