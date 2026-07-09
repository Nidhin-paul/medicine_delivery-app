import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { ordersAPI, medicinesAPI, uploadAPI, usersAPI, authAPI } from '../utils/api';
import io from 'socket.io-client';
import {
  FaPills,
  FaFileMedical,
  FaShoppingBag,
  FaUser,
  FaCog,
  FaPlus,
  FaBell,
  FaExclamationTriangle,
  FaInfoCircle,
  FaMoneyBillWave
} from 'react-icons/fa';
import { MdDashboard, MdMedication } from 'react-icons/md';
import { TrashIcon } from '@heroicons/react/24/outline';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingPrescriptions: 0,
    outOfStock: 0,
    usersCount: 0
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [salesData, setSalesData] = useState([]);
  const [statusDistrib, setStatusDistrib] = useState([]);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Parallel data fetching
        const [ordersRes, medicinesRes, presStatsRes, usersRes, orderStatsRes, notifRes] = await Promise.all([
          ordersAPI.getAll().catch(() => ({ data: { data: [] } })),
          medicinesAPI.getAll().catch(() => ({ data: { data: [] } })),
          uploadAPI.getStats().catch(() => ({ data: { pendingCount: 0 } })),
          usersAPI.getAll().catch(() => ({ data: [] })),
          ordersAPI.getStats().catch(() => ({ data: { data: {} } })),
          authAPI.getNotifications().catch(() => ({ data: { data: [] } }))
        ]);

        const orders = ordersRes.data.data || (Array.isArray(ordersRes.data) ? ordersRes.data : []) || [];
        const medicines = medicinesRes.data.data || (Array.isArray(medicinesRes.data) ? medicinesRes.data : []) || [];
        const pendingPrescriptions = presStatsRes.data?.pendingCount || 0;
        const users = usersRes.data || [];
        const orderStats = orderStatsRes.data?.data || {};
        const fetchedNotifs = notifRes.data?.data || [];

        processOrders(orders);
        processMedicines(medicines);

        setStats(prev => ({
          ...prev,
          totalOrders: orderStats.numOrders || 0,
          pendingPrescriptions,
          usersCount: users.length
        }));

        setNotifications(fetchedNotifs);

      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    // Real-time updates
    if (!user) return;

    const socket = io('http://localhost:5000', {
      query: {
        userId: user._id,
        role: user.role
      }
    });

    socket.on('new_order', (newOrder) => {
      // Update stats
      const isToday = new Date(newOrder.createdAt).toDateString() === new Date().toDateString();
      setStats(prev => ({
        ...prev,
        ordersToday: isToday ? (prev.ordersToday || 0) + 1 : (prev.ordersToday || 0),
        totalOrders: prev.totalOrders + 1
      }));

      // Update recent orders
      setRecentOrders(prev => [newOrder, ...prev].slice(0, 5));
    });

    socket.on('new_prescription', (data) => {
      setStats(prev => ({ ...prev, pendingPrescriptions: data.count }));
    });

    socket.on('new_system_alert', (alert) => {
      setNotifications(prev => [alert, ...prev]);
    });

    socket.on('delete_system_alert', (data) => {
      setNotifications(prev => prev.filter(alert => alert._id !== data.id));
    });

    return () => socket.disconnect();
  }, []);

  const processOrders = (orders) => {
    const today = new Date().toDateString();
    // const ordersToday = orders.filter(o => new Date(o.createdAt).toDateString() === today).length;

    // 2. Recent Orders
    const sortedOrders = [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    setRecentOrders(sortedOrders.slice(0, 5));

    // 3. Sales Analytics (Last 12 months)
    const salesMap = {};
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    // Initialize map for sorting order
    // const currentMonth = new Date().getMonth(); // 0-11

    orders.forEach(order => {
      if (!order.createdAt) return;
      const d = new Date(order.createdAt);
      const key = monthNames[d.getMonth()];
      salesMap[key] = (salesMap[key] || 0) + (Number(order.totalPrice) || 0);
    });

    // Create chart data - Simplified: showing strictly Jan-Dec order or existing months
    const chartData = Object.keys(salesMap).map(key => ({
      name: key,
      value: salesMap[key]
    }));

    // Sort chart data based on months if needed, or leave as simple map
    setSalesData(chartData.length > 0 ? chartData : [{ name: 'No Data', value: 0 }]);

    // 4. Status Distribution
    const statusMap = {};
    orders.forEach(o => {
      const status = o.status || 'pending';
      statusMap[status] = (statusMap[status] || 0) + 1;
    });

    const pieData = Object.keys(statusMap).map(key => ({
      name: key.charAt(0).toUpperCase() + key.slice(1),
      value: statusMap[key]
    }));
    setStatusDistrib(pieData.length > 0 ? pieData : [{ name: 'No Orders', value: 1 }]);

    // setStats(prev => ({ ...prev, ordersToday })); // Using server stats instead
  };

  const processMedicines = (medicines) => {
    // Out of Stock Logic check
    // Assuming 'countInStock' or 'stock' property exists
    const outOfStock = medicines.filter(m => (m.countInStock !== undefined ? m.countInStock : m.stock) === 0).length;
    setStats(prev => ({ ...prev, outOfStock }));
  };

  const handleDeleteOrder = async (id) => {
    if (window.confirm('Are you sure you want to delete this order?')) {
      try {
        await ordersAPI.delete(id);
        setRecentOrders(prev => prev.filter(order => order._id !== id));
        // Optionally refetch stats if needed, but local update is faster for UX
      } catch (error) {
        console.error("Failed to delete order", error);
        alert("Failed to delete order");
      }
    }
  };

  const COLORS = ['#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#6366f1'];

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'shipped': return 'bg-violet-100 text-violet-700';
      case 'pending': return 'bg-orange-100 text-orange-700';
      case 'delivered': return 'bg-green-100 text-green-700';
      case 'cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-violet-600"></div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-gray-100 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-[#2e1065] text-white flex flex-col hidden md:flex sticky top-0 h-screen overflow-y-auto">
        <div className="p-6 flex items-center gap-3 text-xl font-bold border-b border-violet-800 shrink-0">
          <div className="bg-white text-[#2e1065] p-1 rounded-full"><FaPlus size={16} /></div>
          PHARMACIES
        </div>

        <nav className="flex-1 py-6 px-3 space-y-1">
          <NavItem to="/admin" icon={<MdDashboard size={20} />} label="Pharmacies" active />
          <NavItem to="/medicine" icon={<MdMedication size={20} />} label="Medicines" />
          {/* Prescriptions removed */}
          <NavItem to="/order" icon={<FaShoppingBag size={20} />} label="Orders" />
          <NavItem to="/admin/agents" icon={<FaUser size={20} />} label="Delivery Agents" />
          <NavItem to="/admin/settings" icon={<FaCog size={20} />} label="Settings" />
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 container mx-auto overflow-y-auto h-screen">
        <header className="flex justify-between items-center p-8 pb-4 bg-gray-100 sticky top-0 z-10 backdrop-blur-sm bg-opacity-90">
          <h1 className="text-3xl font-bold text-gray-800">Pharmacies Dashboard</h1>
          <button
            onClick={logout}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg flex items-center gap-2 font-medium transition"
          >
            Logout
          </button>
        </header>

        <div className="p-8 pt-0 space-y-8 pb-20">

          {/* Notifications Section */}
          {notifications.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm border border-violet-100 overflow-hidden">
              <div className="p-4 border-b border-violet-100 bg-violet-50/50 flex items-center gap-2">
                <FaBell className="text-violet-600" />
                <h3 className="font-bold text-gray-800">System Alerts</h3>
              </div>
              <div className="divide-y divide-gray-100">
                {notifications.slice(0, 3).map(notif => (
                  <div key={notif._id} className="p-4 flex gap-4 hover:bg-gray-50 transition-colors">
                    <div className={`mt-1 p-2 rounded-full h-fit shrink-0 ${notif.type === 'ALERT' ? 'bg-red-100 text-red-600' :
                      notif.type === 'ANNOUNCEMENT' ? 'bg-violet-100 text-violet-600' :
                        'bg-blue-100 text-blue-600'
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
          )}

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatsCard
              icon={<FaShoppingBag size={24} />}
              title="Total Orders"
              subtitle="All Time"
              value={stats.totalOrders}
              bgClass="bg-violet-600"
            />
            <StatsCard
              icon={<FaFileMedical size={24} />}
              title="Pending"
              subtitle="Prescriptions"
              value={stats.pendingPrescriptions}
              bgClass="bg-emerald-600"
              reverseLayout
            />
            <StatsCard
              icon={<FaPills size={24} />}
              title="Medicines"
              subtitle="Out of Stock"
              value={stats.outOfStock}
              bgClass="bg-orange-400"
              reverseLayout
            />
            <StatsCard
              icon={<FaUser size={24} />}
              title="Registered Users"
              subtitle="Total"
              value={stats.usersCount}
              bgClass="bg-teal-700"
              reverseLayout
            />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Sales Analytics</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={salesData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#9ca3af' }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9ca3af' }} />
                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                    <Line type="monotone" dataKey="value" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4, fill: '#8b5cf6', stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Orders Distribution</h3>
              <div className="h-64 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusDistrib}
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {statusDistrib.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Recent Orders Table */}
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-800">Recent Orders</h3>
              <span className="text-gray-500 text-sm">Status :</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white text-gray-600 border-b border-gray-100">
                    <th className="py-4 px-6 font-medium">Order ID</th>
                    <th className="py-4 px-6 font-medium">Customer</th>
                    <th className="py-4 px-6 font-medium">Amount</th>
                    <th className="py-4 px-6 font-medium">Status</th>
                    <th className="py-4 px-6 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.length > 0 ? recentOrders.map((order, idx) => (
                    <tr key={idx} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-4 px-6 text-gray-800">#{order._id?.substring(order._id.length - 6).toUpperCase()}</td>
                      <td className="py-4 px-6 text-gray-800">{order.user?.name || order.shippingAddress?.fullName || 'Guest'}</td>
                      <td className="py-4 px-6 text-gray-800">₹{order.totalPrice?.toFixed(2)}</td>
                      <td className="py-4 px-6">
                        <span className={`px-3 py-1 rounded-md text-xs font-semibold uppercase ${getStatusColor(order.status)}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <button
                          onClick={() => handleDeleteOrder(order._id)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-full transition-colors"
                          title="Delete Order"
                        >
                          <TrashIcon className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="5" className="py-6 text-center text-gray-500">No recent orders</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
};

const NavItem = ({ icon, label, to = "#", active = false }) => (
  <Link to={to} className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${active ? 'bg-violet-600 text-white' : 'text-gray-400 hover:bg-violet-900 hover:text-white'}`}>
    {icon}
    <span className="font-medium">{label}</span>
  </Link>
);

const StatsCard = ({ icon, title, subtitle, value, bgClass }) => (
  <div className={`${bgClass} rounded-2xl p-6 text-white shadow-lg flex items-center justify-between transition-transform hover:scale-105 duration-200`}>
    <div className="flex flex-col">
      <div className="flex items-center gap-4">
        <div className="bg-white/20 p-3 rounded-lg backdrop-blur-sm">
          {icon}
        </div>
        <div>
          <p className="text-sm font-medium opacity-90">{title}</p>
          <p className="font-bold text-lg leading-tight">{subtitle}</p>
        </div>
      </div>
    </div>
    <div className="text-3xl font-bold">{value}</div>
  </div>
);

export default AdminDashboard;