import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import './App.css';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorBoundary from './components/ErrorBoundary';

// Lazy load components for performance
const UserManagement = React.lazy(() => import('./components/UserManagement'));
const MedicineList = React.lazy(() => import('./components/MedicineList'));
const OrderManagement = React.lazy(() => import('./components/OrderManagement'));
const AdminDashboard = React.lazy(() => import('./components/AdminDashboard'));
const FileUpload = React.lazy(() => import('./components/FileUpload'));
const Login = React.lazy(() => import('./components/Login'));
const Register = React.lazy(() => import('./components/Register'));
const ForgotPassword = React.lazy(() => import('./components/ForgotPassword'));
const ResetPassword = React.lazy(() => import('./components/ResetPassword'));
const SuperAdminDashboard = React.lazy(() => import('./components/SuperAdminDashboard'));
const Header = React.lazy(() => import('./components/Header'));
const Home = React.lazy(() => import('./components/Home'));
const Cart = React.lazy(() => import('./components/Cart'));
const Checkout = React.lazy(() => import('./components/Checkout'));
const OrderSuccess = React.lazy(() => import('./components/OrderSuccess'));
const OrderTracking = React.lazy(() => import('./components/OrderTracking'));
const MedicineScanner = React.lazy(() => import('./components/MedicineScanner'));
const ChatWidget = React.lazy(() => import('./components/ChatWidget'));
const AdminChat = React.lazy(() => import('./components/AdminChat'));
const DeliveryAgents = React.lazy(() => import('./components/DeliveryAgents'));
const Settings = React.lazy(() => import('./components/Settings'));
const Wallet = React.lazy(() => import('./components/Wallet'));
const SuperAdminLogin = React.lazy(() => import('./components/SuperAdminLogin'));

// Protected Route component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div>Loading...</div>; // Or a loading spinner
  }

  if (!user) {
    // Redirect to login page with the return url
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};
const SuperAdminRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) return <LoadingSpinner />;

  if (!user || user.role !== 'superadmin') {
    return <Navigate to="/superadmin/login" replace />;
  }

  return children;
};

const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) return <LoadingSpinner />;

  if (!user || user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
};

function AppContent() {
  const { user } = useAuth();

  return (
    <div className="bg-gray-50 min-h-screen">
      <Header />

      <div className="">
        {/* Helper Navigation for critical links during development - Optional: Remove in production if not needed */}
        {user && user.role !== 'superadmin' && (
          <div className="bg-gray-100 p-2 text-sm flex gap-4 overflow-x-auto">
            <Link to="/medicine" className="text-blue-600 hover:underline">Medicines</Link>
            <Link to="/order" className="text-blue-600 hover:underline">Orders</Link>
            {user.role === 'admin' && <Link to="/admin" className="text-blue-600 hover:underline">Pharmacies</Link>}
          </div>
        )}

        <ErrorBoundary>
          <React.Suspense fallback={<LoadingSpinner />}>
            <Routes>
              <Route path="/register" element={<Register />} />
              <Route path="/login" element={<Login />} />
              <Route path="/superadmin/login" element={<SuperAdminLogin />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password/:resettoken" element={<ResetPassword />} />
              <Route path="/" element={<Home />} />
              <Route path="/cart" element={<Cart />} />

              <Route path="/superadmin" element={
                <SuperAdminRoute>
                  <SuperAdminDashboard />
                </SuperAdminRoute>
              } />

              {/* Protected Routes */}
              <Route path="/medicine" element={
                <ProtectedRoute>
                  <MedicineList />
                </ProtectedRoute>
              } />
              <Route path="/order" element={
                <ProtectedRoute>
                  <OrderManagement />
                </ProtectedRoute>
              } />
              {/* Prescription Route Removed */}
              <Route path="/admin" element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              } />
              <Route path="/admin/agents" element={
                <AdminRoute>
                  <DeliveryAgents />
                </AdminRoute>
              } />
              <Route path="/admin/settings" element={
                <AdminRoute>
                  <Settings />
                </AdminRoute>
              } />
              <Route path="/upload" element={
                <ProtectedRoute>
                  <FileUpload />
                </ProtectedRoute>
              } />
              <Route path="/user" element={
                <ProtectedRoute>
                  <UserManagement />
                </ProtectedRoute>
              } />
              <Route path="/checkout" element={
                <ProtectedRoute>
                  <Checkout />
                </ProtectedRoute>
              } />
              <Route path="/order-success" element={
                <ProtectedRoute>
                  <OrderSuccess />
                </ProtectedRoute>
              } />
              <Route path="/order/track/:id" element={
                <ProtectedRoute>
                  <OrderTracking />
                </ProtectedRoute>
              } />
              <Route path="/scan-medicine" element={
                <ProtectedRoute>
                  <MedicineScanner />
                </ProtectedRoute>
              } />
              <Route path="/wallet" element={
                <ProtectedRoute>
                  <Wallet />
                </ProtectedRoute>
              } />
            </Routes>
          </React.Suspense>
        </ErrorBoundary>
      </div>

      {/* Show appropriate chat interface based on role */}
      {user?.role === 'admin' ? <AdminChat /> : <ChatWidget />}
    </div>
  );
}



function App() {
  return (
    <Router>
      <AuthProvider>
        <CartProvider>
          <AppContent />
        </CartProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;

