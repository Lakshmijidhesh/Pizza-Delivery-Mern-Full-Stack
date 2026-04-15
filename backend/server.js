const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const { Server } = require('socket.io');

// Routes
const authRoutes = require('./routes/auth');
const pizzaRoutes = require('./routes/pizza');
const orderRoutes = require('./routes/order');
const stripeRoutes = require('./routes/stripe');
const razorpayRoutes = require('./routes/razorpay');
const inventoryRoutes = require('./routes/inventory');
const geocodeRoutes = require('./routes/geocode');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // In production, specify your frontend URL
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Pass io to routes
app.set('io', io);

// Database connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pizzaDB';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB (pizzaDB) successfully!'))
  .catch((err) => console.error('❌ MongoDB connection error:', err));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/pizzas', pizzaRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/stripe', stripeRoutes);
app.use('/api/razorpay', razorpayRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/geocode', geocodeRoutes);

// Socket.io connection logging
io.on('connection', (socket) => {
  console.log('🔌 A user connected to WebSocket');
  socket.on('disconnect', () => {
    console.log('🔌 User disconnected from WebSocket');
  });
});

// Root Endpoint
app.get('/', (req, res) => {
  res.send('Welcome to the Pizza Delivery API with Real-time Updates');
});

// Start the server
server.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
});
