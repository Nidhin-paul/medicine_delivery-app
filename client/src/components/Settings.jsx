import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Cog6ToothIcon, ShieldCheckIcon, BellIcon, CreditCardIcon } from '@heroicons/react/24/outline';
import { settingsAPI } from '../utils/api';

const Settings = () => {
    const [loading, setLoading] = useState(true);
    const [settings, setSettings] = useState({
        paymentGateways: {
            stripe: { enabled: true },
            paypal: { enabled: false }
        },
        maintenanceMode: false,
        notifications: {
            emailAlerts: true
        }
    });

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            const { data } = await settingsAPI.get();
            setSettings(data.data);
        } catch (error) {
            console.error("Failed to fetch settings", error);
        } finally {
            setLoading(false);
        }
    };

    const handleToggle = async (section, key, subKey = null) => {
        let newSettings = { ...settings };

        if (section === 'paymentGateways') {
            newSettings.paymentGateways = {
                ...newSettings.paymentGateways,
                [key]: {
                    ...newSettings.paymentGateways[key],
                    enabled: !newSettings.paymentGateways[key].enabled
                }
            };
        } else if (section === 'notifications') {
            newSettings.notifications = {
                ...newSettings.notifications,
                emailAlerts: !newSettings.notifications.emailAlerts
            };
        } else {
            newSettings[key] = !newSettings[key];
        }

        // Optimistic update
        setSettings(newSettings);

        try {
            await settingsAPI.update(newSettings);
        } catch (error) {
            console.error("Failed to update settings", error);
            // Revert on error (optional, but good practice)
            fetchSettings();
        }
    };

    if (loading) return <div className="p-8 text-center">Loading settings...</div>;

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                    <Cog6ToothIcon className="w-8 h-8 text-gray-600" />
                    Settings
                </h1>
                <Link to="/admin" className="text-blue-600 hover:underline">Back to Dashboard</Link>
            </div>

            <div className="grid md:grid-cols-2 gap-8 max-w-4xl">
                {/* General Settings */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                        <ShieldCheckIcon className="w-5 h-5 text-blue-500" />
                        System Settings
                    </h2>

                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="font-medium text-gray-900">Maintenance Mode</div>
                                <div className="text-sm text-gray-500">Temporarily disable access for users</div>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={settings.maintenanceMode}
                                    onChange={() => handleToggle('general', 'maintenanceMode')}
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                            </label>
                        </div>

                        <div className="pt-4 border-t border-gray-100">
                            <button className="text-red-600 hover:text-red-700 font-medium text-sm">Reset System Data</button>
                        </div>
                    </div>
                </div>

                {/* Notifications */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                        <BellIcon className="w-5 h-5 text-orange-500" />
                        Notifications
                    </h2>

                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="font-medium text-gray-900">Email Alerts</div>
                                <div className="text-sm text-gray-500">Receive emails for new orders</div>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={settings.notifications?.emailAlerts}
                                    onChange={() => handleToggle('notifications', 'emailAlerts')}
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                            </label>
                        </div>
                    </div>
                </div>

                {/* Payment Settings */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 col-span-full">
                    <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                        <CreditCardIcon className="w-5 h-5 text-green-500" />
                        Payment Gateways
                    </h2>
                    <div className="grid md:grid-cols-2 gap-6">
                        {/* Stripe */}
                        <div className="border border-gray-200 rounded-xl p-5 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition duration-200">
                            <div className="flex flex-col">
                                <span className="font-medium text-gray-800 text-lg">Stripe</span>
                                <span className="text-sm text-gray-500">Credit/Debit Card Payments</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className={`text-xs font-bold px-2 py-1 rounded uppercase ${settings.paymentGateways?.stripe?.enabled ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-500'}`}>
                                    {settings.paymentGateways?.stripe?.enabled ? 'Connected' : 'Disabled'}
                                </span>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={settings.paymentGateways?.stripe?.enabled}
                                        onChange={() => handleToggle('paymentGateways', 'stripe')}
                                        className="sr-only peer"
                                    />
                                    <div className="w-9 h-5 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-green-500"></div>
                                </label>
                            </div>
                        </div>

                        {/* PayPal */}
                        <div className="border border-gray-200 rounded-xl p-5 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition duration-200">
                            <div className="flex flex-col">
                                <span className="font-medium text-gray-800 text-lg">PayPal</span>
                                <span className="text-sm text-gray-500">Fast & Secure Payments</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className={`text-xs font-bold px-2 py-1 rounded uppercase ${settings.paymentGateways?.paypal?.enabled ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-500'}`}>
                                    {settings.paymentGateways?.paypal?.enabled ? 'Connected' : 'Disabled'}
                                </span>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={settings.paymentGateways?.paypal?.enabled}
                                        onChange={() => handleToggle('paymentGateways', 'paypal')}
                                        className="sr-only peer"
                                    />
                                    <div className="w-9 h-5 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-green-500"></div>
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Settings;
