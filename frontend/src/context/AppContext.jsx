import { createContext, useState, useEffect } from 'react';

export const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  
  useEffect(() => {
    // Check local storage for existing session
    const storedUser = localStorage.getItem('user');
    const storedCart = localStorage.getItem('cart');
    
    if (storedUser) setUser(JSON.parse(storedUser));
    if (storedCart) setCart(JSON.parse(storedCart));
  }, []);

  const loginUser = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };
  
  const logoutUser = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  const addToCart = (pizza) => {
    setCart((prevCart) => {
      // Find item with matching ID and EXACT matching customization
      const existing = prevCart.find(item => 
        item._id === pizza._id && 
        JSON.stringify(item.customization || null) === JSON.stringify(pizza.customization || null)
      );

      let newCart;
      if (existing) {
        newCart = prevCart.map(item => 
          (item._id === pizza._id && JSON.stringify(item.customization || null) === JSON.stringify(pizza.customization || null))
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      } else {
        newCart = [...prevCart, { ...pizza, quantity: 1 }];
      }
      localStorage.setItem('cart', JSON.stringify(newCart));
      return newCart;
    });
  };

  const decreaseQuantity = (pizzaId, customization = null) => {
    setCart((prevCart) => {
      const existing = prevCart.find(item => 
        item._id === pizzaId && 
        JSON.stringify(item.customization || null) === JSON.stringify(customization || null)
      );
      
      if (!existing) return prevCart;
      
      let newCart;
      if (existing.quantity > 1) {
        newCart = prevCart.map(item => 
          (item._id === pizzaId && JSON.stringify(item.customization || null) === JSON.stringify(customization || null))
            ? { ...item, quantity: item.quantity - 1 } 
            : item
        );
      } else {
        newCart = prevCart.filter(item => 
          !(item._id === pizzaId && JSON.stringify(item.customization || null) === JSON.stringify(customization || null))
        );
      }
      localStorage.setItem('cart', JSON.stringify(newCart));
      return newCart;
    });
  };
  
  const removeFromCart = (pizzaId, customization = null) => {
    setCart((prevCart) => {
      const newCart = prevCart.filter(item => 
        !(item._id === pizzaId && JSON.stringify(item.customization || null) === JSON.stringify(customization || null))
      );
      localStorage.setItem('cart', JSON.stringify(newCart));
      return newCart;
    });
  };

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem('cart');
  };

  return (
    <AppContext.Provider value={{ user, cart, loginUser, logoutUser, addToCart, removeFromCart, decreaseQuantity, clearCart }}>
      {children}
    </AppContext.Provider>
  );
};
