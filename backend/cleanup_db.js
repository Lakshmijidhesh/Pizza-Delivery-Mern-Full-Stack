/**
 * cleanup_db.js
 * Run once before production push:
 *   node cleanup_db.js
 *
 * Deletes: all Users, all Orders
 * Keeps:   Pizzas, Inventory
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const User  = require('./models/User');
const Order = require('./models/Order');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pizzaDB';

(async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB (pizzaDB)');

    const userResult  = await User.deleteMany({});
    const orderResult = await Order.deleteMany({});

    console.log(`🗑️  Users  deleted: ${userResult.deletedCount}`);
    console.log(`🗑️  Orders deleted: ${orderResult.deletedCount}`);
    console.log('🍕  Pizzas & Inventory left untouched.');
    console.log('\n✅ Database cleaned. Ready for production!');
  } catch (err) {
    console.error('❌ Cleanup failed:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
})();
