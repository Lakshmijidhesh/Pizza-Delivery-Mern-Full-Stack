import { useState, useContext } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';

const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const { loginUser } = useContext(AppContext);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const payload = isLogin ? { email: formData.email, password: formData.password } : formData;
      
      const res = await axios.post(`http://localhost:5000${endpoint}`, payload);
      
      if (!isLogin && res.status === 201) {
        setSuccess(res.data.message);
        return;
      }

      // Save to context & localstorage
      loginUser({ ...res.data.user, token: res.data.token });
      if (res.data.user.isAdmin) {
        navigate('/admin');
      } else {
        navigate('/menu');
      }
      
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '4rem auto', background: 'var(--bg-secondary)', padding: '3rem', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border)' }}>
      <h2 style={{ fontSize: '2rem', marginBottom: '1.5rem', textAlign: 'center' }}>
        {isLogin ? 'Welcome Back' : 'Create Account'}
      </h2>

      {success && (
        <div style={{ textAlign: 'center', background: 'rgba(76, 175, 80, 0.1)', padding: '2rem', borderRadius: 'var(--border-radius-sm)', border: '1px solid #4CAF50', marginBottom: '1.5rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📧</div>
          <h3 style={{ color: '#4CAF50', marginBottom: '1rem' }}>Check Your Email</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{success}</p>
          <button onClick={() => setSuccess('')} className="btn-secondary" style={{ marginTop: '1.5rem', width: '100%' }}>Return to Sign In</button>
        </div>
      )}

      {/* Demo credentials banner */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(255,107,53,0.15), rgba(255,185,0,0.1))',
        border: '1px solid rgba(255,107,53,0.4)',
        borderRadius: 'var(--border-radius-sm)',
        padding: '1rem 1.25rem',
        marginBottom: '1.5rem',
        fontSize: '0.85rem',
        lineHeight: '1.7'
      }}>
        <div style={{ fontWeight: '700', color: 'var(--primary)', marginBottom: '0.4rem' }}>🎓 Demo Credentials</div>
        <div style={{ color: 'var(--text-muted)' }}>
          <span style={{ color: 'white' }}>👤 User:</span> any email &amp; password (register first)
        </div>
        <div style={{ color: 'var(--text-muted)' }}>
          <span style={{ color: '#ffd700' }}>🔑 Admin:</span> <span style={{ fontFamily: 'monospace', color: '#ffd700' }}>admin@admin.com</span> &amp; any password
        </div>
      </div>

      {error && <div style={{ color: '#ff4d4d', marginBottom: '1rem', textAlign: 'center' }}>{error}</div>}


      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {!isLogin && (
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Username</label>
            <input 
              type="text" 
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="Enter your name" 
              autoComplete="off"
              style={{ width: '100%', padding: '1rem', borderRadius: 'var(--border-radius-sm)', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', color: 'white' }}
              required
            />
          </div>
        )}
        
        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Email</label>
          <input 
            type="email" 
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Enter your email" 
            autoComplete="off"
            style={{ width: '100%', padding: '1rem', borderRadius: 'var(--border-radius-sm)', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', color: 'white' }}
            required
          />
        </div>
        
        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Password</label>
          <input 
            type="password" 
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Enter your password" 
            autoComplete="new-password"
            style={{ width: '100%', padding: '1rem', borderRadius: 'var(--border-radius-sm)', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', color: 'white' }}
            required
          />
          {isLogin && (
            <div style={{ textAlign: 'right', marginTop: '0.5rem' }}>
              <button 
                type="button" 
                onClick={() => navigate('/forgot-password')} 
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.85rem', cursor: 'pointer', padding: 0 }}
              >
                Forgot Password?
              </button>
            </div>
          )}
        </div>
        
        <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}>
          {isLogin ? 'Sign In' : 'Sign Up'}
        </button>
      </form>
      
      <div style={{ textAlign: 'center', marginTop: '2rem' }}>
        <button 
          onClick={() => {
            setIsLogin(!isLogin);
            setError('');
             setSuccess('');
            setFormData({ username: '', email: '', password: '' });
          }} 
          style={{ color: 'var(--primary)', fontWeight: '500', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1rem' }}
        >
          {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
        </button>
      </div>
    </div>
  );
};

export default Login;
