import { useContext, useState, useEffect } from 'react';
import { AppContext } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Cart = () => {
  const { cart, addToCart, decreaseQuantity, removeFromCart, clearCart, user } = useContext(AppContext);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Cart, 2: Address, 3: Payment Selector, 4: Final Payment
  const [paymentMethod, setPaymentMethod] = useState(''); // 'Razorpay', 'COD'
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [manualAddress, setManualAddress] = useState({ street: '', city: '' });
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState('');
  
  const navigate = useNavigate();

  const subtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const convenienceFee = paymentMethod === 'COD' ? 0 : 30; // Mock fee
  const total = subtotal + convenienceFee;

  useEffect(() => {
    if (user && step === 2) {
      axios.get('http://localhost:5000/api/auth/me', { headers: { 'user-id': user.id } })
        .then(res => {
          setSavedAddresses(res.data.savedAddresses || []);
          if (res.data.savedAddresses?.length > 0) {
            setSelectedAddress(res.data.savedAddresses[0]);
          }
        });
    }
  }, [user, step]);

  const handleNextStep = () => {
    if (!user) {
      alert("Please login to place an order.");
      navigate('/login');
      return;
    }
    setStep(step + 1);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }
    setLocationLoading(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          // Call our backend proxy to avoid CORS/User-Agent issues with Nominatim
          const res = await fetch(
            `http://localhost:5000/api/geocode/reverse?lat=${latitude}&lon=${longitude}`
          );
          if (!res.ok) throw new Error('Server error');
          const data = await res.json();
          if (data.error) throw new Error(data.error);

          const street = [data.street, data.pincode].filter(Boolean).join(' - ');
          const city = [data.city, data.state].filter(Boolean).join(', ');

          if (!street && !city) throw new Error('Could not parse address');

          setManualAddress({ street: street || data.display_name, city: city || '' });
          setSelectedAddress(null);
        } catch (err) {
          console.error('Location error:', err);
          setLocationError('Could not fetch address details. Please enter manually.');
        } finally {
          setLocationLoading(false);
        }
      },
      (err) => {
        setLocationLoading(false);
        if (err.code === 1) setLocationError('Location access denied. Please allow location permission and try again.');
        else if (err.code === 2) setLocationError('Location unavailable. Please enter address manually.');
        else setLocationError('Location request timed out. Please try again.');
      },
      { timeout: 15000, enableHighAccuracy: true }
    );
  };


  const getFinalAddress = () => {
    if (selectedAddress) return selectedAddress.address;
    return `${manualAddress.street}, ${manualAddress.city}`;
  };

  const handlePlaceOrder = async () => {
    setLoading(true);
    const finalAddress = getFinalAddress();
    
    try {
      if (paymentMethod === 'Razorpay') {
        const orderRes = await axios.post('http://localhost:5000/api/razorpay/create-order', { amount: total });
        const orderDataRes = orderRes.data;
        const keyRes = await axios.get('http://localhost:5000/api/razorpay/get-key');

        const options = {
          key: keyRes.data.key,
          amount: orderDataRes.amount,
          currency: orderDataRes.currency,
          name: "Slice Pizza",
          order_id: orderDataRes.id,
          handler: async function (response) {
            try {
              await axios.post('http://localhost:5000/api/razorpay/verify-payment', response);
              
              const finalOrderData = {
                userId: user.id,
                products: cart.map(item => ({ 
                  pizzaId: item._id, name: item.name, quantity: item.quantity,
                  ...(item.customization && { customization: item.customization })
                })),
                amount: total,
                address: finalAddress,
                paymentMethod: 'Razorpay',
                convenienceFee,
                paymentStatus: 'Completed'
              };

              await axios.post('http://localhost:5000/api/orders', finalOrderData);
              clearCart();
              navigate(`/success?session_id=${response.razorpay_payment_id}&method=Razorpay`);
            } catch (err) { alert('Payment verification failed'); }
            setLoading(false);
          },
          prefill: { 
            email: user.email,
            contact: user.phone || '9999999999'
          },
          theme: { color: "#ff3333" },
          config: {
            display: {
              blocks: {
                upi: { name: "UPI (GPay, PhonePe, Paytm)", instruments: [{ method: "upi" }] },
                card: { name: "Cards", instruments: [{ method: "card" }] },
                netbanking: { name: "Net Banking", instruments: [{ method: "netbanking" }] },
                wallet: { name: "Wallets", instruments: [{ method: "wallet" }] },
                paylater: { name: "Pay Later", instruments: [{ method: "paylater" }] }
              },
              sequence: ["block.upi", "block.card", "block.netbanking", "block.wallet", "block.paylater"],
              preferences: {
                show_default_blocks: false
              }
            }
          }
        };

        new window.Razorpay(options).open();
      } else {
        // COD Flow
        const orderData = {
          userId: user.id,
          products: cart.map(item => ({ 
            pizzaId: item._id, name: item.name, quantity: item.quantity,
            ...(item.customization && { customization: item.customization })
          })),
          amount: total,
          address: finalAddress,
          paymentMethod: 'COD',
          convenienceFee,
          paymentStatus: 'Pending'
        };

        await axios.post('http://localhost:5000/api/orders', orderData);
        setTimeout(() => {
          clearCart();
          navigate(`/success?session_id=cod_success&method=${paymentMethod}`);
          setLoading(false);
        }, 1500);
      }
    } catch (err) {
      alert('Order failed');
      setLoading(false);
    }
  };

  // Step 1: Cart Review
  if (step === 1) {
    return (
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <h2 style={{ fontSize: '2.5rem', marginBottom: '2rem', textAlign: 'center' }}>Review Order</h2>
        {cart.length === 0 ? (
          <div style={{ textAlign: 'center', background: 'var(--bg-secondary)', padding: '3rem', borderRadius: 'var(--border-radius-lg)' }}>
            <p style={{ color: 'var(--text-muted)' }}>Cart is empty</p>
            <button onClick={() => navigate('/menu')} className="btn-primary" style={{ marginTop: '2rem' }}>Browse Menu</button>
          </div>
        ) : (
          <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border)' }}>
            {cart.map((item) => (
              <div key={item._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <img src={item.imageUrl} style={{ width: '60px', height: '60px', borderRadius: '4px' }} alt="" />
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{item.name}</h3>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>₹{item.price.toFixed(2)} unit price</p>
                  </div>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                  <div className="quantity-controls" style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', background: 'rgba(255,255,255,0.05)', borderRadius: '30px', padding: '0.3rem 0.8rem', border: '1px solid var(--border)' }}>
                    <button onClick={() => decreaseQuantity(item._id, item.customization)} style={{ color: 'var(--primary)', fontWeight: '800', fontSize: '1.2rem', cursor: 'pointer', background: 'none', border: 'none' }}>−</button>
                    <span style={{ fontWeight: '800', minWidth: '1.2rem', textAlign: 'center' }}>{item.quantity}</span>
                    <button onClick={() => addToCart(item)} style={{ color: 'var(--primary)', fontWeight: '800', fontSize: '1.2rem', cursor: 'pointer', background: 'none', border: 'none' }}>+</button>
                  </div>
                  <div style={{ fontWeight: 'bold', minWidth: '60px', textAlign: 'right' }}>₹{(item.price * item.quantity).toFixed(2)}</div>
                </div>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', marginTop: '1.5rem', fontWeight: 'bold' }}>
              <span>Subtotal:</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            <button onClick={handleNextStep} className="btn-primary" style={{ width: '100%', marginTop: '2rem', justifyContent: 'center' }}>Select Delivery Address</button>
          </div>
        )}
      </div>
    );
  }

  // Step 2: Address Selection
  if (step === 2) {
    return (
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <h2 style={{ fontSize: '2.5rem', marginBottom: '2rem', textAlign: 'center' }}>Where should we deliver?</h2>
        
        {savedAddresses.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
            <p style={{ color: 'var(--text-muted)' }}>Choose from your saved addresses:</p>
            {savedAddresses.map((addr, idx) => (
              <div 
                key={idx} 
                onClick={() => { setSelectedAddress(addr); setManualAddress({street:'', city:''}); }}
                style={{ 
                  padding: '1rem', borderRadius: 'var(--border-radius-md)', background: 'var(--bg-secondary)', 
                  border: selectedAddress === addr ? '2px solid var(--primary)' : '1px solid var(--border)', cursor: 'pointer' 
                }}
              >
                <div style={{ fontWeight: 'bold', color: 'var(--primary)', fontSize: '0.8rem' }}>{addr.label}</div>
                <div>{addr.address}</div>
              </div>
            ))}
          </div>
        )}

        {/* Use Current Location Button */}
        <button
          onClick={handleUseCurrentLocation}
          disabled={locationLoading}
          style={{
            width: '100%', padding: '0.85rem 1.2rem', marginBottom: '1.2rem',
            background: 'linear-gradient(135deg, rgba(255,122,0,0.12), rgba(255,122,0,0.05))',
            border: '1.5px dashed var(--primary)', borderRadius: 'var(--border-radius-md)',
            color: locationLoading ? 'var(--text-muted)' : 'var(--primary)',
            fontWeight: '700', fontSize: '0.95rem', cursor: locationLoading ? 'not-allowed' : 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.6rem',
            transition: 'background 0.2s'
          }}
        >
          {locationLoading ? (
            <>
              <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⏳</span>
              Detecting location...
            </>
          ) : (
            <> 📍 Use My Current Location </>
          )}
        </button>

        {locationError && (
          <p style={{ color: '#ff6b6b', fontSize: '0.85rem', marginBottom: '1rem', textAlign: 'center' }}>
            ⚠️ {locationError}
          </p>
        )}

        <div style={{ background: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: 'var(--border-radius-md)', border: !selectedAddress ? '2px solid var(--primary)' : '1px solid var(--border)' }}>
          <p style={{ fontWeight: 'bold', marginBottom: '1rem' }}>Or Enter Address Manually:</p>
          <input 
            placeholder="Street Address" 
            value={manualAddress.street} 
            onChange={e => { setManualAddress({...manualAddress, street: e.target.value}); setSelectedAddress(null); }}
            style={{ width: '100%', padding: '0.8rem', marginBottom: '0.5rem', background: 'var(--bg-primary)', color: 'white', border: '1px solid var(--border)', borderRadius: '6px' }} 
          />
          <input 
            placeholder="City" 
            value={manualAddress.city} 
            onChange={e => { setManualAddress({...manualAddress, city: e.target.value}); setSelectedAddress(null); }}
            style={{ width: '100%', padding: '0.8rem', background: 'var(--bg-primary)', color: 'white', border: '1px solid var(--border)', borderRadius: '6px' }} 
          />
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
          <button onClick={() => setStep(1)} className="btn-secondary" style={{ flex: 1 }}>Back</button>
          <button 
            disabled={!selectedAddress && (!manualAddress.street || !manualAddress.city)}
            onClick={() => setStep(3)} 
            className="btn-primary" 
            style={{ flex: 2, justifyContent: 'center' }}
          >
            Choose Payment Method
          </button>
        </div>
      </div>
    );
  }

  // Step 3: Payment Selection
  if (step === 3) {
    return (
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <h2 style={{ fontSize: '2.5rem', marginBottom: '2.2rem', textAlign: 'center' }}>Payment Method</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {['Razorpay', 'COD'].map(m => (
            <div 
              key={m}
              onClick={() => setPaymentMethod(m)}
              style={{ padding: '1.5rem', borderRadius: 'var(--border-radius-md)', background: 'var(--bg-secondary)', border: paymentMethod === m ? '2px solid var(--primary)' : '1px solid var(--border)', cursor: 'pointer' }}
            >
              <h3 style={{ margin: 0 }}>{m === 'Razorpay' ? 'Pay Online (Razorpay)' : 'Cash on Delivery'}</h3>
              <p style={{ margin: '0.3rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{m === 'Razorpay' ? 'Unified Payments Interface, Cards, NetBanking' : 'Please keep exact cash ready'}</p>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '1rem', marginTop: '2.5rem' }}>
          <button onClick={() => setStep(2)} className="btn-secondary" style={{ flex: 1 }}>Back</button>
          <button disabled={!paymentMethod} onClick={() => setStep(4)} className="btn-primary" style={{ flex: 2, justifyContent: 'center' }}>Summary & Pay</button>
        </div>
      </div>
    );
  }

  // Step 4: Final Summary
  return (
    <div style={{ maxWidth: '600px', margin: '0 auto' }}>
      <h2 style={{ fontSize: '2.5rem', marginBottom: '2rem', textAlign: 'center' }}>Confirm & Pay</h2>
      <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border)' }}>
        <div style={{ marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>Delivery Address</div>
          <div style={{ fontWeight: 'bold' }}>{getFinalAddress()}</div>
        </div>
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}><span>Subtotal:</span><span>₹{subtotal.toFixed(2)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--primary)', marginBottom: '1rem' }}><span>Convenience Fee:</span><span>₹{convenienceFee.toFixed(2)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.5rem', fontWeight: 'bold' }}><span>Total:</span><span>₹{total.toFixed(2)}</span></div>
        </div>
        <button onClick={handlePlaceOrder} disabled={loading} className="btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
          {loading ? 'Processing...' : (paymentMethod === 'COD' ? 'Place Order' : `Pay ₹${total.toFixed(2)} Now`)}
        </button>
        <button onClick={() => setStep(3)} style={{ width: '100%', background: 'none', border: 'none', color: 'var(--text-muted)', marginTop: '1rem', cursor: 'pointer' }}>Change Payment</button>
      </div>
    </div>
  );
};

export default Cart;
