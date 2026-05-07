import { useState, useEffect } from 'react';
import { getAllSlots, addSlot, updateSlot, deleteSlot } from '../api/parkingSlotAPI';

function ParkingSlots() {
  const [slots, setSlots] = useState([]);
  const [form, setForm] = useState({ slotNumber: '', slotStatus: 'Available' });
  const [editMode, setEditMode] = useState(false);
  const [editSlot, setEditSlot] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchSlots = async () => {
    try {
      const res = await getAllSlots();
      setSlots(res.data);
    } catch (e) {
      setError('Failed to load slots.');
    }
  };

  useEffect(() => { fetchSlots(); }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.slotNumber) {
      setError('Slot number is required.');
      return;
    }
    setLoading(true);
    try {
      if (editMode) {
        await updateSlot(editSlot, { slotStatus: form.slotStatus });
        setSuccess('Slot updated successfully.');
      } else {
        await addSlot(form);
        setSuccess('Slot added successfully.');
      }
      setForm({ slotNumber: '', slotStatus: 'Available' });
      setEditMode(false);
      setEditSlot('');
      fetchSlots();
    } catch (err) {
      setError(err.response?.data?.message || 'Operation failed.');
    } finally {
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  const handleEdit = (slot) => {
    setForm({ slotNumber: slot.SlotNumber, slotStatus: slot.SlotStatus });
    setEditMode(true);
    setEditSlot(slot.SlotNumber);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (slotNumber) => {
    if (!window.confirm(`Delete slot ${slotNumber}?`)) return;
    try {
      await deleteSlot(slotNumber);
      setSuccess('Slot deleted.');
      fetchSlots();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed.');
    } finally {
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  const handleCancel = () => {
    setForm({ slotNumber: '', slotStatus: 'Available' });
    setEditMode(false);
    setEditSlot('');
    setError('');
  };

  const available = slots.filter(s => s.SlotStatus === 'Available').length;
  const occupied = slots.filter(s => s.SlotStatus === 'Occupied').length;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">🅿️ Parking Slot Management</h1>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-blue-700">{slots.length}</p>
          <p className="text-sm text-blue-600">Total Slots</p>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-green-700">{available}</p>
          <p className="text-sm text-green-600">Available</p>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-red-700">{occupied}</p>
          <p className="text-sm text-red-600">Occupied</p>
        </div>
      </div>

      {/* Form */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <h2 className="text-xl font-semibold text-gray-700 mb-4">
          {editMode ? 'Edit Slot' : 'Add New Parking Slot'}
        </h2>

        {error && <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}
        {success && <div className="bg-green-50 border border-green-300 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">{success}</div>}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Slot Number *</label>
            <input
              type="text"
              name="slotNumber"
              value={form.slotNumber}
              onChange={handleChange}
              placeholder="e.g. A1, B2"
              disabled={editMode}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 transition"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              name="slotStatus"
              value={form.slotStatus}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            >
              <option value="Available">Available</option>
              <option value="Occupied">Occupied</option>
            </select>
          </div>
          <div className="flex items-end gap-3">
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
            >
              {loading ? 'Saving...' : editMode ? 'Update Slot' : 'Add Slot'}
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
        <h2 className="text-xl font-semibold text-gray-700 mb-4">All Parking Slots</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-blue-50 text-blue-800">
                <th className="px-4 py-3 text-left font-semibold">#</th>
                <th className="px-4 py-3 text-left font-semibold">Slot Number</th>
                <th className="px-4 py-3 text-left font-semibold">Status</th>
                <th className="px-4 py-3 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {slots.length === 0 ? (
                <tr><td colSpan="4" className="text-center py-8 text-gray-400">No slots found.</td></tr>
              ) : (
                slots.map((slot, i) => (
                  <tr key={slot.SlotNumber} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                    <td className="px-4 py-3 font-semibold text-blue-700">{slot.SlotNumber}</td>
                    <td className="px-4 py-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        slot.SlotStatus === 'Available'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {slot.SlotStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 flex gap-2">
                      <button
                        onClick={() => handleEdit(slot)}
                        className="bg-yellow-400 hover:bg-yellow-500 text-white px-3 py-1.5 rounded text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-400"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(slot.SlotNumber)}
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

export default ParkingSlots;
