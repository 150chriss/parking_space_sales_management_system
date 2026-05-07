import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getAllCars } from '../api/carAPI';
import { getAllSlots } from '../api/parkingSlotAPI';
import { getAllRecords } from '../api/parkingRecordAPI';
import { getAllPayments } from '../api/paymentAPI';

function Dashboard({ user }) {
  const [stats, setStats] = useState({ cars: 0, slots: 0, available: 0, occupied: 0, records: 0, payments: 0 });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [cars, slots, records, payments] = await Promise.all([
          getAllCars(), getAllSlots(), getAllRecords(), getAllPayments()
        ]);
        const available = slots.data.filter(s => s.SlotStatus === 'Available').length;
        const occupied = slots.data.filter(s => s.SlotStatus === 'Occupied').length;
        setStats({
          cars: cars.data.length,
          slots: slots.data.length,
          available,
          occupied,
          records: records.data.length,
          payments: payments.data.length
        });
      } catch (e) {
        // ignore
      }
    };
    fetchStats();
  }, []);

  const cards = [
    { label: 'Total Cars', value: stats.cars, icon: '🚗', color: 'bg-blue-500', link: '/cars' },
    { label: 'Total Slots', value: stats.slots, icon: '🅿️', color: 'bg-indigo-500', link: '/parking-slots' },
    { label: 'Available Slots', value: stats.available, icon: '✅', color: 'bg-green-500', link: '/parking-slots' },
    { label: 'Occupied Slots', value: stats.occupied, icon: '🔴', color: 'bg-red-500', link: '/parking-slots' },
    { label: 'Parking Records', value: stats.records, icon: '📋', color: 'bg-yellow-500', link: '/parking-records' },
    { label: 'Payments', value: stats.payments, icon: '💰', color: 'bg-purple-500', link: '/payments' },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-gray-500 mt-1">Welcome back, <span className="font-semibold text-blue-700">{user?.username}</span>!</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {cards.map((card) => (
          <Link
            key={card.label}
            to={card.link}
            className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 flex items-center gap-4 group"
          >
            <div className={`${card.color} text-white text-3xl w-14 h-14 rounded-xl flex items-center justify-center shadow-md group-hover:scale-110 transition-transform`}>
              {card.icon}
            </div>
            <div>
              <p className="text-gray-500 text-sm">{card.label}</p>
              <p className="text-3xl font-bold text-gray-800">{card.value}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-700 mb-4">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <Link to="/cars" className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors">
            + Add Car
          </Link>
          <Link to="/parking-slots" className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors">
            + Add Slot
          </Link>
          <Link to="/parking-records" className="bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors">
            + Record Entry
          </Link>
          <Link to="/payments" className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors">
            + Record Payment
          </Link>
          <Link to="/reports" className="bg-yellow-600 hover:bg-yellow-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors">
            📊 View Reports
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
