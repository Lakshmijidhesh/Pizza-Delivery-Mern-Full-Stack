import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AppContext } from '../context/AppContext';
import { Link } from 'react-router-dom';

const Menu = () => {
  const [pizzas, setPizzas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const { addToCart, decreaseQuantity, cart } = useContext(AppContext);

  useEffect(() => {
    const fetchPizzas = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/pizzas');
        setPizzas(response.data);
      } catch (error) {
        console.error("Error fetching pizzas:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchPizzas();
  }, []);

  // Filter + Sort
  const filtered = pizzas
    .filter(p =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'asc') return a.price - b.price;
      if (sortBy === 'desc') return b.price - a.price;
      return 0;
    });

  if (loading) {
    return (
      <div style={{ textAlign: 'center', marginTop: '10rem' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🍕</div>
        <h2 style={{ color: 'var(--text-muted)' }}>Loading Menu...</h2>
      </div>
    );
  }

  return (
    <div>
      <div className="menu-header">
        <h2>Our Menu</h2>
        <p style={{ color: 'var(--text-muted)' }}>Choose from our wide variety of premium pizzas.</p>
      </div>

      {/* Search & Filter Bar */}
      <div className="menu-controls">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search pizzas..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="search-input"
          />
          {search && (
            <button className="search-clear" onClick={() => setSearch('')}>✕</button>
          )}
        </div>
        <select
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
          className="sort-select"
        >
          <option value="default">Sort: Featured</option>
          <option value="asc">Price: Low → High</option>
          <option value="desc">Price: High → Low</option>
        </select>
      </div>

      {/* Results count */}
      {search && (
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
          {filtered.length === 0
            ? 'No pizzas match your search.'
            : `Showing ${filtered.length} result${filtered.length !== 1 ? 's' : ''} for "${search}"`}
        </p>
      )}

      <div className="pizza-grid">
        {/* Custom Pizza Card — always shown */}
        {(!search || 'build your own custom'.includes(search.toLowerCase())) && (
          <div className="pizza-card" style={{ background: 'linear-gradient(135deg, var(--bg-secondary) 0%, var(--bg-tertiary) 100%)', border: '1px dashed var(--primary)' }}>
            <div className="pizza-img-wrapper" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '4rem', background: 'rgba(255,122,0,0.05)' }}>
              ✨
            </div>
            <div className="pizza-info" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
              <h3>Build Your Own</h3>
              <p className="pizza-desc">Custom base, signature sauce, premium cheese &amp; fresh veggies!</p>
              <div className="pizza-footer" style={{ marginTop: 'auto' }}>
                <span className="pizza-price">From ₹100</span>
                <Link to="/custom-pizza" className="add-btn" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800' }}>
                  →
                </Link>
              </div>
            </div>
          </div>
        )}

        {filtered.map((pizza) => (
          <div key={pizza._id} className="pizza-card">
            <div className="pizza-img-wrapper">
              <img src={pizza.imageUrl} alt={pizza.name} className="pizza-img" />
            </div>
            <div className="pizza-info">
              <h3>{pizza.name}</h3>
              <p className="pizza-desc">{pizza.description}</p>
              <div className="pizza-footer">
                <span className="pizza-price">₹{pizza.price.toFixed(2)}</span>
                {(() => {
                  const cartItem = cart.find(item => item._id === pizza._id && !item.customization);
                  const qty = cartItem ? cartItem.quantity : 0;
                  return (
                    <div className="quantity-controls" style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', background: 'rgba(255,255,255,0.05)', borderRadius: '30px', padding: '0.3rem 0.8rem', border: '1px solid var(--border)' }}>
                      <button
                        onClick={() => qty > 0 && decreaseQuantity(pizza._id)}
                        style={{
                          color: qty > 0 ? 'var(--primary)' : 'var(--text-muted)',
                          fontWeight: '800',
                          fontSize: '1.2rem',
                          cursor: qty > 0 ? 'pointer' : 'not-allowed',
                          background: 'none',
                          border: 'none',
                          opacity: qty > 0 ? 1 : 0.4,
                          transition: 'opacity 0.2s'
                        }}
                      >−</button>
                      <span style={{ fontWeight: '800', minWidth: '1.2rem', textAlign: 'center', fontSize: '0.9rem' }}>{qty}</span>
                      <button
                        onClick={() => addToCart(pizza)}
                        style={{
                          color: 'var(--primary)',
                          fontWeight: '800',
                          fontSize: '1.2rem',
                          cursor: 'pointer',
                          background: 'none',
                          border: 'none',
                          transition: 'opacity 0.2s'
                        }}
                      >+</button>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* No results state */}
      {search && filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: '4rem', background: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border)', marginTop: '1rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🍕</div>
          <h3 style={{ marginBottom: '0.5rem' }}>No pizzas found</h3>
          <p style={{ color: 'var(--text-muted)' }}>Try a different search term or <button onClick={() => setSearch('')} style={{ color: 'var(--primary)', fontWeight: '600' }}>clear the search</button></p>
        </div>
      )}
    </div>
  );
};

export default Menu;
