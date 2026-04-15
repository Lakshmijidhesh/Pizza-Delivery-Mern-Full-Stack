const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    products: [
        {
            pizzaId: { type: String },
            name: { type: String },
            quantity: { type: Number, default: 1 },
            customization: {
                base: String,
                sauce: String,
                cheese: String,
                veggies: [String]
            }
        }
    ],
    amount: { type: Number, required: true },
    address: { type: Object, required: true },
    status: { type: String, default: 'Order Received' },
    paymentMethod: { type: String },
    convenienceFee: { type: Number, default: 0 },
    paymentStatus: { type: String, default: 'pending' },
    stripeSessionId: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Order', OrderSchema);
