const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Inventory = require('../models/Inventory');
const User = require('../models/User');
const { sendLowStockEmail } = require('../utils/email');

// Create new order
router.post('/', async (req, res) => {
    try {
        const { userId, products, amount, address, paymentMethod, convenienceFee, paymentStatus } = req.body;
        
        const newOrder = new Order({
            userId,
            products,
            amount,
            address,
            paymentMethod,
            convenienceFee,
            paymentStatus
        });

        const savedOrder = await newOrder.save();

        // --- INVENTORY DEDUCTION LOGIC ---
        try {
            const itemsToDeduct = {};

            for (const product of products) {
                let quantity = product.quantity || 1;
                if (product.customization && product.customization.base) {
                    // Custom pizza deductions
                    itemsToDeduct[product.customization.base] = (itemsToDeduct[product.customization.base] || 0) + quantity;
                    itemsToDeduct[product.customization.sauce] = (itemsToDeduct[product.customization.sauce] || 0) + quantity;
                    itemsToDeduct[product.customization.cheese] = (itemsToDeduct[product.customization.cheese] || 0) + quantity;
                    if (product.customization.veggies) {
                        for (const veggie of product.customization.veggies) {
                            itemsToDeduct[veggie] = (itemsToDeduct[veggie] || 0) + quantity;
                        }
                    }
                    if (product.customization.meats) {
                        for (const meat of product.customization.meats) {
                            itemsToDeduct[meat] = (itemsToDeduct[meat] || 0) + quantity;
                        }
                    }
                } else {
                    // Pre-built pizza specific deductions
                    const prebuiltIngredients = {
                        'Margherita': ['Hand Tossed', 'Classic Tomato', 'Mozzarella'],
                        'Pepperoni': ['Hand Tossed', 'Classic Tomato', 'Mozzarella', 'Pepperoni'],
                        'BBQ Chicken': ['Hand Tossed', 'Classic Tomato', 'Mozzarella', 'Grilled Chicken'],
                        'Veggie Supreme': ['Hand Tossed', 'Classic Tomato', 'Mozzarella', 'Onions', 'Capsicum']
                    };

                    const ingredients = prebuiltIngredients[product.name] || ['Hand Tossed', 'Classic Tomato', 'Mozzarella'];
                    for (const ingredient of ingredients) {
                        itemsToDeduct[ingredient] = (itemsToDeduct[ingredient] || 0) + quantity;
                    }
                }
            }

            const lowStockItems = [];

            for (const [itemName, deductionQty] of Object.entries(itemsToDeduct)) {
                if (!itemName) continue;
                
                const inventoryItem = await Inventory.findOne({ name: itemName });
                if (inventoryItem) {
                    inventoryItem.quantity -= deductionQty;
                    await inventoryItem.save();

                    if (inventoryItem.quantity <= inventoryItem.threshold) {
                        lowStockItems.push(inventoryItem);
                    }
                }
            }

            // Trigger low stock email if any items are below threshold
            if (lowStockItems.length > 0) {
                const admins = await User.find({ isAdmin: true });
                for (const admin of admins) {
                    if (admin.email) {
                        sendLowStockEmail(admin.email, lowStockItems).catch(err => console.error("Email send error:", err));
                    }
                }
            }
        } catch (inventoryError) {
            console.error("❌ Inventory deduction error:", inventoryError);
            // Don't modify the order response if inventory logic fails
        }
        // ---------------------------------

        console.log(`✅ Order ${savedOrder._id} processed and inventory updated.`);
        
        // Emit Real-time Update
        req.app.get('io').emit('update_orders', { message: 'New order received!', order: savedOrder });
        req.app.get('io').emit('update_inventory', { message: 'Inventory deducted' });
        
        res.status(201).json({ message: 'Order placed successfully!', order: savedOrder });
    } catch (error) {
        console.error("Order creation error:", error);
        res.status(500).json({ message: 'Failed to place order' });
    }
});

// Admin: Get all orders
router.get('/', async (req, res) => {
    try {
        const orders = await Order.find({}).populate('userId', 'username email').sort({ createdAt: -1 });
        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch all orders' });
    }
});

// Get user orders (MOVE BELOW THE SPECIFIC ADMIN ROOT)
router.get('/:userId', async (req, res) => {
    try {
        const orders = await Order.find({ userId: req.params.userId }).sort({ createdAt: -1 });
        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch orders' });
    }
});

// Admin: Update order status
router.put('/:id', async (req, res) => {
    try {
        const { status } = req.body;
        const updatedOrder = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
        
        // Emit Real-time Update
        req.app.get('io').emit('update_orders', { message: 'Order status updated', order: updatedOrder });
        
        res.status(200).json(updatedOrder);
    } catch (error) {
        res.status(500).json({ message: 'Failed to update order' });
    }
});

module.exports = router;
