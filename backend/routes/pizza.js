const express = require('express');
const router = express.Router();
const Pizza = require('../models/Pizza');

router.get('/', async (req, res) => {
    try {
        const pizzas = await Pizza.find({});
        res.json(pizzas);
    } catch (err) {
        res.status(500).json({ message: "Error fetching pizzas" });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const pizza = await Pizza.findById(req.params.id);
        res.json(pizza);
    } catch (err) {
        res.status(404).json({ message: "Pizza not found" });
    }
});

// Admin: Add new pizza
router.post('/', async (req, res) => {
    try {
        const { name, description, price, imageUrl } = req.body;
        const newPizza = new Pizza({ name, description, price, imageUrl });
        const savedPizza = await newPizza.save();
        res.status(201).json(savedPizza);
    } catch (err) {
        res.status(500).json({ message: "Failed to add pizza" });
    }
});

// Admin: Update pizza
router.put('/:id', async (req, res) => {
    try {
        const { name, description, price, imageUrl } = req.body;
        const updatedPizza = await Pizza.findByIdAndUpdate(
            req.params.id,
            { name, description, price, imageUrl },
            { new: true }
        );
        res.json(updatedPizza);
    } catch (err) {
        res.status(500).json({ message: "Failed to update pizza" });
    }
});

// Admin: Delete pizza
router.delete('/:id', async (req, res) => {
    try {
        await Pizza.findByIdAndDelete(req.params.id);
        res.json({ message: "Pizza deleted successfully" });
    } catch (err) {
        res.status(500).json({ message: "Failed to delete pizza" });
    }
});

module.exports = router;
