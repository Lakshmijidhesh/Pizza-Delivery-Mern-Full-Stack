import { useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState('idle'); // idle, loading, success, error
    const [message, setMessage] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus('loading');
        try {
            const res = await axios.post('http://localhost:5000/api/auth/forgot-password', { email });
            setStatus('success');
            setMessage(res.data.message);
        } catch (err) {
            setStatus('error');
            setMessage(err.response?.data?.message || 'Something went wrong. Please try again.');
        }
    };

    return (
        <div style={{ maxWidth: '400px', margin: '6rem auto', background: 'var(--bg-secondary)', padding: '3rem', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border)' }}>
            <h2 style={{ fontSize: '2rem', marginBottom: '1.5rem', textAlign: 'center' }}>Forgot Password?</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', textAlign: 'center', fontSize: '0.95rem' }}>
                Enter your email address and we'll send you a link to reset your password.
            </p>

            {status === 'success' ? (
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📧</div>
                    <p style={{ color: '#4CAF50', fontWeight: '500', marginBottom: '1.5rem' }}>{message}</p>
                    <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 'bold' }}>Back to Login</Link>
                </div>
            ) : (
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Email Address</label>
                        <input 
                            type="email" 
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="yourname@example.com"
                            required
                            style={{ 
                                width: '100%', padding: '1rem', borderRadius: 'var(--border-radius-sm)', 
                                background: 'var(--bg-tertiary)', border: '1px solid var(--border)', color: 'white' 
                            }}
                        />
                    </div>

                    {status === 'error' && <p style={{ color: '#ff4d4d', fontSize: '0.85rem' }}>{message}</p>}

                    <button 
                        type="submit" 
                        className="btn-primary" 
                        disabled={status === 'loading'}
                        style={{ width: '100%', justifyContent: 'center' }}
                    >
                        {status === 'loading' ? 'Sending...' : 'Send Reset Link'}
                    </button>

                    <div style={{ textAlign: 'center', marginTop: '1rem' }}>
                        <Link to="/login" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.9rem' }}>
                            ← Back to Login
                        </Link>
                    </div>
                </form>
            )}
        </div>
    );
};

export default ForgotPassword;
