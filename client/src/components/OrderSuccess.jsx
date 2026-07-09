import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { CheckCircleIcon } from '@heroicons/react/24/solid';

export default function OrderSuccess() {
    const navigate = useNavigate();
    const location = useLocation();
    // const orderId = location.state?.orderId; 

    // Redirect if accessed directly without state (though mostly harmless)
    // useEffect(() => {
    //   if (!location.state?.orderId) navigate('/');
    // }, [navigate, location]);

    return (
        <div className="min-h-[70vh] flex flex-col items-center justify-center p-4 text-center">
            <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-6 text-green-500 animate-bounce">
                <CheckCircleIcon className="w-16 h-16" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Order Placed Successfully!</h1>
            <p className="text-gray-500 max-w-md mb-8">
                Thank you for your purchase. Your order has been received and is being processed.
                You can track its status in your orders page.
            </p>
            <div className="flex gap-4">
                <button
                    onClick={() => navigate('/order')}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-8 rounded-xl shadow-lg shadow-blue-600/30 transition-all"
                >
                    View My Orders
                </button>
                <button
                    onClick={() => navigate('/')}
                    className="bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 font-medium py-3 px-8 rounded-xl transition-all"
                >
                    Continue Shopping
                </button>
            </div>
        </div>
    );
}
