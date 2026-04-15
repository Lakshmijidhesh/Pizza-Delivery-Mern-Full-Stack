const mongoose = require('mongoose');
const Pizza = require('./models/Pizza');
const Inventory = require('./models/Inventory');
const User = require('./models/User');
const bcrypt = require('bcryptjs');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pizzaDB';

const mockPizzas = [
  { name: 'Margherita', price: 300, description: 'Classic cheese and tomato with fresh basil', imageUrl: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=500&q=80' },
  { name: 'Pepperoni', price: 450, description: 'Spicy pepperoni with premium mozzarella cheese', imageUrl: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=500&q=80' },
  { name: 'BBQ Chicken', price: 500, description: 'Grilled chicken, BBQ sauce, jalapeños and red onions', imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80' },
  { name: 'Veggie Supreme', price: 350, description: 'Bell peppers, olives, mushrooms, and sweetcorn', imageUrl: 'https://images.unsplash.com/photo-1576458088443-04a19bb13da6?w=500&q=80' },
];

const seedDB = async () => {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB');
        
        await Pizza.deleteMany({});
        console.log('Old pizzas removed');
        await Pizza.insertMany(mockPizzas);
        console.log('Database seeded with mock pizzas!');

        await Inventory.deleteMany({});
        console.log('Old inventory removed');

        const initialInventory = [
            { name: 'Thin Crust', category: 'base', quantity: 100 },
            { name: 'Hand Tossed', category: 'base', quantity: 10 },    // Low stock!
            { name: 'Cheese Burst', category: 'base', quantity: 50 },
            { name: 'Pan Pizza', category: 'base', quantity: 60 },
            { name: 'Gluten Free', category: 'base', quantity: 30 },
            { name: 'Classic Tomato', category: 'sauce', quantity: 200, unit: 'liters' },
            { name: 'Spicy Marinara', category: 'sauce', quantity: 80, unit: 'liters' },
            { name: 'Mozzarella', category: 'cheese', quantity: 15 },   // Low stock!
            { name: 'Parmesan', category: 'cheese', quantity: 40 },
            { name: 'Vegan Cheese', category: 'cheese', quantity: 25 },
            { name: 'Onions', category: 'veggie', quantity: 120, unit: 'kg' },
            { name: 'Capsicum', category: 'veggie', quantity: 90, unit: 'kg' },
            { name: 'Olives', category: 'veggie', quantity: 45, unit: 'kg' },
            { name: 'Jalapenos', category: 'veggie', quantity: 18, unit: 'kg' }, // Low stock!
            { name: 'Pepperoni', category: 'meat', quantity: 60, unit: 'kg' },
            { name: 'Grilled Chicken', category: 'meat', quantity: 45, unit: 'kg' },
            { name: 'Bacon bits', category: 'meat', quantity: 30, unit: 'kg' }
        ];

        await Inventory.insertMany(initialInventory);
        console.log('Database seeded with initial inventory!');
        
        // --- SEED ADMIN USER ---
        const adminEmail = 'admin@admin.com';
        const existingAdmin = await User.findOne({ email: adminEmail });
        if (!existingAdmin) {
            const salt = await bcrypt.genSalt(10);
            const hashedAdminPassword = await bcrypt.hash('admin123', salt);
            const adminUser = new User({
                username: 'Global Admin',
                email: adminEmail,
                password: hashedAdminPassword,
                isAdmin: true,
                isVerified: true
            });
            await adminUser.save();
            console.log('✅ Default Admin created: admin@admin.com / admin123');
        } else {
            console.log('Admin user already exists');
        }
        // -----------------------
        
        mongoose.disconnect();
        console.log('Disconnected properly');
    } catch (err) {
        console.error('Seeding error:', err);
    }
};

seedDB();
