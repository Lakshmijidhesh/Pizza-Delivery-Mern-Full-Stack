const express = require('express');
const router = express.Router();
const Razorpay = require('razorpay');
const crypto = require('crypto');
const dotenv = require('dotenv');

dotenv.config();

// Create Razorpay instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'dummy_key',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'dummy_secret',
});

// @route   GET /api/razorpay/get-key
// @desc    Get Razorpay Key
// @access  Public
router.get('/get-key', (req, res) => {
  res.status(200).json({ key: process.env.RAZORPAY_KEY_ID || 'dummy_key' });
});

// @route   POST /api/razorpay/create-order
// @desc    Create a new Razorpay order
// @access  Public (Should be protected in production)
router.post('/create-order', async (req, res) => {
  try {
    console.log("[Razorpay] create-order endpoint hit with amount:", req.body.amount);
    const { amount } = req.body;

    // Razorpay expects amount in paise (smallest currency unit, e.g. 1 INR = 100 paise)
    // Here we assume amount passed from frontend is in 'dollars' or 'rupees'. 
    // We multiply by 100 to convert to subunit.
    const options = {
      amount: Math.round(amount * 100), 
      currency: "INR",
      receipt: `receipt_order_${Math.floor(Math.random() * 10000)}`,
    };

    console.log("[Razorpay] Calling razorpay.orders.create with options:", options);
    const order = await razorpay.orders.create(options);
    console.log("[Razorpay] Order created successfully:", order.id);

    if (!order) {
      return res.status(500).send("Some error occured");
    }

    res.status(200).json(order);
  } catch (error) {
    console.error("[Razorpay error]", error);
    res.status(500).json({ error: "Failed to create Razorpay order", details: error.message });
  }
});

// @route   POST /api/razorpay/verify-payment
// @desc    Verify the Razorpay payment signature
// @access  Public
router.post('/verify-payment', async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const sign = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || 'dummy_secret')
      .update(sign.toString())
      .digest("hex");

    if (razorpay_signature === expectedSign) {
      return res.status(200).json({ message: "Payment verified successfully" });
    } else {
      return res.status(400).json({ message: "Invalid signature sent!" });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

module.exports = router;
