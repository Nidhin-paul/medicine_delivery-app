import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowUpTrayIcon,
    MagnifyingGlassIcon,
    HeartIcon,
    BeakerIcon,
    SparklesIcon,
    FaceSmileIcon,
    PlusIcon,
    ShoppingBagIcon
} from '@heroicons/react/24/outline';
import { authAPI, medicinesAPI } from '../utils/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { FaBell, FaInfoCircle, FaExclamationTriangle } from 'react-icons/fa';
import io from 'socket.io-client';

const Home = () => {
    const navigate = useNavigate();
    const { addToCart } = useCart();
    const { user } = useAuth();
    const [popularMedicines, setPopularMedicines] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);

    const categories = [
        { name: 'Pain Relief', icon: BeakerIcon },
        { name: 'Diabetes Care', icon: ArrowUpTrayIcon },
        { name: 'Wellness', icon: HeartIcon },
        { name: 'Skin Care', icon: SparklesIcon },
        { name: 'Baby Care', icon: FaceSmileIcon },
    ];

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch popular medicines
                const { data: popularData } = await medicinesAPI.getAll();
                const meds = Array.isArray(popularData) ? popularData : popularData.data || [];
                setPopularMedicines(meds.slice(0, 4));

                // Fetch notifications
                if (user) {
                    const { data: notifData } = await authAPI.getNotifications();
                    setNotifications(notifData.data || []);
                }
            } catch (error) {
                console.error("Error fetching home data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();

        // Socket connection
        if (user) {
            const socket = io('http://localhost:5000', {
                query: { userId: user._id, role: user.role }
            });

            socket.on('new_system_alert', (alert) => {
                setNotifications(prev => [alert, ...prev]);
            });

            socket.on('delete_system_alert', (data) => {
                setNotifications(prev => prev.filter(alert => alert._id !== data.id));
            });

            return () => socket.disconnect();
        }
    }, [user]);

    const handleAddToCart = (e, med) => {
        e.stopPropagation();
        addToCart(med);
        alert(`${med.name} added to cart!`);
    };

    const isPurple = user?.role === 'admin';
    const t = {
        bgGradient: isPurple ? 'from-violet-50 to-violet-200' : 'from-blue-50 to-blue-200',
        btn: isPurple ? 'bg-violet-600 hover:bg-violet-700 shadow-violet-500/30' : 'bg-blue-500 hover:bg-blue-600 shadow-blue-500/30',
        blob1: isPurple ? 'bg-violet-300/30' : 'bg-blue-300/30',
        blob2: isPurple ? 'bg-violet-200/40' : 'bg-blue-200/40',
        iconBg: isPurple ? 'bg-violet-50 text-violet-600 group-hover:bg-violet-600' : 'bg-blue-50 text-blue-500 group-hover:bg-blue-500',
        textLink: isPurple ? 'text-violet-600' : 'text-blue-600',
        loader: isPurple ? 'border-violet-600' : 'border-blue-500',
        cardPhotoBg: isPurple ? 'bg-violet-50' : 'bg-blue-50',
        cardBorder: isPurple ? 'border-violet-200' : 'border-blue-200',
        cardText: isPurple ? 'text-violet-300' : 'text-blue-300',
        cardBtn: isPurple ? 'bg-violet-600' : 'bg-blue-500'
    };

    return (
        <div className="bg-white min-h-screen pb-20">
            {/* Hero Section */}
            <section className={`bg-gradient-to-br ${t.bgGradient} pt-12 pb-24 px-4 relative overflow-hidden`}>
                <div className="container mx-auto relative z-10 grid md:grid-cols-2 gap-8 items-center">
                    <div className="text-left space-y-6">
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-800 leading-tight">
                            Order Medicines<br />Delivered to<br />Your Doorstep
                        </h1>

                        <div className="flex flex-col sm:flex-row gap-4 pt-4">
                            <button
                                onClick={() => navigate('/medicine')}
                                className={`flex items-center justify-center gap-2 text-white font-medium py-3 px-8 rounded-lg shadow-lg transition-all transform hover:scale-105 ${t.btn}`}
                            >
                                Browse Medicines
                            </button>
                        </div>
                    </div>
                    {/* Abstract Decorative Shapes replicating the image feel */}
                    <div className={`hidden md:block absolute right-[-5%] top-1/2 -translate-y-1/2 w-96 h-96 rounded-full blur-3xl ${t.blob1}`}></div>
                    <div className={`hidden md:block absolute right-[10%] bottom-[-10%] w-64 h-64 rounded-full blur-2xl ${t.blob2}`}></div>
                </div>
            </section>

            {/* Notifications Section */}
            {notifications.length > 0 && user && (
                <div className="container mx-auto px-4 mt-8 mb-4">
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className={`p-4 border-b border-gray-100 flex items-center gap-2 ${t.cardPhotoBg}`}>
                            <FaBell className={`${t.textLink}`} />
                            <h3 className="font-bold text-gray-800">System Alerts</h3>
                        </div>
                        <div className="divide-y divide-gray-100">
                            {notifications.slice(0, 2).map(notif => (
                                <div key={notif._id} className="p-4 flex gap-4 hover:bg-gray-50 transition-colors">
                                    <div className={`mt-1 p-2 rounded-full h-fit shrink-0 ${notif.type === 'ALERT' ? 'bg-red-100 text-red-600' :
                                        t.cardPhotoBg.replace('bg-', 'bg-').replace('50', '100').replace(isPurple ? 'violet' : 'blue', isPurple ? 'text-violet-600' : 'text-blue-600')
                                        }`}>
                                        {notif.type === 'ALERT' ? <FaExclamationTriangle size={14} /> : <FaInfoCircle size={14} />}
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                                            {notif.title}
                                            <span className="text-xs font-normal text-gray-400">• {new Date(notif.createdAt).toLocaleDateString()}</span>
                                        </h4>
                                        <p className="text-gray-600 text-sm mt-1">{notif.message}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Categories Section */}
            <section className="container mx-auto px-4 -mt-10 relative z-20 mb-12">
                <h2 className="text-2xl font-bold text-gray-800 mb-6">Categories</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                    {categories.map((cat, idx) => (
                        <div
                            key={idx}
                            onClick={() => navigate(`/medicine?category=${encodeURIComponent(cat.name)}`)}
                            className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow flex flex-col items-center justify-center gap-4 group cursor-pointer"
                        >
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center group-hover:text-white transition-colors ${t.iconBg}`}>
                                <cat.icon className="w-6 h-6" />
                            </div>
                            <span className="text-sm font-medium text-gray-700">{cat.name}</span>
                        </div>
                    ))}
                </div>
            </section>

            {/* Popular Medicines Section */}
            <section className="container mx-auto px-4 pb-12">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-800">Popular Medicines</h2>
                    <button onClick={() => navigate('/medicine')} className={`${t.textLink} font-medium hover:underline`}>See All</button>
                </div>

                {loading ? (
                    <div className="flex justify-center py-12">
                        <div className={`animate-spin rounded-full h-8 w-8 border-b-2 ${t.loader}`}></div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                        {popularMedicines.map((med) => (
                            <div
                                key={med._id || med.id}
                                onClick={() => navigate('/medicine')}
                                className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg transition-all cursor-pointer group flex flex-col h-full"
                            >
                                <div className={`aspect-square rounded-xl mb-4 flex items-center justify-center relative overflow-hidden shrink-0 ${t.cardPhotoBg}`}>
                                    {med.image && med.image !== 'no-photo.jpg' ? (
                                        <img src={`http://localhost:5000/uploads/${med.image}`} alt={med.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className={`w-20 h-24 bg-white/80 rounded border-2 flex flex-col items-center justify-center ${t.cardBorder}`}>
                                            <div className={`w-full h-2 mb-1 ${t.cardPhotoBg.replace('bg-', 'bg-').replace('50', '200')}`}></div>
                                            <div className={`text-xs font-bold ${t.cardText}`}>MED</div>
                                        </div>
                                    )}
                                    <button
                                        onClick={(e) => handleAddToCart(e, med)}
                                        className={`absolute bottom-2 right-2 p-2 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg hover:scale-110 active:scale-95 ${t.cardBtn}`}
                                    >
                                        <PlusIcon className="w-5 h-5" />
                                    </button>
                                </div>
                                <div className="flex flex-col flex-grow">
                                    <h3 className="text-lg font-bold text-gray-800 truncate" title={med.name}>{med.name}</h3>
                                    <p className="text-sm text-gray-500 mb-2 line-clamp-1">{med.description}</p>
                                    <div className="mt-auto flex items-center gap-2">
                                        <span className="text-lg font-bold text-gray-900">₹{med.price.toFixed(2)}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
};

export default Home;
