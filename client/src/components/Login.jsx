import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { EnvelopeIcon, LockClosedIcon } from '@heroicons/react/24/outline';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isAdminLogin, setIsAdminLogin] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login, logout } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await login(email, password);

      if (result.success) {
        if (isAdminLogin && result.user.role !== 'admin') {
          logout(); // Logout if trying to access admin as generic user
          setError('Access Denied: You are not authorized as an Admin.');
          setLoading(false);
          return;
        }

        if (result.user.role === 'superadmin') {
          navigate('/superadmin');
        } else if (result.user.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/');
        }
      } else {
        setError(result.message || 'Login failed. Please check your credentials.');
      }
    } catch (err) {
      setError('An error occurred during login.');
    } finally {
      setLoading(false);
    }
  };

  const toggleAdminLogin = () => {
    setIsAdminLogin(!isAdminLogin);
    setError('');
    setEmail('');
    setPassword('');
  }

  return (
    <div className={`min-h-screen flex items-center justify-center px-4 transition-colors duration-500 ${isAdminLogin ? 'bg-gray-100' : 'bg-gray-50'}`}>
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 space-y-8 relative overflow-hidden">
        {isAdminLogin && <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-gray-700 to-gray-900"></div>}

        <div className="text-center">
          <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 px-4 transition-colors ${isAdminLogin ? 'bg-gray-800' : 'bg-blue-100'}`}>
            {isAdminLogin ? (
              <div className="text-white font-bold text-xs tracking-wider">PHARMACY</div>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-blue-600">
                <path fillRule="evenodd" d="M12.963 2.286a.75.75 0 00-1.071-.136 9.742 9.742 0 00-3.539 6.177 7.547 7.547 0 01-1.705-1.715.75.75 0 00-1.152.082A9.71 9.71 0 002.5 10c0 5.247 4.253 9.5 9.5 9.5 5.247 0 9.5-4.253 9.5-9.5a9.71 9.71 0 00-3.006-6.8.75.75 0 00-1.145-.092 7.545 7.545 0 01-1.714 1.7 9.742 9.742 0 00-2.672-2.522zM12 4.095a8.216 8.216 0 01.171 7.228 1.5 1.5 0 00-1.342 0A8.218 8.218 0 0112 4.095zm0 13.905a8.001 8.001 0 01-7.85-6.703 1.5 1.5 0 002.35-1.357A8.003 8.003 0 0112 18z" clipRule="evenodd" />
              </svg>
            )}
          </div>
          <h2 className={`text-3xl font-bold ${isAdminLogin ? 'text-gray-800' : 'text-blue-600'}`}>
            {isAdminLogin ? 'Pharmacy Portal' : 'Delivery App'}
          </h2>
          <p className="mt-2 text-gray-500">
            {isAdminLogin ? 'Secure access for pharmacies' : 'Welcome back! Please login to your account.'}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-md">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <EnvelopeIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="email"
                  type="email"
                  required
                  className={`block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:border-transparent transition-colors bg-gray-50 focus:bg-white ${isAdminLogin ? 'focus:ring-gray-600' : 'focus:ring-blue-500'}`}
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <LockClosedIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="password"
                  type="password"
                  required
                  className={`block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:border-transparent transition-colors bg-gray-50 focus:bg-white ${isAdminLogin ? 'focus:ring-gray-600' : 'focus:ring-blue-500'}`}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="flex justify-end mt-1">
                <Link to="/forgot-password" className={`text-sm font-medium hover:underline ${isAdminLogin ? 'text-gray-600' : 'text-blue-600'}`}>Forgot Password?</Link>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full flex justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-sm text-base font-medium text-white focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all transform hover:scale-[1.02] disabled:opacity-70 disabled:cursor-not-allowed ${isAdminLogin ? 'bg-gray-800 hover:bg-gray-900 focus:ring-gray-800' : 'bg-blue-500 hover:bg-blue-600 focus:ring-blue-500'}`}
          >
            {loading ? 'Logging in...' : (isAdminLogin ? 'Login to Dashboard' : 'Login')}
          </button>
        </form>

        <div className="text-center space-y-4">
          {!isAdminLogin && (
            <div className="text-gray-600">
              Don't have an account?{' '}
              <Link to="/register" className="font-bold text-blue-600 hover:text-blue-500 hover:underline">
                Register
              </Link>
            </div>
          )}

          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-gray-200"></div>
            <span className="flex-shrink-0 mx-4 text-gray-400 text-xs uppercase">OR</span>
            <div className="flex-grow border-t border-gray-200"></div>
          </div>

          <button
            onClick={toggleAdminLogin}
            className={`text-sm font-bold hover:underline transition-colors ${isAdminLogin ? 'text-blue-600' : 'text-gray-700'}`}
          >
            {isAdminLogin ? 'Back to User Login' : 'Login as Pharmacy'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Login;
