import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { UserCircleIcon, ArrowRightOnRectangleIcon, PhoneIcon, EnvelopeIcon, MapPinIcon } from '@heroicons/react/24/outline';

export default function UserManagement() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (!user) {
    return <div className="p-8 text-center text-gray-500">Please log in to view your profile.</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="bg-blue-600 px-6 py-8 text-center">
          <div className="w-24 h-24 bg-white/20 backdrop-blur-md rounded-full mx-auto flex items-center justify-center text-white mb-4">
            <UserCircleIcon className="w-16 h-16" />
          </div>
          <h1 className="text-2xl font-bold text-white">{user.name}</h1>
          <p className="text-blue-100">{user.email}</p>
        </div>

        <div className="p-8 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-800">Personal Info</h2>
            <button className="text-sm text-blue-600 hover:underline">Edit</button>
          </div>

          <div className="space-y-4">
            {/* Name */}
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Full Name</label>
              <div className="text-gray-900 font-medium">{user.name}</div>
            </div>

            {/* Name */}
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Email</label>
              <div className="flex items-center gap-2 text-gray-900 font-medium">
                <EnvelopeIcon className="w-4 h-4 text-gray-400" />
                {user.email}
              </div>
            </div>

            {/* Phone - Mock data if not in user object */}
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Phone</label>
              <div className="flex items-center gap-2 text-gray-900 font-medium">
                <PhoneIcon className="w-4 h-4 text-gray-400" />
                {user.phone || 'Not provided'}
              </div>
            </div>

            {/* Address - Mock data if not in user object */}
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Address</label>
              <div className="flex items-start gap-2 text-gray-900 font-medium">
                <MapPinIcon className="w-4 h-4 text-gray-400 mt-1" />
                {user.address || 'Not provided'}
              </div>
            </div>
          </div>

          <div className="pt-6">
            <button
              onClick={logout}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-6 rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
            >
              <ArrowRightOnRectangleIcon className="w-5 h-5" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
