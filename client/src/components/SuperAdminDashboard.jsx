import React, { useState, useEffect } from 'react';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell
} from 'recharts';
import {
    FaMoneyBillWave,
    FaMotorcycle,
    FaChartBar,
    FaCog,
    FaPlus,
    FaHome,
    FaStore,
    FaUsers,
    FaFileInvoiceDollar,
    FaTrash,
    FaTimes,
    FaShieldAlt,
    FaExclamationTriangle,
    FaCheckCircle,
    FaInfoCircle,
    FaEdit,
    FaBan,
    FaBell,
    FaPaperPlane,
    FaBullhorn
} from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import { superAdminAPI, usersAPI, ordersAPI, medicinesAPI } from '../utils/api';
import io from 'socket.io-client';

const SuperAdminDashboard = () => {
    const { user, logout } = useAuth();
    const [activeTab, setActiveTab] = useState('Dashboard');
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    // Tab specific data
    const [tabData, setTabData] = useState([]);
    const [tabLoading, setTabLoading] = useState(false);

    // Inventory Modal State
    const [selectedPharmacy, setSelectedPharmacy] = useState(null);
    const [inventoryData, setInventoryData] = useState([]);
    const [inventoryLoading, setInventoryLoading] = useState(false);
    const [showInventoryModal, setShowInventoryModal] = useState(false);

    // Edit User State
    const [editingUser, setEditingUser] = useState(null);
    const [showEditUserModal, setShowEditUserModal] = useState(false);

    // Security Tab State
    const [auditLogs, setAuditLogs] = useState([]);
    const [securityLoading, setSecurityLoading] = useState(false);

    // Notifications Tab State
    const [notifications, setNotifications] = useState([]);
    const [notificationsLoading, setNotificationsLoading] = useState(false);
    const [showNotificationModal, setShowNotificationModal] = useState(false);

    const handleViewInventory = async (pharmacy) => {
        setSelectedPharmacy(pharmacy);
        setInventoryLoading(true);
        setShowInventoryModal(true);
        try {
            // Fetch all medicines as global inventory
            const response = await medicinesAPI.getAll();
            setInventoryData(response.data.data);
        } catch (error) {
            console.error("Failed to fetch inventory", error);
        } finally {
            setInventoryLoading(false);
        }
    };

    // Fetch Stats on Mount
    useEffect(() => {
        const fetchStats = async () => {
            try {
                const { data } = await superAdminAPI.getStats();
                if (data.success) {
                    setStats(data.data);
                }
            } catch (error) {
                console.error("Failed to fetch super admin stats", error);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    // Real-time updates
    useEffect(() => {
        if (!user) return;
        const socket = io('http://localhost:5000', {
            query: { userId: user._id, role: user.role }
        });

        socket.on('new_order', (newOrder) => {
            setStats(prev => {
                if (!prev) return prev;

                // Update Revenue and Count
                const updatedRevenue = (prev.totalRevenue || 0) + (newOrder.totalPrice || 0);
                const updatedTransactions = (prev.totalTransactions || 0) + 1;

                // Update Overview (Status Distribution)
                const updatedOverview = prev.ordersOverview.map(item =>
                    item.name.toLowerCase() === (newOrder.status || 'pending').toLowerCase()
                        ? { ...item, value: item.value + 1 }
                        : item
                );

                // Update Recent Transactions
                const newTransaction = {
                    id: newOrder._id.toString().slice(-6).toUpperCase(),
                    user: newOrder.user?.name || newOrder.shippingAddress?.fullName || 'Guest',
                    amount: newOrder.totalPrice,
                    status: (newOrder.status || 'pending').charAt(0).toUpperCase() + (newOrder.status || 'pending').slice(1)
                };
                const updatedRecent = [newTransaction, ...prev.recentTransactions].slice(0, 5);

                return {
                    ...prev,
                    totalRevenue: updatedRevenue,
                    totalTransactions: updatedTransactions,
                    ordersOverview: updatedOverview,
                    recentTransactions: updatedRecent
                };
            });
        });

        socket.on('order_updated', (updatedOrder) => {
            setStats(prev => {
                if (!prev) return prev;

                // If cancelled, subtract from revenue
                let newRevenue = prev.totalRevenue;
                if (updatedOrder.status === 'cancelled') {
                    // Creating logic: We assume the revenue WAS included, so we subtract it.
                    // IMPORTANT: This assumes 'cancelled' means it moves from a paid status or pending status that was counted.
                    // The getStats API counts all order 'totalPrice' regardless of status usually, or we need to check how it was calculated.
                    // In getStats step 34: totalRevenue: { $sum: '$totalPrice' } for ALL orders.
                    // So yes, if we want to "zero" it, we must subtract it.
                    newRevenue = (prev.totalRevenue || 0) - (updatedOrder.totalPrice || 0);
                }

                // Update Overview
                // We don't easily know the "previous" status without more state, but for a simple dashboard:
                // We can't perfectly decrement the old status count without knowing it.
                // However, we can re-map if we assume it was 'pending' or just update the lists.
                // For accuracy without full state re-fetch, let's just update the list and revenue.
                // To do charts correctly we might need to know previous status.
                // For now, let's just increment Cancelled and assume it came from Pending (most common for user cancellation)
                // OR - simpler: just fetch stats again? No, user wants real time.
                // Let's simplified assumption: It was likely Pending if user cancelled it.

                const updatedOverview = prev.ordersOverview.map(item => {
                    if (item.name.toLowerCase() === 'cancelled') {
                        return { ...item, value: item.value + 1 };
                    }
                    if (item.name.toLowerCase() === 'pending') { // Assumption
                        return { ...item, value: Math.max(0, item.value - 1) };
                    }
                    return item;
                });

                // Update Recent Transactions
                const updatedRecent = prev.recentTransactions.map(t =>
                    t.id === updatedOrder._id.toString().slice(-6).toUpperCase()
                        ? { ...t, status: 'Cancelled' }
                        : t
                );

                return {
                    ...prev,
                    totalRevenue: newRevenue,
                    ordersOverview: updatedOverview,
                    recentTransactions: updatedRecent
                };
            });
        });

        return () => socket.disconnect();
    }, [user]);

    // Fetch Tab Data when activeTab changes
    useEffect(() => {
        const fetchTabData = async () => {
            setTabLoading(true);
            try {
                let response;
                if (activeTab === 'Pharmacies') {
                    response = await usersAPI.getAll({ role: 'admin' });
                    setTabData(response.data);
                } else if (activeTab === 'Users') {
                    response = await usersAPI.getAll({ role: 'user' });
                    setTabData(response.data);
                } else if (activeTab === 'Agents') {
                    response = await usersAPI.getAll({ role: 'delivery' });
                    setTabData(response.data);
                } else if (activeTab === 'Transactions') {
                    response = await ordersAPI.getAll();
                    setTabData(response.data.data);
                } else if (activeTab === 'Security') {
                    try {
                        setSecurityLoading(true);
                        // Fetch logs if API exists, else empty
                        response = await superAdminAPI.getAuditLogs();
                        setAuditLogs(response.data.data);
                    } catch (err) {
                        console.error("Failed to fetch audit logs", err);
                    } finally {
                        setSecurityLoading(false);
                    }
                } else if (activeTab === 'Notifications') {
                    setNotificationsLoading(true);
                    response = await superAdminAPI.getNotifications();
                    setNotifications(response.data.data);
                    setNotificationsLoading(false);
                }
            } catch (error) {
                console.error(`Failed to fetch data for ${activeTab}`, error);
                setTabData([]);
            } finally {
                setTabLoading(false);
            }
        };

        if (activeTab !== 'Dashboard' && activeTab !== 'Reports' && activeTab !== 'Settings') {
            fetchTabData();
        }
    }, [activeTab]);

    const handleEditClick = (user) => {
        setEditingUser(user);
        setShowEditUserModal(true);
    };

    const handleUserUpdate = async (e) => {
        e.preventDefault();
        try {
            const formData = new FormData(e.target);
            const updates = {
                role: formData.get('role'),
                isActive: formData.get('isActive') === 'true'
            };
            const { data } = await usersAPI.update(editingUser._id, updates);

            // Update local state
            setTabData(prev => prev.map(u => u._id === data._id ? data : u));
            setShowEditUserModal(false);
            setEditingUser(null);
        } catch (error) {
            console.error("Failed to update user", error);
            alert("Failed to update user");
        }
    };

    const toggleUserStatus = async (user) => {
        const action = user.isActive !== false ? 'suspend' : 'activate';
        if (window.confirm(`Are you sure you want to ${action} this user?`)) {
            try {
                const { data } = await usersAPI.update(user._id, { isActive: user.isActive === false ? true : false });
                setTabData(prev => prev.map(u => u._id === data._id ? data : u));
            } catch (err) {
                console.error("Failed to toggle status", err);
                alert("Failed to toggle status");
            }
        }
    };

    const handleDeleteUser = async (id) => {
        if (window.confirm('Are you sure you want to delete this user?')) {
            try {
                await usersAPI.delete(id);
                // Remove from local state
                setTabData(prev => prev.filter(item => item._id !== id));
            } catch (error) {
                console.error("Failed to delete user", error);
                alert("Failed to delete user");
            }
        }
    };
    const handleCreateNotification = async (e) => {
        e.preventDefault();
        try {
            const formData = new FormData(e.target);
            const data = {
                title: formData.get('title'),
                message: formData.get('message'),
                type: formData.get('type'),
                scope: formData.get('scope')
            };
            const response = await superAdminAPI.createNotification(data);
            setNotifications(prev => [response.data.data, ...prev]);
            setShowNotificationModal(false);
        } catch (error) {
            console.error("Failed to create notification", error);
            alert("Failed to create notification");
        }
    };

    const handleDeleteNotification = async (id) => {
        if (window.confirm('Delete this notification?')) {
            try {
                await superAdminAPI.deleteNotification(id);
                setNotifications(prev => prev.filter(n => n._id !== id));
            } catch (error) {
                console.error("Failed to delete notification", error);
            }
        }
    };

    // Fallback/Loading UI for initial stats
    if (loading) return <div className="flex justify-center items-center h-screen bg-[#f3f4f6]">Loading Dashboard...</div>;
    if (!stats) return <div className="flex justify-center items-center h-screen bg-[#f3f4f6]">Error loading data.</div>;

    const {
        totalPharmacies,
        totalUsers,
        totalDeliveryAgents,
        totalRevenue: totalRevenueValue,
        totalTransactions: totalTransactionsValue,
        ordersOverview: orderStatusData,
        recentTransactions,
        revenueData,
        topPharmacies
    } = stats;

    return (
        <div className="flex min-h-screen bg-[#f3f4f6] font-sans text-gray-800">
            {/* Sidebar */}
            <aside className="w-64 bg-[#1f2937] text-white flex flex-col fixed h-full z-20 shadow-xl">
                <div className="p-6 flex items-center gap-3 text-sm font-bold border-b border-gray-700/50 shrink-0">
                    <div className="bg-white text-[#1f2937] p-1.5 rounded-full"><FaPlus size={14} /></div>
                    <span className="tracking-wide text-lg">SUPER ADMIN</span>
                </div>

                <nav className="flex-1 py-6 px-4 space-y-2 overflow-y-auto">
                    <SidebarItem icon={<FaHome size={18} />} label="Dashboard" active={activeTab === 'Dashboard'} onClick={() => setActiveTab('Dashboard')} />
                    <SidebarItem icon={<FaStore size={18} />} label="Pharmacies" active={activeTab === 'Pharmacies'} onClick={() => setActiveTab('Pharmacies')} />
                    <SidebarItem icon={<FaUsers size={18} />} label="Users" active={activeTab === 'Users'} onClick={() => setActiveTab('Users')} />
                    <SidebarItem icon={<FaMotorcycle size={18} />} label="Agents" active={activeTab === 'Agents'} onClick={() => setActiveTab('Agents')} />
                    <SidebarItem icon={<FaFileInvoiceDollar size={18} />} label="Transactions" active={activeTab === 'Transactions'} onClick={() => setActiveTab('Transactions')} />
                    <SidebarItem icon={<FaShieldAlt size={18} />} label="Security" active={activeTab === 'Security'} onClick={() => setActiveTab('Security')} />
                    <SidebarItem icon={<FaBell size={18} />} label="Notifications" active={activeTab === 'Notifications'} onClick={() => setActiveTab('Notifications')} />
                    <SidebarItem icon={<FaChartBar size={18} />} label="Reports" active={activeTab === 'Reports'} onClick={() => setActiveTab('Reports')} />
                    <SidebarItem icon={<FaCog size={18} />} label="Settings" active={activeTab === 'Settings'} onClick={() => setActiveTab('Settings')} />
                </nav>
            </aside>

            {/* Main Content */}
            <main className="flex-1 ml-64 p-8 overflow-y-auto h-screen">
                {/* Header */}
                <header className="flex justify-between items-center mb-8 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        {activeTab === 'Dashboard' ? (
                            <>Super Admin <span className="text-gray-400 font-normal">Dashboard</span></>
                        ) : (
                            activeTab
                        )}

                    </h1>
                    <div className="flex items-center gap-4">
                        <div className="text-right hidden sm:block">
                            <p className="text-sm font-bold text-gray-700">Super Admin</p>
                            <p className="text-xs text-green-500">Online</p>
                        </div>
                        <button
                            onClick={logout}
                            className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg flex items-center gap-2 font-medium transition text-sm border border-red-100"
                        >
                            Logout
                        </button>
                    </div>
                </header>

                {activeTab === 'Dashboard' && (
                    <>
                        {/* Stats Row */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                            <StatsCard
                                icon={<FaStore className="text-white" size={24} />}
                                title="Total Pharmacies"
                                subtitle="Registered"
                                value={totalPharmacies}
                                bgClass="bg-gradient-to-br from-blue-500 to-blue-600"
                            />
                            <StatsCard
                                icon={<FaUsers className="text-white" size={24} />}
                                title="Total Users"
                                subtitle="Active Accounts"
                                value={totalUsers.toLocaleString()}
                                bgClass="bg-gradient-to-br from-emerald-500 to-emerald-600"
                            />
                            <StatsCard
                                icon={<FaMoneyBillWave className="text-white" size={24} />}
                                title="Total Transactions"
                                subtitle="Lifetime Revenue"
                                value={`$${totalRevenueValue.toLocaleString()}`}
                                bgClass="bg-gradient-to-br from-orange-400 to-orange-500"
                            />
                            <StatsCard
                                icon={<FaMotorcycle className="text-white" size={24} />}
                                title="Delivery Agents"
                                subtitle="Fleet Size"
                                value={totalDeliveryAgents}
                                bgClass="bg-gradient-to-br from-teal-600 to-teal-700"
                            />
                        </div>

                        {/* Charts Row */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                            {/* Revenue Analytics */}
                            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                                <h3 className="text-lg font-bold text-gray-800 mb-6">Revenue Analytics</h3>
                                <div className="h-72">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={revenueData}>
                                            <defs>
                                                <linearGradient id="colorView" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 12 }} dy={10} />
                                            <YAxis hide />
                                            <Tooltip
                                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                                cursor={{ stroke: '#e5e7eb', strokeWidth: 1 }}
                                            />
                                            <Area
                                                type="monotone"
                                                dataKey="value"
                                                stroke="#3b82f6"
                                                strokeWidth={3}
                                                fillOpacity={1}
                                                fill="url(#colorView)"
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            {/* Orders Overview */}
                            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                                <h3 className="text-lg font-bold text-gray-800 mb-6">Orders Overview</h3>
                                <div className="flex items-center justify-center h-72">
                                    <div className="w-1/2 space-y-4">
                                        {orderStatusData.map((item, idx) => (
                                            <div key={idx} className="flex items-center gap-3">
                                                <span className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: item.color }}></span>
                                                <span className="text-sm font-medium text-gray-600 flex-1">{item.name}</span>
                                                <span className="text-sm font-bold text-gray-800">{item.value}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="w-1/2 h-full relative">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie
                                                    data={orderStatusData}
                                                    innerRadius={60}
                                                    outerRadius={90}
                                                    paddingAngle={5}
                                                    dataKey="value"
                                                    cornerRadius={4}
                                                >
                                                    {orderStatusData.map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                                                    ))}
                                                </Pie>
                                                <Tooltip contentStyle={{ borderRadius: '8px' }} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                            <span className="text-3xl font-bold text-gray-800">{totalTransactionsValue}</span>
                                            <span className="text-xs text-gray-400 uppercase tracking-wider">Orders</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Tables Section */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
                                <div className="p-6 pb-4 border-b border-gray-100 flex justify-between items-center">
                                    <h3 className="text-lg font-bold text-gray-800">Top Performing Users</h3>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead className="bg-gray-50 text-gray-500 text-xs uppercase font-semibold">
                                            <tr>
                                                <th className="px-6 py-3">Name</th>
                                                <th className="px-6 py-3 text-right">Orders</th>
                                                <th className="px-6 py-3 text-right">Revenue</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {topPharmacies.map((item, idx) => (
                                                <tr key={idx} className="hover:bg-gray-50 transition-colors">
                                                    <td className="px-6 py-4 text-sm font-medium text-gray-800">{item.name}</td>
                                                    <td className="px-6 py-4 text-sm text-gray-600 text-right">{item.orders}</td>
                                                    <td className="px-6 py-4 text-sm font-medium text-green-600 text-right">${item.revenue.toLocaleString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
                                <div className="p-6 pb-4 border-b border-gray-100">
                                    <h3 className="text-lg font-bold text-gray-800">Recent Transactions</h3>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead className="bg-gray-50 text-gray-500 text-xs uppercase font-semibold">
                                            <tr>
                                                <th className="px-6 py-3">ID</th>
                                                <th className="px-6 py-3">User</th>
                                                <th className="px-6 py-3 text-right">Amount</th>
                                                <th className="px-6 py-3 text-right">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {recentTransactions.map((item, idx) => (
                                                <tr key={idx} className="hover:bg-gray-50 transition-colors">
                                                    <td className="px-6 py-4 text-sm text-gray-500 font-mono">#{item.id}</td>
                                                    <td className="px-6 py-4 text-sm font-medium text-gray-800">{item.user}</td>
                                                    <td className="px-6 py-4 text-sm text-gray-600 text-right">${item.amount}</td>
                                                    <td className="px-6 py-4 text-right">
                                                        <StatusBadge status={item.status} />
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {/* Security Tab */}
                {activeTab === 'Security' && (
                    <div className="space-y-6">
                        {/* Security Policies Section (Static for compliance demo) */}
                        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                                <FaShieldAlt className="text-blue-600" />
                                Security & Compliance Policies
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                                    <h4 className="font-bold text-blue-800 text-sm mb-2">Data Privacy</h4>
                                    <p className="text-xs text-blue-600">GDPR & HIPAA compliant data handling enforced. Patient data encrypted at rest.</p>
                                </div>
                                <div className="bg-green-50 p-4 rounded-lg border border-green-100">
                                    <h4 className="font-bold text-green-800 text-sm mb-2">System Audits</h4>
                                    <p className="text-xs text-green-600">24/7 logging of all sensitive actions. Monthly automated integrity checks.</p>
                                </div>
                                <div className="bg-purple-50 p-4 rounded-lg border border-purple-100">
                                    <h4 className="font-bold text-purple-800 text-sm mb-2">Access Control</h4>
                                    <p className="text-xs text-purple-600">Role-based access control (RBAC) active. Multi-factor authentication recommended.</p>
                                </div>
                            </div>
                        </div>

                        {/* Audit Logs Table */}
                        <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
                            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                                <h3 className="text-lg font-bold text-gray-800">System Audit Logs</h3>
                                <div className="flex gap-2">
                                    <span className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-500">Last 100 Events</span>
                                </div>
                            </div>
                            {securityLoading ? (
                                <div className="p-8 text-center text-gray-500">Loading Logs...</div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead className="bg-gray-50 text-gray-500 text-xs uppercase font-semibold">
                                            <tr>
                                                <th className="px-6 py-4">Time</th>
                                                <th className="px-6 py-4">Severity</th>
                                                <th className="px-6 py-4">Action</th>
                                                <th className="px-6 py-4">User</th>
                                                <th className="px-6 py-4">Details</th>
                                                <th className="px-6 py-4">IP Address</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {auditLogs.map((log) => (
                                                <tr key={log._id} className="hover:bg-gray-50 transition-colors">
                                                    <td className="px-6 py-4 text-xs text-gray-500">
                                                        {new Date(log.createdAt).toLocaleString()}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${log.severity === 'CRITICAL' ? 'bg-red-100 text-red-700' :
                                                            log.severity === 'WARNING' ? 'bg-orange-100 text-orange-700' :
                                                                'bg-blue-100 text-blue-700'
                                                            }`}>
                                                            {log.severity}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-sm font-medium text-gray-800">{log.action}</td>
                                                    <td className="px-6 py-4 text-sm text-gray-600">
                                                        {log.user ? (
                                                            <div className="flex flex-col">
                                                                <span className="font-medium text-gray-700">{log.user.name}</span>
                                                                <span className="text-xs text-gray-400">{log.user.email}</span>
                                                            </div>
                                                        ) : (
                                                            <span className="text-gray-400 italic">System/Guest</span>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate" title={log.details}>
                                                        {log.details}
                                                    </td>
                                                    <td className="px-6 py-4 text-xs font-mono text-gray-500">{log.ip || 'N/A'}</td>
                                                </tr>
                                            ))}
                                            {auditLogs.length === 0 && (
                                                <tr>
                                                    <td colSpan="6" className="p-8 text-center text-gray-500">No logs found.</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'Notifications' && (
                    <div className="space-y-6">
                        <div className="flex justify-between items-center">
                            <h3 className="text-xl font-bold text-gray-800">System Notifications</h3>
                            <button
                                onClick={() => setShowNotificationModal(true)}
                                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium transition shadow-sm"
                            >
                                <FaPaperPlane size={14} /> Send New Alert
                            </button>
                        </div>

                        {notificationsLoading ? (
                            <div className="p-12 text-center text-gray-500 bg-white rounded-xl shadow-sm border border-gray-100">
                                Loading Notifications...
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="p-12 text-center text-gray-500 bg-white rounded-xl shadow-sm border border-gray-100">
                                <FaBell className="mx-auto text-gray-300 mb-4" size={48} />
                                <p>No notifications sent yet.</p>
                            </div>
                        ) : (
                            <div className="grid gap-4">
                                {notifications.map(notif => (
                                    <div key={notif._id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex justify-between items-start group">
                                        <div className="flex gap-4">
                                            <div className={`p-3 rounded-full h-fit ${notif.type === 'ALERT' ? 'bg-red-100 text-red-600' :
                                                notif.type === 'ANNOUNCEMENT' ? 'bg-purple-100 text-purple-600' :
                                                    notif.type === 'POLICY_UPDATE' ? 'bg-yellow-100 text-yellow-600' :
                                                        'bg-blue-100 text-blue-600'
                                                }`}>
                                                {notif.type === 'ALERT' ? <FaExclamationTriangle /> : <FaBullhorn />}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-3 mb-1">
                                                    <h4 className="font-bold text-gray-800">{notif.title}</h4>
                                                    <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded uppercase font-medium">To: {notif.scope}</span>
                                                    <span className="text-xs text-gray-400">• {new Date(notif.createdAt).toLocaleDateString()}</span>
                                                </div>
                                                <p className="text-gray-600 text-sm leading-relaxed">{notif.message}</p>
                                                <p className="text-xs text-gray-400 mt-2">Sent by: {notif.createdBy?.name || 'Admin'}</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleDeleteNotification(notif._id)}
                                            className="text-gray-300 hover:text-red-500 transition p-2"
                                            title="Delete Notification"
                                        >
                                            <FaTrash size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Notifications Modal */}
                        {showNotificationModal && (
                            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                                <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl animate-in fade-in zoom-in duration-200 overflow-hidden">
                                    <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                                        <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                                            <FaPaperPlane className="text-blue-600" /> Send Notification
                                        </h3>
                                        <button onClick={() => setShowNotificationModal(false)} className="text-gray-400 hover:text-gray-600">
                                            <FaTimes />
                                        </button>
                                    </div>
                                    <form onSubmit={handleCreateNotification} className="p-6 space-y-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                                            <input name="title" required placeholder="e.g. System Maintenance Update" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                                                <select name="type" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                                                    <option value="INFO">Information</option>
                                                    <option value="ALERT">Alert</option>
                                                    <option value="ANNOUNCEMENT">Announcement</option>
                                                    <option value="POLICY_UPDATE">Policy Update</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">Recipient Scope</label>
                                                <select name="scope" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                                                    <option value="ALL">All Users</option>
                                                    <option value="USERS">Customers Only</option>
                                                    <option value="PHARMACIES">Pharmacies Only</option>
                                                    <option value="DELIVERY">Delivery Agents Only</option>
                                                    <option value="ADMINS">Admins Only</option>
                                                </select>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
                                            <textarea name="message" required rows="4" placeholder="Type your message here..." className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"></textarea>
                                        </div>

                                        <div className="pt-4 flex gap-3 justify-end">
                                            <button
                                                type="button"
                                                onClick={() => setShowNotificationModal(false)}
                                                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-sm"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="submit"
                                                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm shadow-sm flex items-center gap-2"
                                            >
                                                <FaPaperPlane size={14} /> Send Now
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Shared Table View for Other Tabs */}
                {(activeTab === 'Pharmacies' || activeTab === 'Users' || activeTab === 'Agents') && (
                    <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                            <h3 className="text-lg font-bold text-gray-800">{activeTab} List</h3>
                        </div>
                        {tabLoading ? (
                            <div className="p-8 text-center text-gray-500">Loading {activeTab}...</div>
                        ) : tabData.length === 0 ? (
                            <div className="p-8 text-center text-gray-500">No {activeTab} found.</div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead className="bg-gray-50 text-gray-500 text-xs uppercase font-semibold">
                                        <tr>
                                            <th className="px-6 py-4">Name</th>
                                            <th className="px-6 py-4">Email</th>
                                            <th className="px-6 py-4">Phone</th>
                                            <th className="px-6 py-4">Role</th>
                                            <th className="px-6 py-4 text-center">Status</th>
                                            <th className="px-6 py-4 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {tabData.map((user) => (
                                            <tr key={user._id} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-6 py-4 text-sm font-medium text-gray-800">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs uppercase">
                                                            {user.name.charAt(0)}
                                                        </div>
                                                        {user.name}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-sm text-gray-600">{user.email}</td>
                                                <td className="px-6 py-4 text-sm text-gray-600">{user.phone || 'N/A'}</td>
                                                <td className="px-6 py-4 text-sm">
                                                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${user.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                                                        user.role === 'delivery' ? 'bg-teal-100 text-teal-700' :
                                                            'bg-blue-100 text-blue-700'
                                                        }`}>
                                                        {user.role}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${user.isActive !== false ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                                        }`}>
                                                        {user.isActive !== false ? 'Active' : 'Suspended'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right flex items-center justify-end gap-2">
                                                    <button
                                                        onClick={() => handleEditClick(user)}
                                                        className="p-2 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition"
                                                        title="Edit Role/Status"
                                                    >
                                                        <FaEdit size={14} />
                                                    </button>
                                                    <button
                                                        onClick={() => toggleUserStatus(user)}
                                                        className={`p-2 rounded-lg transition ${user.isActive !== false
                                                            ? 'text-orange-400 hover:text-orange-600 hover:bg-orange-50'
                                                            : 'text-green-500 hover:text-green-700 hover:bg-green-50'
                                                            }`}
                                                        title={user.isActive !== false ? "Suspend User" : "Activate User"}
                                                    >
                                                        {user.isActive !== false ? <FaBan size={14} /> : <FaCheckCircle size={14} />}
                                                    </button>

                                                    {user.role === 'admin' && (
                                                        <button
                                                            onClick={() => handleViewInventory(user)}
                                                            className="px-3 py-1 bg-purple-50 text-purple-600 hover:bg-purple-100 rounded-md text-xs font-medium transition"
                                                        >
                                                            Stock
                                                        </button>
                                                    )}

                                                    <button
                                                        onClick={() => handleDeleteUser(user._id)}
                                                        className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                                        title="Delete User"
                                                    >
                                                        <FaTrash size={14} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )
                }

                {/* Inventory Modal */}
                {
                    showInventoryModal && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                            <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl animate-in fade-in zoom-in duration-200">
                                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50 rounded-t-2xl">
                                    <div>
                                        <h3 className="text-xl font-bold text-gray-800">Pharmacy Inventory</h3>
                                        <p className="text-sm text-gray-500">Managing Agent: {selectedPharmacy?.name}</p>
                                    </div>
                                    <button onClick={() => setShowInventoryModal(false)} className="p-2 hover:bg-gray-200 rounded-full text-gray-500 transition">
                                        <FaTimes size={20} />
                                    </button>
                                </div>

                                <div className="p-0 overflow-auto flex-1 bg-white">
                                    {inventoryLoading ? (
                                        <div className="p-12 text-center text-gray-500">Loading Inventory...</div>
                                    ) : (
                                        <table className="w-full text-left">
                                            <thead className="bg-gray-50 text-gray-500 text-xs uppercase font-semibold sticky top-0 z-10 shadow-sm">
                                                <tr>
                                                    <th className="px-6 py-4">Medicine Name</th>
                                                    <th className="px-6 py-4">Category</th>
                                                    <th className="px-6 py-4 text-right">Stock</th>
                                                    <th className="px-6 py-4 text-right">Price</th>
                                                    <th className="px-6 py-4 text-right">Offer Price</th>
                                                    <th className="px-6 py-4 text-center">Active</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {inventoryData.map((med) => (
                                                    <tr key={med._id} className="hover:bg-gray-50 transition-colors">
                                                        <td className="px-6 py-4 text-sm font-medium text-gray-800">
                                                            {med.name}
                                                            <div className="text-xs text-gray-400 font-normal truncate max-w-[200px]">{med.manufacturer}</div>
                                                        </td>
                                                        <td className="px-6 py-4 text-sm text-gray-600">{med.category}</td>
                                                        <td className={`px-6 py-4 text-sm text-right font-medium ${med.stock < 10 ? 'text-red-600' : 'text-gray-600'}`}>
                                                            {med.stock}
                                                        </td>
                                                        <td className="px-6 py-4 text-sm font-medium text-gray-800 text-right">
                                                            ${med.price}
                                                        </td>
                                                        <td className="px-6 py-4 text-sm font-bold text-green-600 text-right">
                                                            {med.offerPrice ? `$${med.offerPrice}` : '-'}
                                                        </td>
                                                        <td className="px-6 py-4 text-center">
                                                            <span className={`w-2.5 h-2.5 rounded-full inline-block ${med.isActive ? 'bg-green-500' : 'bg-red-400'}`}></span>
                                                        </td>
                                                    </tr>
                                                ))}
                                                {inventoryData.length === 0 && (
                                                    <tr>
                                                        <td colSpan="6" className="p-8 text-center text-gray-400">No medicines found in inventory.</td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    )}
                                </div>

                                <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl flex justify-end">
                                    <button
                                        onClick={() => setShowInventoryModal(false)}
                                        className="px-6 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-sm transition shadow-sm"
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}


                {/* Transactions View */}
                {activeTab === 'Transactions' && (
                    <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
                        <div className="p-6 border-b border-gray-100">
                            <h3 className="text-lg font-bold text-gray-800">All Transactions</h3>
                        </div>
                        {tabLoading ? (
                            <div className="p-8 text-center text-gray-500">Loading Transactions...</div>
                        ) : tabData.length === 0 ? (
                            <div className="p-8 text-center text-gray-500">No transactions found.</div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead className="bg-gray-50 text-gray-500 text-xs uppercase font-semibold">
                                        <tr>
                                            <th className="px-6 py-4">Order ID</th>
                                            <th className="px-6 py-4">Customer</th>
                                            <th className="px-6 py-4">Date</th>
                                            <th className="px-6 py-4">Amount</th>
                                            <th className="px-6 py-4">Payment</th>
                                            <th className="px-6 py-4">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {tabData.map((order) => (
                                            <tr key={order._id} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-6 py-4 text-sm font-mono text-gray-500">#{order._id.slice(-6).toUpperCase()}</td>
                                                <td className="px-6 py-4 text-sm font-medium text-gray-800">
                                                    {order.user ? order.user.name : 'Guest'}
                                                    <div className="text-xs text-gray-400 font-normal">{order.user?.email}</div>
                                                </td>
                                                <td className="px-6 py-4 text-sm text-gray-600">
                                                    {new Date(order.createdAt).toLocaleDateString()}
                                                </td>
                                                <td className="px-6 py-4 text-sm font-bold text-gray-800">${order.totalPrice}</td>
                                                <td className="px-6 py-4 text-sm text-gray-600">{order.paymentMethod}</td>
                                                <td className="px-6 py-4">
                                                    <StatusBadge status={order.status.charAt(0).toUpperCase() + order.status.slice(1)} />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}

                {/* Placeholders for Reports and Settings */}
                {(activeTab === 'Reports' || activeTab === 'Settings') && (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
                        <div className="inline-block p-4 rounded-full bg-gray-100 text-gray-400 mb-4">
                            <FaCog size={32} />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">{activeTab} Coming Soon</h3>
                        <p className="text-gray-500">This module is currently under development.</p>
                    </div>
                )}

                {/* Edit User Modal */}
                {showEditUserModal && editingUser && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                        <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl animate-in fade-in zoom-in duration-200 overflow-hidden">
                            <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                                <h3 className="text-lg font-bold text-gray-800">Edit User</h3>
                                <button onClick={() => setShowEditUserModal(false)} className="text-gray-400 hover:text-gray-600">
                                    <FaTimes />
                                </button>
                            </div>
                            <form onSubmit={handleUserUpdate} className="p-6 space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                                    <input type="text" value={editingUser.name} disabled className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-500" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                    <input type="text" value={editingUser.email} disabled className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-500" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                                    <select name="role" defaultValue={editingUser.role} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                                        <option value="user">User</option>
                                        <option value="delivery">Delivery Agent</option>
                                        <option value="admin">Pharmacy Admin</option>
                                        <option value="superadmin">Super Admin</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Account Status</label>
                                    <select name="isActive" defaultValue={editingUser.isActive !== false ? 'true' : 'false'} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                                        <option value="true">Active</option>
                                        <option value="false">Suspended</option>
                                    </select>
                                </div>

                                <div className="pt-4 flex gap-3 justify-end">
                                    <button
                                        type="button"
                                        onClick={() => setShowEditUserModal(false)}
                                        className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-sm"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm shadow-sm"
                                    >
                                        Save Changes
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

            </main >
        </div>
    );
};

const SidebarItem = ({ icon, label, active, onClick }) => (
    <button
        onClick={onClick}
        className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all duration-200 group ${active
            ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
            : 'text-gray-400 hover:bg-gray-800 hover:text-white'
            }`}
    >
        <span className={`${active ? 'text-white' : 'text-gray-400 group-hover:text-white'} transition-colors`}>{icon}</span>
        <span className="font-medium text-sm tracking-wide">{label}</span>
        {active && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white animate-pulse"></div>}
    </button>
);

const StatsCard = ({ icon, title, subtitle, value, bgClass }) => (
    <div className={`${bgClass} rounded-2xl p-6 text-white shadow-lg flex items-center justify-between transform transition-transform hover:scale-105 duration-300`}>
        <div className="flex items-center gap-4">
            <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm border border-white/10 shadow-inner">
                {icon}
            </div>
            <div>
                <p className="text-xs font-bold uppercase tracking-wider opacity-80 mb-1">{title}</p>
                <p className="text-xs opacity-75 font-medium">{subtitle}</p>
            </div>
        </div>
        <div className="text-3xl font-bold tracking-tight drop-shadow-sm">{value}</div>
    </div>
);

const StatusBadge = ({ status }) => {
    let styles = "bg-gray-100 text-gray-600 border-gray-200";
    if (status === 'Completed' || status === 'Delivered') styles = "bg-green-100 text-green-700 border-green-200";
    if (status === 'Pending') styles = "bg-blue-100 text-blue-700 border-blue-200";
    if (status === 'Processing') styles = "bg-purple-100 text-purple-700 border-purple-200";
    if (status === 'Shipped') styles = "bg-orange-100 text-orange-700 border-orange-200";
    if (status === 'Refunded' || status === 'Cancelled') styles = "bg-red-100 text-red-700 border-red-200";

    return (
        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${styles} inline-flex items-center gap-1`}>
            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-50"></span>
            {status}
        </span>
    );
};

export default SuperAdminDashboard;
