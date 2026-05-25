import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { loginUser } from '../api/userAPI';

function Login({ setUser }) {
  const [form, setForm] = useState({ username: '', password: '' });
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.password) { setError('Please fill in all fields.'); return; }
    setLoading(true);
    try {
      const res = await loginUser(form);
      setUser(res.data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{
        background: 'linear-gradient(135deg, #0f1b2d 0%, #1a2d4a 40%, #0d1f35 70%, #162035 100%)',
      }}
    >
      {/* Brick texture overlay */}
      <div className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: `repeating-linear-gradient(
            0deg, transparent, transparent 28px,
            rgba(0,0,0,0.15) 28px, rgba(0,0,0,0.15) 30px
          ), repeating-linear-gradient(
            90deg, transparent, transparent 58px,
            rgba(0,0,0,0.1) 58px, rgba(0,0,0,0.1) 60px
          )`,
        }}
      />

      {/* Lamp glow at top */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-64 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at 50% 0%, rgba(255,200,80,0.35) 0%, rgba(255,160,30,0.15) 40%, transparent 70%)',
        }}
      />

      {/* Lamp fixture */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none">
        <div className="w-16 h-3 bg-gradient-to-b from-gray-400 to-gray-600 rounded-b-sm" />
        <div className="w-20 h-6 bg-gradient-to-b from-yellow-200 to-yellow-400 rounded-b-xl shadow-lg"
          style={{ boxShadow: '0 4px 30px 8px rgba(255,200,60,0.6)' }}
        />
      </div>

      {/* Glass card */}
      <div
        className="relative w-full max-w-sm rounded-3xl px-8 py-10 z-10"
        style={{
          background: 'rgba(20, 40, 70, 0.55)',
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
        }}
      >
        {/* Title */}
        <h1 className="text-4xl font-bold text-white text-center mb-8 tracking-wide">
          Login
        </h1>

        {/* Error */}
        {error && (
          <div className="bg-red-500 bg-opacity-20 border border-red-400 text-red-300 px-4 py-2.5 rounded-xl mb-4 text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Username */}
          <div className="relative">
            <input
              type="text"
              name="username"
              value={form.username}
              onChange={handleChange}
              placeholder="Username"
              className="w-full rounded-full px-5 py-3.5 pr-12 text-sm text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-400"
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.18)',
              }}
              required
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300 text-base">
              👤
            </span>
          </div>

          {/* Password */}
          <div className="relative">
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Password"
              className="w-full rounded-full px-5 py-3.5 pr-12 text-sm text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-400"
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.18)',
              }}
              required
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300 text-base">
              🔒
            </span>
          </div>

          {/* Remember me + Forgot password */}
          <div className="flex items-center justify-between px-1 pt-1">
            <label className="flex items-center gap-2 text-gray-300 text-sm cursor-pointer select-none">
              <input
                type="checkbox"
                checked={remember}
                onChange={e => setRemember(e.target.checked)}
                className="w-4 h-4 rounded accent-blue-400"
              />
              Remember me
            </label>
            <Link
              to="/reset-password"
              className="text-gray-300 text-sm hover:text-white transition-colors"
            >
              Forgot password?
            </Link>
          </div>

          {/* Login button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-white hover:bg-gray-100 disabled:bg-gray-300 text-gray-900 font-bold py-3.5 rounded-full text-base transition-colors focus:outline-none focus:ring-4 focus:ring-white focus:ring-opacity-30 mt-2"
          >
            {loading ? 'Signing in...' : 'Login'}
          </button>
        </form>

        {/* Register link */}
        <p className="text-center text-gray-300 text-sm mt-6">
          Don't have an account?{' '}
          <Link to="/register" className="text-white font-bold hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
