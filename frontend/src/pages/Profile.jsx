import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AppContext } from '../context/AppContext';

const Profile = () => {
  const { user, loginUser } = useContext(AppContext);
  const [profileData, setProfileData] = useState({
    username: '',
    email: '',
    phone: '',
    savedAddresses: []
  });
  const [newAddress, setNewAddress] = useState({ label: 'Home', address: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!user) return;
    
    const fetchProfile = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/auth/me', {
          headers: { 'user-id': user.id }
        });
        setProfileData(res.data);
        setLoading(false);
      } catch (err) {
        console.error("Error fetching profile:", err);
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const res = await axios.put('http://localhost:5000/api/auth/update-profile', profileData, {
        headers: { 'user-id': user.id }
      });
      setProfileData(res.data);
      // Update context to reflect name change if any
      loginUser({ ...user, username: res.data.username });
      setMessage('✅ Profile updated successfully!');
    } catch (err) {
      setMessage('❌ Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const addAddress = () => {
    if (!newAddress.address) return;
    setProfileData(prev => ({
      ...prev,
      savedAddresses: [...prev.savedAddresses, newAddress]
    }));
    setNewAddress({ label: 'Home', address: '' });
  };

  const removeAddress = (index) => {
    setProfileData(prev => ({
      ...prev,
      savedAddresses: prev.savedAddresses.filter((_, i) => i !== index)
    }));
  };

  if (loading) return <div className="container" style={{ textAlign: 'center', paddingTop: '10rem' }}>Loading Profile...</div>;

  return (
    <div className="container" style={{ maxWidth: '800px' }}>
      <header style={{ marginBottom: '3rem' }}>
        <h1 style={{ fontSize: '3rem', fontWeight: '800' }}>My Profile</h1>
        <p style={{ color: 'var(--text-muted)' }}>Manage your account and delivery preferences</p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '3rem' }}>
        {/* Left: Basic Info */}
        <section>
          <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border)' }}>
            <h3 style={{ marginBottom: '1.5rem' }}>Personal Details</h3>
            <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>Username</label>
                <input 
                  value={profileData.username} 
                  onChange={e => setProfileData({...profileData, username: e.target.value})}
                  style={{ width: '100%', padding: '0.8rem', borderRadius: '4px', border: '1px solid var(--border)', background: 'var(--bg-primary)', color: 'white' }} 
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>Email (Cannot change)</label>
                <input 
                  value={profileData.email} disabled 
                  style={{ width: '100%', padding: '0.8rem', borderRadius: '4px', border: '1px solid var(--border)', background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)', cursor: 'not-allowed' }} 
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>Phone Number</label>
                <input 
                  placeholder="+1 234 567 890" 
                  value={profileData.phone}
                  onChange={e => setProfileData({...profileData, phone: e.target.value})}
                  style={{ width: '100%', padding: '0.8rem', borderRadius: '4px', border: '1px solid var(--border)', background: 'var(--bg-primary)', color: 'white' }} 
                />
              </div>
              
              {message && <div style={{ fontSize: '0.9rem', textAlign: 'center' }}>{message}</div>}
              
              <button disabled={saving} className="btn-primary" style={{ marginTop: '1rem', width: '100%', justifyContent: 'center' }}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </section>

        {/* Right: Addresses */}
        <section>
          <h3 style={{ marginBottom: '1.5rem' }}>Saved Addresses</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {profileData.savedAddresses.map((addr, idx) => (
              <div key={idx} style={{ background: 'var(--bg-secondary)', padding: '1rem', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--primary)', fontWeight: 'bold', display: 'block' }}>{addr.label}</span>
                  <p style={{ fontSize: '0.9rem', margin: '0.2rem 0 0 0' }}>{addr.address}</p>
                </div>
                <button onClick={() => removeAddress(idx)} style={{ background: 'transparent', border: 'none', color: '#ff4d4f', cursor: 'pointer', fontSize: '1.2rem' }}>×</button>
              </div>
            ))}

            {/* Add New Address */}
            <div style={{ marginTop: '1rem', padding: '1rem', border: '1px dashed var(--border)', borderRadius: 'var(--border-radius-md)' }}>
              <select 
                value={newAddress.label} 
                onChange={e => setNewAddress({...newAddress, label: e.target.value})}
                style={{ width: '100%', padding: '0.5rem', marginBottom: '0.5rem', background: 'var(--bg-primary)', border: '1px solid var(--border)', color: 'white' }}
              >
                <option value="Home">🏠 Home</option>
                <option value="Work">💼 Work</option>
                <option value="Other">📍 Other</option>
              </select>
              <textarea 
                placeholder="Enter full address..." 
                value={newAddress.address}
                onChange={e => setNewAddress({...newAddress, address: e.target.value})}
                style={{ width: '100%', padding: '0.5rem', height: '60px', borderRadius: '4px', background: 'var(--bg-primary)', border: '1px solid var(--border)', color: 'white', marginBottom: '0.5rem' }} 
              />
              <button onClick={addAddress} className="btn-secondary" style={{ width: '100%', padding: '0.5rem' }}>+ Add Address</button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Profile;
