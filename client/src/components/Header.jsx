import React, { useState } from 'react';
import { MagnifyingGlassIcon, ShoppingCartIcon, UserIcon, CameraIcon, WalletIcon } from '@heroicons/react/24/outline';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const Header = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const navigate = useNavigate();
    const { cartCount } = useCart();
    const { user } = useAuth();

    const handleSearch = (e) => {
        e.preventDefault();
        if (searchTerm.trim()) {
            navigate(`/medicine?search=${encodeURIComponent(searchTerm)}`);
        }
    };

    return (
        <header className="bg-white sticky top-0 z-50 shadow-sm">
            <div className="container mx-auto px-4 py-3 flex justify-between items-center gap-4">
                {/* Logo */}
                <Link to="/" className="flex items-center gap-2 shrink-0">
                    <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center text-white font-bold">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </div>
                    <span className="text-xl font-bold text-gray-800 tracking-tight hidden sm:block">
                        Medicine Delivery<br /><span className="text-gray-500 text-sm font-normal">App</span>
                    </span>
                </Link>

                {/* Search Bar */}
                <form onSubmit={handleSearch} className="flex-1 max-w-lg relative">
                    <input
                        type="text"
                        placeholder="Search medicines..."
                        className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </form>

                {/* Right Actions */}
                <div className="flex items-center gap-4 shrink-0">
                    <Link to="/wallet" className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors relative" title="My Wallet">
                        <WalletIcon className="w-6 h-6" />
                    </Link>
                    <Link to="/scan-medicine" className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors relative" title="Scan Medicine">
                        <CameraIcon className="w-6 h-6" />
                    </Link>
                    <Link to="/cart" className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors relative">
                        <ShoppingCartIcon className="w-6 h-6" />
                        {cartCount > 0 && (
                            <span className="absolute top-1 right-1 w-4 h-4 bg-blue-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full">
                                {cartCount}
                            </span>
                        )}
                    </Link>

                    {/* Profile Link */}
                    <Link to={user ? "/user" : "/login"} className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors relative" title={user ? "My Profile" : "Login"}>
                        <UserIcon className="w-6 h-6" />
                    </Link>
                </div>
            </div>
        </header>
    );
};

export default Header;
