import React, { useEffect, useState } from 'react';
import { ordersAPI } from '../utils/api';
import { ClockIcon, CheckCircleIcon, XCircleIcon, TruckIcon } from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router-dom';

export default function OrderManagement() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const { data } = await ordersAPI.getMyOrders();
        // data.data contains the array of orders based on backend response
        setOrders(data.data || []);
      } catch (err) {
        console.error("Failed to fetch orders:", err);
        setError("Failed to load your orders. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;

    try {
      await ordersAPI.cancel(orderId);
      // Update UI locally
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status: 'cancelled' } : o));
      alert("Order cancelled successfully.");
    } catch (err) {
      console.error("Failed to cancel order:", err);
      alert(err.response?.data?.error || "Failed to cancel order.");
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'delivered': return 'bg-green-100 text-green-700 border-green-200';
      case 'shipped': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'cancelled': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'delivered': return <CheckCircleIcon className="w-5 h-5" />;
      case 'shipped': return <TruckIcon className="w-5 h-5" />;
      case 'cancelled': return <XCircleIcon className="w-5 h-5" />;
      default: return <ClockIcon className="w-5 h-5" />;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8 text-center text-red-500">
        <p>{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 pb-20">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">My Orders</h1>

      {orders.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
            <ClockIcon className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-bold text-gray-700 mb-2">No orders found</h2>
          <p className="text-gray-500 mb-6">You haven't placed any orders yet.</p>
          <button
            onClick={() => navigate('/medicine')}
            className="px-6 py-3 bg-blue-500 text-white font-medium rounded-xl hover:bg-blue-600 transition-colors"
          >
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <div key={order._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
              {/* Order Header */}
              <div className="bg-gray-50 px-6 py-4 flex flex-wrap gap-4 justify-between items-center border-b border-gray-100">
                <div className="flex gap-4 items-center">
                  <span className="font-bold text-gray-700">#{order._id.substring(order._id.length - 8).toUpperCase()}</span>
                  <span className="text-sm text-gray-500">{new Date(order.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                </div>
                <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(order.status)}`}>
                  {getStatusIcon(order.status)}
                  <span className="capitalize">{order.status}</span>
                </div>
              </div>

              {/* Order Body */}
              <div className="p-6">
                <div className="flex flex-col md:flex-row gap-8">
                  {/* Items */}
                  <div className="flex-1 space-y-4">
                    {order.orderItems.map((item, idx) => (
                      <div key={idx} className="flex gap-4 items-center">
                        <div className="w-16 h-16 bg-gray-100 rounded-lg shrink-0 flex items-center justify-center overflow-hidden border border-gray-200">
                          {item.image && item.image !== 'no-photo.jpg' ? (
                            <img src={`http://localhost:5000/uploads/${item.image}`} alt={item.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-xs text-gray-400">IMG</span>
                          )}
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-800">{item.name}</h4>
                          <div className="text-sm text-gray-500">Qty: {item.quantity} × ₹{item.price?.toFixed(2)}</div>
                        </div>
                        <div className="ml-auto font-bold text-gray-700">
                          ₹{(item.quantity * item.price).toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Summary Info */}
                  <div className="md:w-64 shrink-0 flex flex-col justify-center space-y-2 border-t md:border-t-0 md:border-l border-gray-100 pt-4 md:pt-0 md:pl-8">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Payment:</span>
                      <span className="font-medium capitalize">{order.paymentMethod}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Shipping:</span>
                      <span className="font-medium">₹{order.shippingPrice?.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Tax:</span>
                      <span className="font-medium">₹{order.taxPrice?.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold text-blue-600 border-t border-gray-100 pt-2 mt-2">
                      <span>Total:</span>
                      <span>₹{order.totalPrice?.toFixed(2)}</span>
                    </div>

                    <div className="flex flex-col gap-3 mt-4">
                      {/* Track Button */}
                      {order.status !== 'cancelled' && (
                        <button
                          onClick={() => navigate(`/order/track/${order._id}`)}
                          className="w-full py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors font-medium text-sm flex items-center justify-center gap-2"
                        >
                          <TruckIcon className="w-4 h-4" />
                          Track Delivery
                        </button>
                      )}

                      {/* Cancel Button */}
                      {order.status === 'pending' && (
                        <button
                          onClick={() => handleCancelOrder(order._id)}
                          className="w-full py-2 border border-red-500 text-red-500 rounded-lg hover:bg-red-50 transition-colors font-medium text-sm"
                        >
                          Cancel Order
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}