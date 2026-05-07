import { useState, useEffect } from 'react';
import { getAllCars, addCar, updateCar, deleteCar } from '../api/carAPI';

function Cars() {
  const [cars, setCars] = useState([]);
  const [form, setForm] = useState({ plateNumber: '', driverName: '', phoneNumber: '' });
  const [editMode, setEditMode] = useState(false);
  const [editPlate, setEditPlate] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const fetchCars = async () => {
    try {
      const res = await getAllCars();
      setCars(res.data);
    } catch (e) {
      setError('Failed to load cars.');
    }
  };

  useEffect(() => { fetchCars(); }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.plateNumber || !form.driverName || !form.phoneNumber) {
      setError('All fields are required.');
      return;
    }
    setLoading(true);
    try {
      if (editMode) {
        await updateCar(editPlate, { driverName: form.driverName, phoneNumber: form.phoneNumber });
        setSuccess('Car updated successfully.');
      } else {
        await addCar(form);
        setSuccess('Car added successfully.');
      }
      setForm({ plateNumber: '', driverName: '', phoneNumber: '' });
      setEditMode(false);
      setEditPlate('');
      fetchCars();
    } catch (err) {
      setError(err.response?.data?.message || 'Operation failed.');
    } finally {
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  const handleEdit = (car) => {
    setForm({ plateNumber: car.PlateNumber, driverName: car.DriverName, phoneNumber: car.PhoneNumber });
    setEditMode(true);
    setEditPlate(car.PlateNumber);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (plateNumber) => {
    if (!window.confirm(`Delete car ${plateNumber}?`)) return;
    try {
      await deleteCar(plateNumber);
      setSuccess('Car deleted.');
      fetchCars();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed.');
    } finally {
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  const handleCancel = () => {
    setForm({ plateNumber: '', driverName: '', phoneNumber: '' });
    setEditMode(false);
    setEditPlate('');
    setError('');
  };

  const filtered = cars.filter(c =>
    c.PlateNumber.toLowerCase().includes(search.toLowerCase()) ||
    c.DriverName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">🚗 Car Management</h1>

      {/* Form */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <h2 className="text-xl font-semibold text-gray-700 mb-4">
          {editMode ? 'Edit Car' : 'Add New Car'}
        </h2>

        {error && <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}
        {success && <div className="bg-green-50 border border-green-300 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">{success}</div>}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Plate Number *</label>
            <input
              type="text"
              name="plateNumber"
              value={form.plateNumber}
              onChange={handleChange}
              placeholder="e.g. RAB 123 A"
              disabled={editMode}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 transition"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Driver Name *</label>
            <input
              type="text"
              name="driverName"
              value={form.driverName}
              onChange={handleChange}
              placeholder="Full name"
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number *</label>
            <input
              type="text"
              name="phoneNumber"
              value={form.phoneNumber}
              onChange={handleChange}
              placeholder="e.g. 0788000000"
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              required
            />
          </div>
          <div className="md:col-span-3 flex gap-3">
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
            >
              {loading ? 'Saving...' : editMode ? 'Update Car' : 'Add Car'}
            </button>
            {editMode && (
              <button
                type="button"
                onClick={handleCancel}
                className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-6 py-2.5 rounded-lg text-sm font-medium transition-colors"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-xl font-semibold text-gray-700">Registered Cars ({filtered.length})</h2>
          <input
            type="text"
            placeholder="Search by plate or driver..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-64"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-blue-50 text-blue-800">
                <th className="px-4 py-3 text-left font-semibold rounded-tl-lg">#</th>
                <th className="px-4 py-3 text-left font-semibold">Plate Number</th>
                <th className="px-4 py-3 text-left font-semibold">Driver Name</th>
                <th className="px-4 py-3 text-left font-semibold">Phone Number</th>
                <th className="px-4 py-3 text-left font-semibold rounded-tr-lg">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan="5" className="text-center py-8 text-gray-400">No cars found.</td></tr>
              ) : (
                filtered.map((car, i) => (
                  <tr key={car.PlateNumber} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                    <td className="px-4 py-3 font-semibold text-blue-700">{car.PlateNumber}</td>
                    <td className="px-4 py-3">{car.DriverName}</td>
                    <td className="px-4 py-3">{car.PhoneNumber}</td>
                    <td className="px-4 py-3 flex gap-2">
                      <button
                        onClick={() => handleEdit(car)}
                        className="bg-yellow-400 hover:bg-yellow-500 text-white px-3 py-1.5 rounded text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-400"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(car.PlateNumber)}
                        className="bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-red-400"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Cars;
