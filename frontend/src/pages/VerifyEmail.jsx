import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const VerifyEmail = () => {
    const { token } = useParams();
    const [status, setStatus] = useState('verifying'); // verifying, success, error
    const [message, setMessage] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        const verify = async () => {
            try {
                const res = await axios.get(`http://localhost:5000/api/auth/verify/${token}`);
                setStatus('success');
                setMessage(res.data.message);
                // Redirect to login after 3 seconds
                setTimeout(() => navigate('/login'), 4000);
            } catch (err) {
                setStatus('error');
                setMessage(err.response?.data?.message || 'Verification failed. The link may be invalid or expired.');
            }
        };
        verify();
    }, [token, navigate]);

    return (
        <div style={{ maxWidth: '500px', margin: '6rem auto', textAlign: 'center', background: 'var(--bg-secondary)', padding: '4rem', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border)' }}>
            {status === 'verifying' && (
                <>
                    <div style={{ fontSize: '3rem', marginBottom: '1.5rem', animation: 'spin 2s linear infinite' }}>🍕</div>
                    <h2 style={{ marginBottom: '1rem' }}>Verifying Your Email...</h2>
                    <p style={{ color: 'var(--text-muted)' }}>Placing you in the oven, one moment!</p>
                </>
            )}

            {status === 'success' && (
                <>
                    <div style={{ fontSize: '4rem', marginBottom: '1.5rem' }}>✅</div>
                    <h2 style={{ marginBottom: '1rem', color: '#4CAF50' }}>Success!</h2>
                    <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>{message}</p>
                    <p style={{ fontSize: '0.9rem' }}>Redirecting you to login...</p>
                    <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 'bold', marginTop: '1rem', display: 'block' }}>Go to Login Now</Link>
                </>
            )}

            {status === 'error' && (
                <>
                    <div style={{ fontSize: '4rem', marginBottom: '1.5rem' }}>❌</div>
                    <h2 style={{ marginBottom: '1rem', color: '#ff4d4d' }}>Verification Failed</h2>
                    <p style={{ color: 'var(--text-muted)', marginBottom: '2.5rem' }}>{message}</p>
                    <Link to="/login" className="btn-primary" style={{ textDecoration: 'none' }}>Return to Login</Link>
                </>
            )}
        </div>
    );
};

export default VerifyEmail;
