import { Link, useLocation } from 'react-router-dom';
import { useContext, useState, useEffect } from 'react';
import { AppContext } from '../context/AppContext';

const Navbar = () => {
  const location = useLocation();
  const { cart, user, logoutUser } = useContext(AppContext);
  const [menuOpen, setMenuOpen] = useState(false);

  // Close mobile menu on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const isActive = (path) => location.pathname === path ? 'active' : '';
  const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <nav className="navbar">
      <Link to={user?.isAdmin ? "/admin" : "/"} className="nav-brand">
        🍕 Slice
      </Link>

      {/* Hamburger toggle — visible on mobile only */}
      <button
        className="nav-toggle"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle navigation"
      >
        <span></span>
        <span></span>
        <span></span>
      </button>

      <div className={`nav-links${menuOpen ? ' open' : ''}`}>
        {!user?.isAdmin && <Link to="/" className={isActive('/')}>Home</Link>}
        {!user?.isAdmin && <Link to="/menu" className={isActive('/menu')}>Menu</Link>}

        {user ? (
          <>
            {!user.isAdmin && <Link to="/dashboard" className={isActive('/dashboard')}>Dashboard</Link>}
            {user.isAdmin && <Link to="/admin" className={isActive('/admin')} style={{ color: 'var(--accent)' }}>Admin Dashboard</Link>}
            <span style={{ color: 'var(--text-muted)' }}>Hi, {user.username}</span>
            <button onClick={logoutUser} style={{ color: 'var(--primary)' }}>Logout</button>
          </>
        ) : (
          <Link to="/login" className={isActive('/login')}>Login</Link>
        )}

        {!user?.isAdmin && <Link to="/cart" className="nav-cart-btn">Cart ({totalItems})</Link>}
      </div>
    </nav>
  );
};

export default Navbar;
