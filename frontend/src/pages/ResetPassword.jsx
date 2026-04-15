import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const ResetPassword = () => {
    const { token } = useParams();
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [status, setStatus] = useState('idle'); // idle, loading, success, error
    const [message, setMessage] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (password !== confirmPassword) {
            setStatus('error');
            setMessage('Passwords do not match');
            return;
        }

        setStatus('loading');
        try {
            const res = await axios.post(`http://localhost:5000/api/auth/reset-password/${token}`, { password });
            setStatus('success');
            setMessage(res.data.message);
            setTimeout(() => navigate('/login'), 3000);
        } catch (err) {
            setStatus('error');
            setMessage(err.response?.data?.message || 'Failed to reset password. Link may be expired.');
        }
    };

    return (
        <div style={{ maxWidth: '400px', margin: '6rem auto', background: 'var(--bg-secondary)', padding: '3rem', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border)' }}>
            <h2 style={{ fontSize: '2rem', marginBottom: '1.5rem', textAlign: 'center' }}>Set New Password</h2>
            
            {status === 'success' ? (
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎉</div>
                    <p style={{ color: '#4CAF50', fontWeight: '500', marginBottom: '1.5rem' }}>{message}</p>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Redirecting you to login...</p>
                </div>
            ) : (
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>New Password</label>
                        <input 
                            type="password" 
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Min 6 characters"
                            required
                            minLength="6"
                            style={{ width: '100%', padding: '1rem', borderRadius: 'var(--border-radius-sm)', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', color: 'white' }}
                        />
                    </div>

                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Confirm New Password</label>
                        <input 
                            type="password" 
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Repeat password"
                            required
                            style={{ width: '100%', padding: '1rem', borderRadius: 'var(--border-radius-sm)', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', color: 'white' }}
                        />
                    </div>

                    {status === 'error' && <p style={{ color: '#ff4d4d', fontSize: '0.85rem' }}>{message}</p>}

                    <button 
                        type="submit" 
                        className="btn-primary" 
                        disabled={status === 'loading'}
                        style={{ width: '100%', justifyContent: 'center' }}
                    >
                        {status === 'loading' ? 'Updating...' : 'Reset Password'}
                    </button>
                    
                    <div style={{ textAlign: 'center', marginTop: '1rem' }}>
                        <Link to="/login" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.9rem' }}>
                            Cancel
                        </Link>
                    </div>
                </form>
            )}
        </div>
    );
};

export default ResetPassword;
