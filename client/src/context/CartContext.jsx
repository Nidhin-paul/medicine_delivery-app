import React, { createContext, useState, useContext, useEffect } from 'react';
import { useAuth } from './AuthContext'; // Import useAuth to access the user

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
    // 1. Lazy initialization to fix refresh issue
    const [cartItems, setCartItems] = useState(() => {
        try {
            const savedCart = localStorage.getItem('cart');
            return savedCart ? JSON.parse(savedCart) : [];
        } catch (error) {
            console.error("Error loading cart from localStorage:", error);
            return [];
        }
    });

    // Access the user from AuthContext
    const { user } = useAuth();

    // Save cart to local storage whenever it changes
    useEffect(() => {
        localStorage.setItem('cart', JSON.stringify(cartItems));
    }, [cartItems]);

    const addToCart = (medicine) => {
        if (!user) {
            alert("Please login to add items to cart.");
            return;
        }
        setCartItems(prev => {
            const existing = prev.find(item => item._id === medicine._id);
            if (existing) {
                return prev.map(item =>
                    item._id === medicine._id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }
            return [...prev, { ...medicine, quantity: 1 }];
        });
    };

    const removeFromCart = (id) => {
        if (!user) {
            alert("Please login to update cart.");
            return;
        }
        setCartItems(prev => prev.filter(item => item._id !== id));
    };

    const updateQuantity = (id, quantity) => {
        if (!user) {
            alert("Please login to update cart.");
            return;
        }
        if (quantity < 1) {
            removeFromCart(id);
            return;
        }
        setCartItems(prev =>
            prev.map(item =>
                item._id === id ? { ...item, quantity } : item
            )
        );
    };

    const clearCart = () => {
        // Clearing usually happens on checkout which might already be protected, 
        // but adding check here for consistency.
        if (!user) return;
        setCartItems([]);
    };

    const cartTotal = cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
    const cartCount = cartItems.reduce((count, item) => count + item.quantity, 0);

    return (
        <CartContext.Provider value={{
            cartItems,
            addToCart,
            removeFromCart,
            updateQuantity,
            clearCart,
            cartTotal,
            cartCount
        }}>
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => {
    const context = useContext(CartContext);
    if (!context) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
};

export default CartContext;
