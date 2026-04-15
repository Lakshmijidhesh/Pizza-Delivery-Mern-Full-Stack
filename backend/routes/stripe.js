const express = require('express');
const router = express.Router();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_51Pq...placeholder');
const Order = require('../models/Order');

router.post('/create-checkout-session', async (req, res) => {
  const { cartItems, userId } = req.body;

  try {
    const line_items = cartItems.map((item) => ({
      price_data: {
        currency: 'usd',
        product_data: {
          name: item.name,
          images: [item.imageUrl],
        },
        unit_amount: Math.round(item.price * 100),
      },
      quantity: item.quantity,
    }));

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items,
      mode: 'payment',
      success_url: `http://localhost:5174/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `http://localhost:5174/cart?canceled=true`,
      metadata: {
        userId,
        cartItems: JSON.stringify(cartItems.map(item => ({ id: item._id, quantity: item.quantity, price: item.price }))),
      },
    });

    res.json({ id: session.id });
  } catch (error) {
    console.error('Stripe Error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/finalize-order', async (req, res) => {
  const { sessionId, userId } = req.body;

  try {
    // Check if it's a mock session
    if (sessionId.startsWith('mock_session_')) {
      const newOrder = new Order({
        userId,
        products: [{ pizzaId: 'mock_pizza_id', quantity: 1 }], // Placeholder for mock
        amount: 25.00,
        address: { street: 'Main St', city: 'Mock City' },
        status: 'pending',
        stripeSessionId: sessionId
      });
      const savedOrder = await newOrder.save();
      return res.status(201).json({ message: 'Mock order created successfully', order: savedOrder });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    // ... rest of real stripe logic ...

    if (session.payment_status === 'paid') {
      const cartItems = JSON.parse(session.metadata.cartItems);
      
      // Check if order already exists for this session to avoid duplicates
      const existingOrder = await Order.findOne({ stripeSessionId: sessionId });
      if (existingOrder) {
        return res.json({ message: 'Order already finalized', order: existingOrder });
      }

      const newOrder = new Order({
        userId,
        products: cartItems.map(item => ({ pizzaId: item.id, quantity: item.quantity })),
        amount: session.amount_total / 100,
        address: { street: 'Verified by Stripe', city: 'International' },
        status: 'pending',
        stripeSessionId: sessionId
      });

      const savedOrder = await newOrder.save();
      res.status(201).json({ message: 'Order created successfully', order: savedOrder });
    } else {
      res.status(400).json({ error: 'Payment not completed' });
    }
  } catch (error) {
    console.error('Finalization Error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

