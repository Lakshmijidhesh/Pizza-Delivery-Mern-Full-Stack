const mongoose = require('mongoose');
const User = require('./models/User');
const dotenv = require('dotenv');

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pizzaDB';

async function verifyUser() {
    try {
        await mongoose.connect(MONGODB_URI);
        const result = await User.updateOne(
            { email: 'testuser@example.com' },
            { $set: { isVerified: true } }
        );
        console.log('Update result:', result);
        process.exit(0);
    } catch (err) {
        console.error('Error verifying user:', err);
        process.exit(1);
    }
}

verifyUser();
