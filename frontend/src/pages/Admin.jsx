import { useEffect, useState, useContext } from 'react';
import axios from 'axios';
import { AppContext } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';

const socket = io(window.location.hostname === 'localhost' ? 'http://localhost:5000' : `http://${window.location.hostname}:5000`);

const Admin = () => {
  const { user } = useContext(AppContext);
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [pizzas, setPizzas] = useState([]);
  const [userCount, setUserCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('orders'); // 'orders', 'inventory', 'menu'
  const [notifications, setNotifications] = useState([]);
  
  // Pizza Form State
  const [editingPizza, setEditingPizza] = useState(null);
  const [pizzaForm, setPizzaForm] = useState({ name: '', price: '', description: '', imageUrl: '' });
  const [showForm, setShowForm] = useState(false);

  const navigate = useNavigate();

  const fetchData = async () => {
    try {
      const [ordersRes, invRes, pizzaRes, userCountRes] = await Promise.all([
        axios.get('http://localhost:5000/api/orders'),
        axios.get('http://localhost:5000/api/inventory'),
        axios.get('http://localhost:5000/api/pizzas'),
        axios.get('http://localhost:5000/api/auth/count')
      ]);
      setOrders(ordersRes.data);
      setInventory(invRes.data);
      setPizzas(pizzaRes.data);
      setUserCount(userCountRes.data.count);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching admin data:", err);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || !user.isAdmin) {
      navigate('/');
      return;
    }
    
    fetchData();

    // Socket.io Real-time Listeners
    socket.on('update_orders', (data) => {
      addNotification(data.message || 'Order Update', 'primary');
      fetchData();
    });

    socket.on('update_inventory', (data) => {
      fetchData();
    });

    socket.on('update_users', (data) => {
      addNotification('New client registered!', 'accent');
      fetchData();
    });

    return () => {
      socket.off('update_orders');
      socket.off('update_inventory');
      socket.off('update_users');
    };
  }, [user, navigate]);

  const addNotification = (msg, type) => {
    const id = Date.now();
    setNotifications(prev => [{ id, msg, type }, ...prev]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      await axios.put(`http://localhost:5000/api/orders/${orderId}`, { status: newStatus });
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status: newStatus } : o));
    } catch (err) {
      alert("Failed to update status");
    }
  };

  const handleUpdateInventory = async (id, newQuantity) => {
    try {
      await axios.put(`http://localhost:5000/api/inventory/${id}`, { quantity: newQuantity });
      setInventory(prev => prev.map(i => i._id === id ? { ...i, quantity: newQuantity } : i));
    } catch (err) {
      alert("Failed to update inventory");
    }
  };

  // --- PIZZA CRUD LOGIC ---
  const handlePizzaSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingPizza) {
        await axios.put(`http://localhost:5000/api/pizzas/${editingPizza._id}`, pizzaForm);
      } else {
        await axios.post('http://localhost:5000/api/pizzas', pizzaForm);
      }
      setShowForm(false);
      setEditingPizza(null);
      setPizzaForm({ name: '', price: '', description: '', imageUrl: '' });
      fetchData();
    } catch (err) {
      alert("Error saving pizza");
    }
  };

  const handleDeletePizza = async (id) => {
    if (!window.confirm("Are you sure you want to remove this pizza from the menu?")) return;
    try {
      await axios.delete(`http://localhost:5000/api/pizzas/${id}`);
      fetchData();
    } catch (err) {
      alert("Error deleting pizza");
    }
  };

  const startEdit = (pizza) => {
    setEditingPizza(pizza);
    setPizzaForm({ name: pizza.name, price: pizza.price, description: pizza.description, imageUrl: pizza.imageUrl });
    setShowForm(true);
  };

  const totalRevenue = orders.reduce((acc, order) => acc + order.amount, 0);
  const activeOrders = orders.filter(o => o.status.toLowerCase() !== 'delivered').length;

  if (loading) return <div className="container" style={{ textAlign: 'center', paddingTop: '10rem' }}><p>Accessing Control Center...</p></div>;

  return (
    <div className="container">
      {/* Notifications Toast */}
      <div style={{ position: 'fixed', top: '2rem', right: '2rem', zIndex: 9999, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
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
      <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 style={{ fontSize: '3rem', fontWeight: '800' }}>Admin Control</h1>
          <p style={{ color: 'var(--text-muted)' }}>Restaurant Operations & Menu Ecosystem</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button onClick={fetchData} style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', color: 'var(--text-main)', padding: '0.4rem 0.8rem', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem' }}>🔄 Refresh</button>
          <div style={{ color: 'var(--primary)', fontWeight: '600' }}>Live 🟢</div>
        </div>
      </header>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
        {['orders', 'inventory', 'menu'].map(tab => (
          <button 
            key={tab}
            onClick={() => setActiveTab(tab)} 
            style={{ 
              background: activeTab === tab ? 'var(--primary)' : 'transparent', 
              color: activeTab === tab ? '#fff' : 'var(--text-main)', 
              border: '1px solid var(--border)',
              padding: '0.75rem 1.5rem', borderRadius: 'var(--border-radius-md)', fontWeight: '600', cursor: 'pointer',
              textTransform: 'capitalize'
            }}
          >
            {tab === 'orders' ? 'Orders' : tab === 'inventory' ? 'Inventory' : 'Menu Management'}
          </button>
        ))}
      </div>

      {activeTab === 'orders' && (
        <>
          <div className="admin-stats">
            <div className="stat-card"><h4>Orders</h4><p>{orders.length}</p></div>
            <div className="stat-card"><h4>Active</h4><p>{activeOrders}</p></div>
            <div className="stat-card"><h4>Users</h4><p>{userCount}</p></div>
            <div className="stat-card"><h4>Revenue</h4><p style={{ color: 'var(--accent)' }}>₹{totalRevenue.toFixed(2)}</p></div>
          </div>
          <div className="admin-table-container">
            <style>{`
              @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
              }
            `}</style>
            <table className="admin-table">
              <thead><tr><th>ID</th><th>Date</th><th>Customer</th><th style={{ width: '25%' }}>Recipe</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id}>
                    <td>#{order._id.substring(order._id.length-6)}</td>
                    <td>{new Date(order.createdAt).toLocaleDateString()}</td>
                    <td>
                      <div style={{ fontWeight: '600' }}>{order.userId?.username || 'Guest'}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{order.userId?.email || 'N/A'}</div>
                    </td>
                    <td>
                      {order.products.map((p, i) => (
                        <div key={i} style={{ marginBottom: '0.5rem' }}>
                          <strong>{p.name} x{p.quantity}</strong>
                          {p.customization && <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{p.customization.base}, {p.customization.sauce}</div>}
                        </div>
                      ))}
                    </td>
                    <td>₹{order.amount.toFixed(2)}</td>
                    <td>
                      <select 
                        className="status-select" 
                        value={order.status.toLowerCase()} 
                        onChange={(e) => handleUpdateStatus(order._id, e.target.value)}
                      >
                        <option value="order received">Order Received</option>
                        <option value="in the kitchen">In the Kitchen</option>
                        <option value="sent to delivery">Sent to Delivery</option>
                        <option value="delivered">Delivered</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === 'inventory' && (
        <div className="admin-inventory-section">
          <div style={{ marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '1.8rem', fontWeight: '700' }}>Stock Control Center</h3>
            <p style={{ color: 'var(--text-muted)' }}>Monitor and replenish vital ingredients across all categories</p>
          </div>

          {['base', 'sauce', 'cheese', 'veggie', 'meat', 'other'].map(cat => {
            const itemsInCat = inventory.filter(i => i.category === cat);
            if (itemsInCat.length === 0) return null;

            return (
              <div key={cat} style={{ marginBottom: '3rem' }}>
                <h4 style={{ 
                  textTransform: 'uppercase', 
                  fontSize: '0.85rem', 
                  letterSpacing: '0.1rem', 
                  color: 'var(--primary)', 
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem'
                }}>
                  {cat}s
                  <div style={{ height: '1px', background: 'var(--border)', flex: 1 }}></div>
                </h4>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                  {itemsInCat.map(item => {
                    const isLow = item.quantity <= item.threshold;
                    return (
                      <div key={item._id} style={{ 
                        background: 'var(--bg-secondary)', 
                        padding: '1.5rem', 
                        borderRadius: 'var(--border-radius-md)', 
                        border: isLow ? '1px solid #ff4d4f' : '1px solid var(--border)',
                        position: 'relative',
                        overflow: 'hidden'
                      }}>
                        {isLow && <div style={{ position: 'absolute', top: 0, left: 0, height: '100%', width: '4px', background: '#ff4d4f' }}></div>}
                        
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                          <div>
                            <h5 style={{ margin: 0, fontSize: '1.1rem' }}>{item.name}</h5>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Min. Threshold: {item.threshold} {item.unit}</span>
                          </div>
                          {isLow && <span style={{ color: '#ff4d4f', fontSize: '0.7rem', fontWeight: 'bold', background: 'rgba(255, 77, 77, 0.1)', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>LOW STOCK</span>}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '1.5rem', fontWeight: '800', color: isLow ? '#ff4d4f' : 'inherit' }}>
                              {item.quantity} <span style={{ fontSize: '0.9rem', fontWeight: '400', color: 'var(--text-muted)' }}>{item.unit}</span>
                            </div>
                          </div>
                          
                          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            <input 
                              type="number" 
                              defaultValue={item.quantity} 
                              id={`inv-${item._id}`} 
                              style={{ 
                                width: '70px', 
                                padding: '0.5rem', 
                                borderRadius: '4px', 
                                background: 'var(--bg-tertiary)', 
                                border: '1px solid var(--border)',
                                color: 'white'
                              }} 
                            />
                            <button 
                              onClick={() => handleUpdateInventory(item._id, parseInt(document.getElementById(`inv-${item._id}`).value))} 
                              className="btn-primary" 
                              style={{ padding: '0.5rem', fontSize: '0.8rem' }}
                              title="Update Quantity"
                            >
                              Update
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'menu' && (
        <div className="admin-table-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem' }}>
            <h3>Menu Management</h3>
            <button onClick={() => { setEditingPizza(null); setPizzaForm({name:'', price:'', description:'', imageUrl:''}); setShowForm(true); }} className="btn-primary">+ Add New Pizza</button>
          </div>

          {showForm && (
            <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: 'var(--border-radius-md)', marginBottom: '2rem', border: '1px solid var(--primary)' }}>
              <h4>{editingPizza ? 'Edit Pizza' : 'Add New Pizza'}</h4>
              <form onSubmit={handlePizzaSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
                <input placeholder="Pizza Name" value={pizzaForm.name} onChange={e => setPizzaForm({...pizzaForm, name: e.target.value})} required />
                <input placeholder="Price" type="number" step="0.01" value={pizzaForm.price} onChange={e => setPizzaForm({...pizzaForm, price: e.target.value})} required />
                <input placeholder="Image URL" value={pizzaForm.imageUrl} onChange={e => setPizzaForm({...pizzaForm, imageUrl: e.target.value})} required style={{ gridColumn: 'span 2' }} />
                <textarea placeholder="Description" value={pizzaForm.description} onChange={e => setPizzaForm({...pizzaForm, description: e.target.value})} required style={{ gridColumn: 'span 2', height: '80px' }} />
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button type="submit" className="btn-primary">{editingPizza ? 'Update Pizza' : 'Add to Menu'}</button>
                  <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
                </div>
              </form>
            </div>
          )}

          <div className="pizza-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
            {pizzas.map(pizza => (
              <div key={pizza._id} className="pizza-card" style={{ height: 'auto' }}>
                <img src={pizza.imageUrl} alt={pizza.name} style={{ width: '100%', height: '150px', objectFit: 'cover' }} />
                <div style={{ padding: '1rem' }}>
                  <h4 style={{ margin: 0 }}>{pizza.name}</h4>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', height: '40px', overflow: 'hidden' }}>{pizza.description}</p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
                    <span style={{ fontWeight: 'bold' }}>₹{pizza.price.toFixed(2)}</span>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button onClick={() => startEdit(pizza)} style={{ background: 'transparent', border: '1px solid var(--primary)', color: 'var(--primary)', padding: '0.3rem 0.6rem', borderRadius: '4px', cursor: 'pointer' }}>Edit</button>
                      <button onClick={() => handleDeletePizza(pizza._id)} style={{ background: 'transparent', border: '1px solid #ff4d4f', color: '#ff4d4f', padding: '0.3rem 0.6rem', borderRadius: '4px', cursor: 'pointer' }}>Delete</button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;
