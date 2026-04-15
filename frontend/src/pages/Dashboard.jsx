import { useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { AppContext } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';

const socket = io(window.location.hostname === 'localhost' ? 'http://localhost:5000' : `http://${window.location.hostname}:5000`);

const Dashboard = () => {
  const { user } = useContext(AppContext);
  const [orders, setOrders] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    const fetchOrders = async () => {
      try {
        const response = await axios.get(`http://localhost:5000/api/orders/${user.id}`);
        setOrders(response.data);
      } catch (err) {
        console.error("Error fetching orders:", err);
      }
    };

    fetchOrders();

    // Socket.io Real-time listener
    socket.on('update_orders', (data) => {
      // Check if this update reflects an order the user placed
      if (data.order && data.order.userId && (data.order.userId === user.id || data.order.userId._id === user.id)) {
        if (data.message === 'Order status updated') {
          addNotification(`Order status updated to: ${data.order.status}`, 'primary');
        }
        fetchOrders();
      }
    });

    return () => {
      socket.off('update_orders');
    };
  }, [user, navigate]);

  const addNotification = (msg, type) => {
    const id = Date.now();
    setNotifications(prev => [{ id, msg, type }, ...prev]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  };

  const getStatusStep = (status) => {
    const s = status.toLowerCase();
    if (s === 'delivered') return 4;
    if (s === 'sent to delivery') return 3;
    if (s === 'in the kitchen') return 2;
    return 1;
  };

  const steps = [
    { label: 'Order Received', icon: '🍕' },
    { label: 'In the Kitchen', icon: '🔥' },
    { label: 'Sent to Delivery', icon: '🛵' },
    { label: 'Delivered', icon: '✅' }
  ];

  return (
    <div className="container" style={{ maxWidth: '900px' }}>
      {/* Notifications Toast */}
      <div style={{ position: 'fixed', top: '2rem', right: '2rem', zIndex: 9999, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <style>{`
          @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
          }
        `}</style>
        {notifications.map(n => (
          <div key={n.id} style={{ 
            background: n.type === 'primary' ? 'var(--primary)' : 'var(--accent)', 
            color: 'white', 
            padding: '1rem 1.5rem', 
            borderRadius: 'var(--border-radius-md)', 
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
            animation: 'slideIn 0.3s ease-out'
          }}>
            {n.msg}
          </div>
        ))}
      </div>
      <header style={{ textAlign: 'center', marginBottom: '4rem' }}>
        <h1 style={{ fontSize: '3.5rem', fontWeight: '800', marginBottom: '1rem' }}>My Dashboard</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Track your delicious orders in real-time</p>
      </header>

      {orders.length === 0 ? (
        <div style={{ textAlign: 'center', background: 'var(--bg-secondary)', padding: '4rem', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border)' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.2rem', marginBottom: '2rem' }}>You haven't placed any orders yet.</p>
          <button onClick={() => navigate('/menu')} className="btn-primary">Order Your First Pizza</button>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => {
            const currentStep = getStatusStep(order.status);
            return (
              <div key={order._id} className="order-card">
                <div className="order-header">
                  <div className="order-meta">
                    <h4>ORDER ID</h4>
                    <span className="order-id">#{order._id.substring(0, 12).toUpperCase()}</span>
                    <p style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }}>
                      Placed on {new Date(order.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                  <div className="order-total">
                    <p>TOTAL AMOUNT</p>
                    <h3>₹{order.amount.toFixed(2)}</h3>
                  </div>
                </div>

                <div className="stepper-container">
                  <div className="stepper-line">
                    <div 
                      className="stepper-line-progress" 
                      style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
                    ></div>
                  </div>
                  
                  {steps.map((step, index) => {
                    const stepNum = index + 1;
                    const isCompleted = currentStep > stepNum;
                    const isActive = currentStep === stepNum;
                    
                    return (
                      <div key={step.label} className={`stepper-step ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}>
                        <div className="step-dot">
                          {isCompleted ? '✓' : step.icon}
                        </div>
                        <span className="step-label">{step.label}</span>
                      </div>
                    );
                  })}
                </div>

                <div style={{ marginTop: '2.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem' }}>
                  <div style={{ color: 'var(--text-muted)' }}>
                    Payment Method: <span style={{ color: 'var(--text-main)', fontWeight: '500' }}>{order.paymentMethod}</span>
                  </div>
                  <div style={{ 
                    padding: '0.4rem 1rem', 
                    borderRadius: '20px', 
                    background: order.paymentStatus === 'Completed' ? 'rgba(76, 175, 80, 0.1)' : 'rgba(255, 179, 71, 0.1)',
                    color: order.paymentStatus === 'Completed' ? '#4CAF50' : '#FFB347',
                    fontWeight: '600'
                  }}>
                    {order.paymentStatus}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
