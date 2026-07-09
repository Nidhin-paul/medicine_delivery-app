import React, { useEffect, useState } from 'react';
import { authAPI } from '../utils/api';
import {
    WalletIcon,
    ArrowPathIcon,
    PlusIcon,
    ArrowDownLeftIcon,
    ArrowUpRightIcon,
    CreditCardIcon
} from '@heroicons/react/24/outline';

export default function Wallet() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchWallet = async () => {
        try {
            const { data } = await authAPI.getMe();
            setUser(data.data);
        } catch (error) {
            console.error("Failed to fetch wallet info", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWallet();
    }, []);

    const addFunds = () => {
        // In a real app, this would redirect to a payment gateway
        alert("This would open a payment gateway to add funds.");
    };

    if (loading) return (
        <div className="flex justify-center items-center min-h-screen">
            <ArrowPathIcon className="w-8 h-8 animate-spin text-blue-600" />
        </div>
    );

    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <h1 className="text-3xl font-bold text-gray-800 mb-8 flex items-center gap-3">
                <WalletIcon className="w-8 h-8 text-blue-600" />
                My Wallet
            </h1>

            <div className="grid md:grid-cols-3 gap-8">
                {/* Balance Card */}
                <div className="md:col-span-2 space-y-8">
                    <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <WalletIcon className="w-64 h-64" />
                        </div>
                        <div className="relative z-10">
                            <p className="text-blue-200 font-medium mb-2">Total Balance</p>
                            <h2 className="text-5xl font-bold mb-8">₹{user?.wallet?.balance?.toFixed(2) || '0.00'}</h2>

                            <div className="flex gap-4">
                                <button onClick={addFunds} className="bg-white text-blue-700 px-6 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-blue-50 transition-colors">
                                    <PlusIcon className="w-5 h-5" />
                                    Add Money
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Transactions */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                        <h3 className="text-xl font-bold text-gray-800 mb-6">Recent Transactions</h3>
                        <div className="space-y-4">
                            {user?.wallet?.transactions?.length > 0 ? (
                                [...user.wallet.transactions].reverse().map((tx, idx) => (
                                    <div key={idx} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.type === 'credit' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                                {tx.type === 'credit' ? <ArrowDownLeftIcon className="w-5 h-5" /> : <ArrowUpRightIcon className="w-5 h-5" />}
                                            </div>
                                            <div>
                                                <div className="font-bold text-gray-900">{tx.description}</div>
                                                <div className="text-xs text-gray-500">{new Date(tx.date).toLocaleDateString()}</div>
                                            </div>
                                        </div>
                                        <div className={`font-bold ${tx.type === 'credit' ? 'text-green-600' : 'text-red-600'}`}>
                                            {tx.type === 'credit' ? '+' : '-'}₹{Math.abs(tx.amount).toFixed(2)}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center text-gray-500 py-8">No transactions yet</div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Saved Cards Side */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 h-fit">
                    <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                        <CreditCardIcon className="w-6 h-6 text-gray-600" />
                        Saved Cards
                    </h3>

                    <div className="space-y-4">
                        {user?.savedCards?.length > 0 ? (
                            user.savedCards.map((card, idx) => (
                                <div key={idx} className="p-4 border border-gray-200 rounded-xl bg-gradient-to-br from-gray-800 to-gray-900 text-white relative overflow-hidden group">
                                    <div className="relative z-10">
                                        <div className="text-gray-400 text-xs mb-2">{card.brand || 'CARD'}</div>
                                        <div className="text-xl font-mono tracking-widest mb-4">**** **** **** {card.last4}</div>
                                        <div className="flex justify-between items-end">
                                            <div className="text-xs text-gray-400">
                                                <div>Expiry</div>
                                                <div>{card.expiry || '**/**'}</div>
                                            </div>
                                            <div className="text-sm font-medium">{card.name || 'User'}</div>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="text-gray-500 text-center py-4 text-sm">
                                No saved cards found. <br /> Save a card during checkout.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
