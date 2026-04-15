const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    username: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    address: { type: String, default: '' },
    isAdmin: { type: Boolean, default: false },
    isVerified: { type: Boolean, default: false },
    verificationToken: { type: String },
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },
    phone: { type: String, default: '' },
    savedAddresses: [
        {
            label: { type: String, default: 'Home' }, // Home, Work, etc.
            address: { type: String, required: true }
        }
    ]
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
