import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { logoutUser } from '../api/userAPI';

function Logout({ setUser }) {
  const navigate = useNavigate();
  const [status, setStatus] = useState('confirming'); // 'confirming' | 'loading' | 'done'

  const handleConfirm = async () => {
    setStatus('loading');
    try {
      await logoutUser();
    } catch (e) {
      // ignore — clear session client-side regardless
    }
    setUser(null);
    setStatus('done');
    setTimeout(() => navigate('/login'), 1500);
  };

  const handleCancel = () => {
    navigate(-1);
  };

  if (status === 'done') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 to-blue-700 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-8 text-center">
          <div className="text-5xl mb-4">✅</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Logged Out</h2>
          <p className="text-gray-500 text-sm">You have been signed out successfully.</p>
          <p className="text-gray-400 text-xs mt-2">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 to-blue-700 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-8 text-center">
        {/* Icon */}
        <div className="text-5xl mb-4">🔓</div>

        <h2 className="text-2xl font-bold text-gray-800 mb-2">Sign Out</h2>
        <p className="text-gray-500 text-sm mb-8">
          Are you sure you want to log out of <span className="font-semibold text-blue-700">SmartPark</span>?
        </p>

        <div className="flex flex-col gap-3">
          <button
            onClick={handleConfirm}
            disabled={status === 'loading'}
            className="w-full bg-red-500 hover:bg-red-600 text-white font-semibold py-3 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-red-400 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {status === 'loading' ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Signing out...
              </span>
            ) : (
              'Yes, Sign Out'
            )}
          </button>

          <button
            onClick={handleCancel}
            disabled={status === 'loading'}
            className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-gray-300 disabled:opacity-60"
          >
            Cancel
          </button>
        </div>

        <p className="mt-6 text-xs text-gray-400">SmartPark — Parking Space Sales Management System</p>
      </div>
    </div>
  );
}

export default Logout;
