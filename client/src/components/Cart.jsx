import React, { useEffect, useState } from 'react';
import { useCart } from '../context/CartContext';
import { TrashIcon, ShoppingBagIcon, ArrowLeftIcon, ExclamationTriangleIcon, CheckBadgeIcon } from '@heroicons/react/24/outline';
import { Link, useNavigate } from 'react-router-dom';


export default function Cart() {
    const { cartItems, removeFromCart, updateQuantity, cartTotal, clearCart } = useCart();
    const navigate = useNavigate();
    const [interactions, setInteractions] = useState([]);
    const [checking, setChecking] = useState(false);



    // ... (rest of the empty cart logic remains same, skipping for brevity in replacement)

    if (cartItems.length === 0) {
        return (
            <div className="container mx-auto px-4 py-20 text-center">
                <div className="w-24 h-24 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6 text-blue-500">
                    <ShoppingBagIcon className="w-12 h-12" />
                </div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">Your cart is empty</h2>
                <p className="text-gray-500 mb-8">Looks like you haven't added any medicines yet.</p>
                <Link
                    to="/medicine"
                    className="inline-flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white font-medium py-3 px-8 rounded-xl shadow-lg shadow-blue-500/30 transition-all"
                >
                    <ArrowLeftIcon className="w-5 h-5" />
                    Start Shopping
                </Link>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-8 pb-20">
            <h1 className="text-3xl font-bold text-gray-800 mb-8">Shopping Cart</h1>



            <div className="flex flex-col lg:flex-row gap-8">
                {/* Cart Items */}
                <div className="flex-1 space-y-4">
                    {cartItems.map((item) => (
                        <div key={item._id} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex gap-4 items-center">
                            <div className="w-20 h-20 bg-gray-100 rounded-xl shrink-0 flex items-center justify-center overflow-hidden">
                                {item.image && item.image !== 'no-photo.jpg' ? (
                                    <img src={`http://localhost:5000/uploads/${item.image}`} alt={item.name} className="w-full h-full object-cover" />
                                ) : (
                                    <span className="text-blue-500 font-bold text-xs">Rx</span>
                                )}
                            </div>

                            <div className="flex-1">
                                <h3 className="font-bold text-gray-800 text-lg">{item.name}</h3>
                                <p className="text-sm text-gray-500">{item.category}</p>
                                <div className="text-blue-600 font-bold mt-1">₹{item.price?.toFixed(2)}</div>
                            </div>

                            <div className="flex items-center gap-3 bg-gray-50 rounded-lg p-1">
                                <button
                                    onClick={() => updateQuantity(item._id, item.quantity - 1)}
                                    className="w-8 h-8 flex items-center justify-center bg-white rounded-md shadow-sm text-gray-600 hover:bg-gray-100 font-bold"
                                >
                                    -
                                </button>
                                <span className="font-medium w-4 text-center">{item.quantity}</span>
                                <button
                                    onClick={() => updateQuantity(item._id, item.quantity + 1)}
                                    className="w-8 h-8 flex items-center justify-center bg-white rounded-md shadow-sm text-gray-600 hover:bg-gray-100 font-bold"
                                >
                                    +
                                </button>
                            </div>

                            <button
                                onClick={() => removeFromCart(item._id)}
                                className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors"
                                title="Remove Item"
                            >
                                <TrashIcon className="w-5 h-5" />
                            </button>
                        </div>
                    ))}

                    <div className="text-right">
                        <button
                            onClick={clearCart}
                            className="text-red-500 text-sm font-medium hover:underline"
                        >
                            Clear Cart
                        </button>
                    </div>
                </div>

                {/* Order Summary */}
                <div className="lg:w-96 shrink-0">
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-lg sticky top-24">
                        <h2 className="text-xl font-bold text-gray-800 mb-6">Order Summary</h2>

                        <div className="space-y-3 mb-6">
                            <div className="flex justify-between text-gray-600">
                                <span>Subtotal</span>
                                <span>₹{cartTotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-gray-600">
                                <span>Shipping</span>
                                <span className="text-green-600">Free</span>
                            </div>
                            <div className="border-t border-gray-100 pt-3 flex justify-between font-bold text-lg text-gray-900">
                                <span>Total</span>
                                <span>₹{cartTotal.toFixed(2)}</span>
                            </div>
                        </div>

                        <button
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2"
                            onClick={() => navigate('/checkout')}
                        >
                            Proceed to Checkout
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
