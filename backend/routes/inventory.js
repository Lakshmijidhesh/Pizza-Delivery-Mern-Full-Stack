const express = require('express');
const router = express.Router();
const Inventory = require('../models/Inventory');

// 1. Get all inventory items
router.get('/', async (req, res) => {
    try {
        const items = await Inventory.find().sort({ category: 1, name: 1 });
        res.status(200).json(items);
    } catch (err) {
        res.status(500).json({ message: 'Error fetching inventory', error: err.message });
    }
});

// 2. Add a new inventory item (Admin only in real scenario)
router.post('/', async (req, res) => {
    try {
        const { name, category, quantity, threshold, unit } = req.body;
        const newItem = new Inventory({ name, category, quantity, threshold, unit });
        const savedItem = await newItem.save();
        res.status(201).json(savedItem);
    } catch (err) {
        res.status(500).json({ message: 'Error adding inventory item', error: err.message });
    }
});

// 3. Update inventory item quantity/details
router.put('/:id', async (req, res) => {
    try {
        const updatedItem = await Inventory.findByIdAndUpdate(
            req.params.id,
            { $set: req.body },
            { new: true }
        );
        
        // Emit Real-time Update
        req.app.get('io').emit('update_inventory', { message: 'Inventory item updated', item: updatedItem });
        
        res.status(200).json(updatedItem);
    } catch (err) {
        res.status(500).json({ message: 'Error updating inventory item', error: err.message });
    }
});

// 4. Delete an inventory item
router.delete('/:id', async (req, res) => {
    try {
        await Inventory.findByIdAndDelete(req.params.id);
        
        // Emit Real-time Update
        req.app.get('io').emit('update_inventory', { message: 'Inventory item deleted' });
        
        res.status(200).json({ message: 'Inventory item deleted' });
    } catch (err) {
        res.status(500).json({ message: 'Error deleting inventory item', error: err.message });
    }
});

module.exports = router;
