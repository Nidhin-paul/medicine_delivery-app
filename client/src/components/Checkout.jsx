import React, { useState } from 'react';
import { useCart } from '../context/CartContext';
import { ordersAPI, authAPI } from '../utils/api';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowLeftIcon, CreditCardIcon, BanknotesIcon, WalletIcon } from '@heroicons/react/24/outline';

export default function Checkout() {
    const { cartItems, cartTotal, clearCart } = useCart();
    const { user: authUser } = useAuth();
    const [user, setUser] = useState(authUser || {});
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [paymentMethod, setPaymentMethod] = useState('Card');
    const [saveCard, setSaveCard] = useState(false);
    const [cardDetails, setCardDetails] = useState({ number: '', expiry: '', cvv: '', name: '' });
    const [selectedSavedCard, setSelectedSavedCard] = useState(null);

    React.useEffect(() => {
        const fetchUserParams = async () => {
            try {
                const { data } = await authAPI.getMe();
                setUser(data.data);
            } catch (error) {
                console.error("Failed to refresh user data", error);
            }
        };
        fetchUserParams();
    }, []);

    const [shippingAddress, setShippingAddress] = useState({
        address: authUser?.address || '',
        city: '',
        state: '',
        country: '',
        zipCode: '',
        phone: authUser?.phone || '',
    });

    if (cartItems.length === 0) {
        navigate('/cart');
        return null;
    }

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setShippingAddress(prev => ({ ...prev, [name]: value }));
    };

    const calculateTotal = () => {
        const shipping = cartTotal > 100 ? 0 : 10;
        const tax = cartTotal * 0.05;
        return (cartTotal + shipping + tax).toFixed(2);
    };

    const handlePlaceOrder = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        // Prepare order data
        // Backend expects orderItems as [{ medicine: id, quantity: n }, ...]
        const orderItems = cartItems.map(item => ({
            medicine: item._id,
            quantity: item.quantity
        }));

        const orderData = {
            orderItems,
            shippingAddress,
            paymentMethod,
            saveCard: paymentMethod === 'Card' ? saveCard : false,
            cardDetails: paymentMethod === 'Card' ? (selectedSavedCard || { last4: cardDetails.number.slice(-4), ...cardDetails }) : null
        };

        try {
            const { data } = await ordersAPI.create(orderData);
            if (data.success) {
                clearCart();
                navigate('/order-success', { state: { orderId: data.data._id } });
            }
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.error || 'Failed to place order. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container mx-auto px-4 py-8 pb-20">
            <button onClick={() => navigate('/cart')} className="flex items-center gap-2 text-gray-500 hover:text-blue-600 mb-6 transition-colors">
                <ArrowLeftIcon className="w-5 h-5" />
                Back to Cart
            </button>

            <h1 className="text-3xl font-bold text-gray-800 mb-8">Checkout</h1>

            {error && (
                <div className="bg-red-50 text-red-500 p-4 rounded-xl mb-6 border border-red-100">
                    {error}
                </div>
            )}

            <div className="flex flex-col lg:flex-row gap-8">
                {/* Shipping Form */}
                <div className="flex-1">
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                        <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                            <span className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm">1</span>
                            Shipping Information
                        </h2>

                        <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Full Address</label>
                                <textarea
                                    required
                                    name="address"
                                    value={shippingAddress.address}
                                    onChange={handleInputChange}
                                    rows="2"
                                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                    placeholder="Street address, house number, etc."
                                ></textarea>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                                    <input
                                        required
                                        type="text"
                                        name="city"
                                        value={shippingAddress.city}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                                    <input
                                        required
                                        type="text"
                                        name="state"
                                        value={shippingAddress.state}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
                                    <input
                                        required
                                        type="text"
                                        name="country"
                                        value={shippingAddress.country}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Zip Code</label>
                                    <input
                                        required
                                        type="text"
                                        name="zipCode"
                                        value={shippingAddress.zipCode}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                                <input
                                    required
                                    type="tel"
                                    name="phone"
                                    value={shippingAddress.phone}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                />
                            </div>
                        </form>
                    </div>

                    {/* Payment Method Section */}
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm mt-6">
                        <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                            <span className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm">2</span>
                            Payment Method
                        </h2>

                        <div className="space-y-4">
                            {/* Wallet Option */}
                            <label className={`block border rounded-xl p-4 cursor-pointer transition-all ${paymentMethod === 'Wallet' ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' : 'border-gray-200 hover:border-gray-300'}`}>
                                <div className="flex items-center gap-3">
                                    <input type="radio" name="payment" value="Wallet" checked={paymentMethod === 'Wallet'} onChange={(e) => setPaymentMethod(e.target.value)} className="w-4 h-4 text-blue-600" />
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 font-medium text-gray-900">
                                            <WalletIcon className="w-5 h-5 text-purple-500" />
                                            Wallet Balance
                                        </div>
                                        <div className="text-sm text-gray-500 mt-1">Available: ₹{user.wallet?.balance?.toFixed(2) || '0.00'}</div>
                                    </div>
                                    {calculateTotal() > (user.wallet?.balance || 0) && paymentMethod === 'Wallet' && (
                                        <div className="text-xs font-bold text-red-500 bg-red-50 px-2 py-1 rounded">Insufficient Balance</div>
                                    )}
                                </div>
                            </label>

                            {/* Card Option */}
                            <label className={`block border rounded-xl p-4 cursor-pointer transition-all ${paymentMethod === 'Card' ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' : 'border-gray-200 hover:border-gray-300'}`}>
                                <div className="flex items-center gap-3">
                                    <input type="radio" name="payment" value="Card" checked={paymentMethod === 'Card'} onChange={(e) => setPaymentMethod(e.target.value)} className="w-4 h-4 text-blue-600" />
                                    <div className="flex items-center gap-2 font-medium text-gray-900">
                                        <CreditCardIcon className="w-5 h-5 text-gray-600" />
                                        Credit / Debit Card
                                    </div>
                                </div>

                                {paymentMethod === 'Card' && (
                                    <div className="mt-4 pl-7 space-y-4">
                                        {/* Saved Cards */}
                                        {user.savedCards?.length > 0 && (
                                            <div className="mb-4">
                                                <p className="text-sm font-medium text-gray-700 mb-2">Saved Cards</p>
                                                <div className="space-y-2">
                                                    {user.savedCards.map((card, idx) => (
                                                        <div key={idx} onClick={() => setSelectedSavedCard(card)} className={`p-3 border rounded-lg cursor-pointer text-sm flex items-center gap-2 ${selectedSavedCard === card ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
                                                            <div className={`w-3 h-3 rounded-full border ${selectedSavedCard === card ? 'bg-blue-500 border-blue-500' : 'border-gray-300'}`}></div>
                                                            <span>{card.brand || 'Card'} ending in {card.last4}</span>
                                                        </div>
                                                    ))}
                                                    <div onClick={() => setSelectedSavedCard(null)} className={`p-3 border rounded-lg cursor-pointer text-sm flex items-center gap-2 ${selectedSavedCard === null ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
                                                        <div className={`w-3 h-3 rounded-full border ${selectedSavedCard === null ? 'bg-blue-500 border-blue-500' : 'border-gray-300'}`}></div>
                                                        <span>Use a new card</span>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {!selectedSavedCard && (
                                            <div className="space-y-3">
                                                <input type="text" placeholder="Card Number" className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm" value={cardDetails.number} onChange={e => setCardDetails({ ...cardDetails, number: e.target.value })} />
                                                <div className="grid grid-cols-2 gap-3">
                                                    <input type="text" placeholder="MM/YY" className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm" value={cardDetails.expiry} onChange={e => setCardDetails({ ...cardDetails, expiry: e.target.value })} />
                                                    <input type="text" placeholder="CVV" className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm" value={cardDetails.cvv} onChange={e => setCardDetails({ ...cardDetails, cvv: e.target.value })} />
                                                </div>
                                                <input type="text" placeholder="Cardholder Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm" value={cardDetails.name} onChange={e => setCardDetails({ ...cardDetails, name: e.target.value })} />

                                                <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                                                    <input type="checkbox" checked={saveCard} onChange={e => setSaveCard(e.target.checked)} className="rounded text-blue-600" />
                                                    Save this card for future purchases
                                                </label>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </label>

                            {/* COD Option */}
                            <label className={`block border rounded-xl p-4 cursor-pointer transition-all ${paymentMethod === 'cod' ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' : 'border-gray-200 hover:border-gray-300'}`}>
                                <div className="flex items-center gap-3">
                                    <input type="radio" name="payment" value="cod" checked={paymentMethod === 'cod'} onChange={(e) => setPaymentMethod(e.target.value)} className="w-4 h-4 text-blue-600" />
                                    <div className="flex items-center gap-2 font-medium text-gray-900">
                                        <BanknotesIcon className="w-5 h-5 text-green-600" />
                                        Cash on Delivery
                                    </div>
                                </div>
                            </label>
                        </div>
                    </div>
                </div>

                {/* Order Summary */}
                <div className="lg:w-96 shrink-0 space-y-6">
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                        <h2 className="text-xl font-bold text-gray-800 mb-6">Order Summary</h2>

                        <div className="space-y-3 mb-6 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                            {cartItems.map(item => (
                                <div key={item._id} className="flex justify-between items-start text-sm">
                                    <div className="flex-1">
                                        <p className="font-medium text-gray-800">{item.name}</p>
                                        <p className="text-gray-500">Qty: {item.quantity}</p>
                                    </div>
                                    <p className="font-medium text-gray-900">₹{(item.price * item.quantity).toFixed(2)}</p>
                                </div>
                            ))}
                        </div>

                        <div className="border-t border-gray-100 pt-4 space-y-3">
                            <div className="flex justify-between text-gray-600">
                                <span>Subtotal</span>
                                <span>₹{cartTotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-gray-600">
                                <span>Shipping</span>
                                <span>{cartTotal > 100 ? 'Free' : '₹10.00'}</span>
                            </div>
                            <div className="flex justify-between text-gray-600">
                                <span>Tax (5%)</span>
                                <span>₹{(cartTotal * 0.05).toFixed(2)}</span>
                            </div>
                            <div className="border-t border-gray-100 pt-3 flex justify-between font-bold text-xl text-blue-600">
                                <span>Total</span>
                                <span>₹{calculateTotal()}</span>
                            </div>
                        </div>

                        <button
                            type="submit"
                            form="checkout-form"
                            disabled={loading}
                            className={`w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 ${loading ? 'opacity-75 cursor-not-allowed' : ''}`}
                        >
                            {loading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            ) : (
                                'Place Order'
                            )}
                        </button>
                    </div>

                    <div className="bg-blue-50 p-4 rounded-xl text-sm text-blue-700">
                        <p className="font-bold mb-1">Payment Method</p>
                        <p>Cash on Delivery (COD) is currently the only available payment method.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
