const mongoose = require('mongoose');

const InventorySchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true },
    category: { type: String, required: true, enum: ['base', 'sauce', 'cheese', 'veggie', 'meat', 'other'] },
    quantity: { type: Number, required: true, default: 0 },
    threshold: { type: Number, default: 20 },
    unit: { type: String, default: 'units' }
}, { timestamps: true });

module.exports = mongoose.model('Inventory', InventorySchema);
