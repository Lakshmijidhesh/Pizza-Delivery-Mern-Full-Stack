const nodemailer = require('nodemailer');

// Utility to send emails
const sendEmail = async ({ to, subject, text, html }) => {
    try {
        const transporter = nodemailer.createTransport({
            service: process.env.EMAIL_SERVICE || undefined,
            host: process.env.EMAIL_HOST || 'smtp.gmail.com',
            port: process.env.EMAIL_PORT || 587,
            secure: false,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            },
            tls: {
                rejectUnauthorized: false
            }
        });

        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            console.warn('⚠️ EMAIL_USER or EMAIL_PASS not set in .env. Email will likely fail.');
        }

        const mailOptions = {
            from: `"Slice Pizza" <${process.env.EMAIL_USER || 'test@example.com'}>`,
            to,
            subject,
            text,
            html
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent: ' + info.response);
        return { success: true, info };
    } catch (error) {
        console.error('Error sending email:', error);
        return { success: false, error };
    }
};

const sendVerificationEmail = async (userEmail, token) => {
    const url = `${process.env.CLIENT_URL || 'http://localhost:5173'}/verify/${token}`;
    const subject = '🍕 Verify your Pizza Slice account';
    
    const html = `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; border: 1px solid #eee;">
            <h2 style="color: #ff3333;">Welcome to Slice!</h2>
            <p>Thank you for joining our pizza family. Please click the button below to verify your email address and get started on your first order.</p>
            <div style="text-align: center; margin: 30px 0;">
                <a href="${url}" style="background-color: #ff3333; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Verify Email Address</a>
            </div>
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #888;">${url}</p>
            <hr />
            <p style="font-size: 12px; color: #888;">This link will expire in 24 hours. If you did not sign up for an account, please ignore this email.</p>
        </div>
    `;

    return await sendEmail({ to: userEmail, subject, html });
};

const sendForgotPasswordEmail = async (userEmail, token) => {
    const url = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password/${token}`;
    const subject = '🔐 Password Reset Request - Slice Pizza';
    
    const html = `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; border: 1px solid #eee;">
            <h2 style="color: #ff3333;">Reset Your Password</h2>
            <p>We received a request to reset your password. No problem! Click the button below to choose a new one.</p>
            <div style="text-align: center; margin: 30px 0;">
                <a href="${url}" style="background-color: #333; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Reset Password</a>
            </div>
            <p>This link is valid for 1 hour. If you didn't request a reset, you can safely ignore this email.</p>
            <hr />
            <p style="font-size: 12px; color: #888;">Please do not share this link with anyone for your account security.</p>
        </div>
    `;

    return await sendEmail({ to: userEmail, subject, html });
};

const sendLowStockEmail = async (adminEmail, items) => {
    const subject = '⚠️ Urgent: Low Inventory Alert - Pizza Delivery App';
    
    let itemsListHtml = items.map(item => 
        `<li><strong>${item.name}</strong> (${item.category}): Only ${item.quantity} ${item.unit} left (Threshold: ${item.threshold})</li>`
    ).join('');

    const html = `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
            <h2 style="color: #ff4d4f;">Low Inventory Alert!</h2>
            <p>Admin,</p>
            <p>The following inventory item(s) have fallen below their recommended threshold levels:</p>
            <ul>
                ${itemsListHtml}
            </ul>
            <p>Please log in to the admin dashboard to manually replenish the stock as soon as possible to avoid order disruptions.</p>
            <hr />
            <p style="font-size: 12px; color: #888;">This is an automated message from your Pizza Delivery System.</p>
        </div>
    `;

    return await sendEmail({ to: adminEmail, subject, html });
};

module.exports = {
    sendEmail,
    sendVerificationEmail,
    sendForgotPasswordEmail,
    sendLowStockEmail
};
