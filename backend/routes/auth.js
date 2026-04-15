const express = require('express');
const router = express.Router();
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { sendVerificationEmail, sendForgotPasswordEmail } = require('../utils/email');

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey123';

// 1. Register User (with Verification Email)
router.post('/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        
        let user = await User.findOne({ email });
        if (user) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const isAdmin = email.toLowerCase() === 'admin@admin.com';
        
        // Generate verification token
        const verificationToken = crypto.randomBytes(32).toString('hex');

        user = new User({
            username,
            email,
            password: hashedPassword,
            isAdmin,
            verificationToken,
            isVerified: isAdmin // Admin auto-verifies, users must check their email
        });

        await user.save();

        if (!isAdmin) {
            sendVerificationEmail(email, verificationToken).catch(err => console.error("Email error:", err));
        }

        // Emit Real-time Update
        req.app.get('io').emit('update_users', { message: 'New user registered!' });

        res.status(201).json({ 
            message: isAdmin ? 'Admin registered and verified!' : 'Registration successful! Please check your email to verify your account.', 
            user: { id: user._id, username: user.username, email: user.email, isAdmin: user.isAdmin, isVerified: user.isVerified } 
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error during registration' });
    }
});

// 2. Verify Email
router.get('/verify/:token', async (req, res) => {
    try {
        const { token } = req.params;
        const user = await User.findOne({ verificationToken: token });

        if (!user) {
            return res.status(400).json({ message: 'Invalid or expired verification token' });
        }

        user.isVerified = true;
        user.verificationToken = undefined; // Clear token
        await user.save();

        res.status(200).json({ message: 'Email verified successfully! You can now log in.' });
    } catch (error) {
        res.status(500).json({ message: 'Verification failed' });
    }
});

// 3. Login User (with Verification Check)
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        if (!user.isVerified) {
            return res.status(403).json({ message: 'Please verify your email address before logging in.' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });

        res.status(200).json({ 
            message: 'User logged in successfully!', 
            token,
            user: { id: user._id, username: user.username, email: user.email, isAdmin: user.isAdmin }
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// 4. Forgot Password
router.post('/forgot-password', async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ email });

        if (!user) {
            // Dev tip: Don't confirm if user doesn't exist for security, but for this project we'll be clear
            return res.status(404).json({ message: 'User with this email does not exist.' });
        }

        const resetToken = crypto.randomBytes(32).toString('hex');
        user.resetPasswordToken = resetToken;
        user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
        await user.save();

        await sendForgotPasswordEmail(email, resetToken);

        res.status(200).json({ message: 'Password reset link sent to your email.' });
    } catch (error) {
        res.status(500).json({ message: 'Error sending reset email' });
    }
});

// 5. Reset Password
router.post('/reset-password/:token', async (req, res) => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        const user = await User.findOne({
            resetPasswordToken: token,
            resetPasswordExpires: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({ message: 'Invalid or expired password reset token' });
        }

        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(password, salt);
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
        await user.save();

        res.status(200).json({ message: 'Password has been reset successfully. You can now log in.' });
    } catch (error) {
        res.status(500).json({ message: 'Error resetting password' });
    }
});

// 6. Get Current User Profile
router.get('/me', async (req, res) => {
    try {
        // In a real app, verifyToken middleware would populate req.user
        // For now, we'll use a query param or header for simplicity in this demo
        const userId = req.headers['user-id']; 
        if (!userId) return res.status(401).json({ message: 'Not authorized' });

        const user = await User.findById(userId).select('-password');
        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching profile' });
    }
});

// 7. Update User Profile
router.put('/update-profile', async (req, res) => {
    try {
        const userId = req.headers['user-id'];
        const { username, phone, savedAddresses } = req.body;

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { username, phone, savedAddresses },
            { new: true }
        ).select('-password');

        res.status(200).json(updatedUser);
    } catch (error) {
        res.status(500).json({ message: 'Error updating profile' });
    }
});

// 8. Admin: Get Total User Count
router.get('/count', async (req, res) => {
    try {
        const count = await User.countDocuments();
        res.status(200).json({ count });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching user count' });
    }
});

module.exports = router;
