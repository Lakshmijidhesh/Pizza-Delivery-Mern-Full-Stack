const axios = require('axios');
const mongoose = require('mongoose');
const Order = require('./models/Order');
const Inventory = require('./models/Inventory');

async function runTest() {
    try {
        console.log("🚀 Starting Full System Verification Test...");

        // 1. Check Initial Inventory for Pepperoni
        await mongoose.connect('mongodb://127.0.0.1:27017/pizzaDB');
        const initialPep = await Inventory.findOne({ name: 'Pepperoni' });
        console.log(`📊 Initial Pepperoni Stock: ${initialPep ? initialPep.quantity : 'Not Found'}`);

        // 2. Simulate Order Placement
        // Note: Using a real userId from your DB
        const testOrder = {
            userId: '6618e4e9b9c9f8d9a1b2c3d4', // Dummy ID for internal test logic
            products: [
                {
                    name: 'Custom Pizza',
                    quantity: 1,
                    customization: {
                        base: 'Thin Crust',
                        sauce: 'Classic Tomato',
                        cheese: 'Mozzarella',
                        veggies: ['Onions'],
                        meats: ['Pepperoni']
                    }
                }
            ],
            amount: 450,
            address: { street: 'Main St', city: 'Kochi', state: 'Kerala' },
            paymentMethod: 'Cash on Delivery',
            paymentStatus: 'Pending'
        };

        console.log("🛒 Placing simulated custom order with Pepperoni...");
        const response = await axios.post('http://localhost:5000/api/orders', testOrder);
        console.log("✅ Order Response Status:", response.status);

        // 3. Verify Inventory Deduction
        const finalPep = await Inventory.findOne({ name: 'Pepperoni' });
        console.log(`📊 Final Pepperoni Stock: ${finalPep ? finalPep.quantity : 'Not Found'}`);

        if (initialPep && finalPep && finalPep.quantity < initialPep.quantity) {
            console.log("✨ SUCCESS: Inventory deduction verified!");
        } else {
            console.error("❌ FAILURE: Inventory not deducted.");
        }

        process.exit(0);
    } catch (err) {
        console.error("❌ Test failed:", err.message);
        process.exit(1);
    }
}

runTest();
