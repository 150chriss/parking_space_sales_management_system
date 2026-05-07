import { Link, useLocation } from 'react-router-dom';

function Navbar({ user }) {
  const location = useLocation();

  const navLinks = [
    { to: '/cars', label: '🚗 Cars' },
    { to: '/parking-slots', label: '🅿️ Parking Slots' },
    { to: '/parking-records', label: '📋 Parking Records' },
    { to: '/payments', label: '💰 Payments' },
    { to: '/reports', label: '📊 Reports' },
    { to: '/logout', label: '🔓 Logout' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-blue-800 text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link
            to="/dashboard"
            className="flex items-center gap-2 font-bold text-xl hover:text-blue-200 transition-colors"
          >
            <span className="text-2xl">🅿️</span>
            <span>SmartPark</span>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 ${
                  link.to === '/logout'
                    ? isActive(link.to)
                      ? 'bg-red-600 text-white'
                      : 'text-red-200 hover:bg-red-600 hover:text-white'
                    : isActive(link.to)
                    ? 'bg-blue-600 text-white'
                    : 'text-blue-100 hover:bg-blue-700 hover:text-white'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* User info (desktop) */}
          {user && (
            <div className="hidden md:flex items-center gap-2 text-blue-200 text-sm">
              <span>👤</span>
              <span className="font-medium">{user.username}</span>
            </div>
          )}
        </div>

        {/* Mobile Nav */}
        <div className="md:hidden pb-3 flex flex-wrap gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 ${
                link.to === '/logout'
                  ? isActive(link.to)
                    ? 'bg-red-600 text-white'
                    : 'text-red-200 hover:bg-red-600 hover:text-white'
                  : isActive(link.to)
                  ? 'bg-blue-600 text-white'
                  : 'text-blue-100 hover:bg-blue-700'
              }`}
            >
              {link.label}
            </Link>
          ))}
          {user && (
            <span className="px-3 py-1.5 text-blue-300 text-sm">👤 {user.username}</span>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
