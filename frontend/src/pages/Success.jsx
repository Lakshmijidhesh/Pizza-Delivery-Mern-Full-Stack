import { useEffect, useContext, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import axios from 'axios';

const Success = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const method = searchParams.get('method');
  const navigate = useNavigate();
  const { clearCart, user } = useContext(AppContext);
  const orderCreated = useRef(false);

  useEffect(() => {
    const finalizeOrder = async () => {
      // Stripe finalization logic (for Online payments)
      if (sessionId && method !== 'COD' && method !== 'Bank' && !orderCreated.current && user) {
        try {
          orderCreated.current = true;
          await axios.post('http://localhost:5000/api/stripe/finalize-order', {
            sessionId,
            userId: user.id
          });
          clearCart();
        } catch (err) {
          console.error('Finalization Error:', err);
        } finally {
          // Redirect after attempted finalization
          setTimeout(() => navigate('/dashboard'), 3000);
        }
      } else if (user) {
        // Immediate redirection for non-stripe methods (COD, Bank)
        setTimeout(() => navigate('/dashboard'), 3000);
      }
    };

    finalizeOrder();
  }, [sessionId, method, user, clearCart, navigate]);

  return (
    <div style={{ textAlign: 'center', marginTop: '10rem' }}>
      <h1 style={{ color: 'var(--primary)', fontSize: '3rem' }}>
        {method === 'COD' ? '🎉 Order Confirmed!' : '🎉 Payment Successful!'}
      </h1>
      <p style={{ fontSize: '1.2rem', color: 'var(--text-muted)', marginTop: '1rem' }}>
        Thank you for your order. We are preparing your delicious pizza!
      </p>
      <p style={{ marginTop: '2rem' }}>Redirecting to your dashboard...</p>
    </div>
  );
};

export default Success;
