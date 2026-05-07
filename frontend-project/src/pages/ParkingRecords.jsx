import { useState, useEffect } from 'react';
import { getAllRecords, addRecord, updateRecord, deleteRecord } from '../api/parkingRecordAPI';
import { getAllCars } from '../api/carAPI';
import { getAvailableSlots } from '../api/parkingSlotAPI';
import { addPayment } from '../api/paymentAPI';

function ParkingRecords() {
  const [records, setRecords] = useState([]);
  const [cars, setCars] = useState([]);
  const [slots, setSlots] = useState([]);
  const [form, setForm] = useState({ entryTime: '', plateNumber: '', slotNumber: '' });
  const [exitForm, setExitForm] = useState({ exitTime: '' });
  const [exitRecordId, setExitRecordId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [billData, setBillData] = useState(null);

  const fetchAll = async () => {
    try {
      const [rec, carList, slotList] = await Promise.all([
        getAllRecords(), getAllCars(), getAvailableSlots()
      ]);
      setRecords(rec.data);
      setCars(carList.data);
      setSlots(slotList.data);
    } catch (e) {
      setError('Failed to load data.');
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.entryTime || !form.plateNumber || !form.slotNumber) {
      setError('All fields are required.');
      return;
    }
    setLoading(true);
    try {
      await addRecord(form);
      setSuccess('Parking record created successfully.');
      setForm({ entryTime: '', plateNumber: '', slotNumber: '' });
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create record.');
    } finally {
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  const handleExitOpen = (record) => {
    setExitRecordId(record.RecordID);
    setExitForm({ exitTime: '' });
    setBillData(null);
    setError('');
  };

  const handleExitSubmit = async (e) => {
    e.preventDefault();
    if (!exitForm.exitTime) {
      setError('Exit time is required.');
      return;
    }
    setLoading(true);
    try {
      const res = await updateRecord(exitRecordId, { exitTime: exitForm.exitTime });
      const { duration, fee, recordId } = res.data;

      // Auto-record payment
      const paymentDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
      await addPayment({ amountPaid: fee, paymentDate, recordId });

      // Get record details for bill
      const record = records.find(r => r.RecordID === exitRecordId);
      setBillData({
        plateNumber: record?.PlateNumber,
        driverName: record?.DriverName,
        entryTime: record?.EntryTime,
        exitTime: exitForm.exitTime,
        duration,
        amountPaid: fee,
        paymentDate
      });

      setSuccess(`Exit recorded. Duration: ${duration} hrs. Fee: ${fee} Rwf`);
      setExitRecordId(null);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record exit.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this parking record?')) return;
    try {
      await deleteRecord(id);
      setSuccess('Record deleted.');
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed.');
    } finally {
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  const formatDateTime = (dt) => {
    if (!dt) return '—';
    return new Date(dt).toLocaleString();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">📋 Parking Records</h1>

      {/* Entry Form */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <h2 className="text-xl font-semibold text-gray-700 mb-4">Record Car Entry</h2>

        {error && <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}
        {success && <div className="bg-green-50 border border-green-300 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">{success}</div>}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Plate Number *</label>
            <select
              name="plateNumber"
              value={form.plateNumber}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              required
            >
              <option value="">Select car...</option>
              {cars.map(c => (
                <option key={c.PlateNumber} value={c.PlateNumber}>
                  {c.PlateNumber} - {c.DriverName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Parking Slot *</label>
            <select
              name="slotNumber"
              value={form.slotNumber}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              required
            >
              <option value="">Select available slot...</option>
              {slots.map(s => (
                <option key={s.SlotNumber} value={s.SlotNumber}>{s.SlotNumber}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Entry Time *</label>
            <input
              type="datetime-local"
              name="entryTime"
              value={form.entryTime}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              required
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-green-600 hover:bg-green-700 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-60"
            >
              {loading ? 'Saving...' : 'Record Entry'}
            </button>
          </div>
        </form>
      </div>

      {/* Exit Modal */}
      {exitRecordId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Record Car Exit</h3>
            {error && <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}
            <form onSubmit={handleExitSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Exit Time *</label>
                <input
                  type="datetime-local"
                  value={exitForm.exitTime}
                  onChange={(e) => setExitForm({ exitTime: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-60"
                >
                  {loading ? 'Processing...' : 'Confirm Exit & Pay'}
                </button>
                <button
                  type="button"
                  onClick={() => { setExitRecordId(null); setError(''); }}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-2.5 rounded-lg text-sm font-medium transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bill Modal */}
      {billData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md">
            <div className="text-center mb-4">
              <div className="text-4xl mb-2">🧾</div>
              <h3 className="text-xl font-bold text-blue-800">SmartPark - Parking Bill</h3>
              <p className="text-gray-500 text-sm">Rubavu District, Western Province</p>
            </div>
            <div className="border-t border-b border-gray-200 py-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-600">Plate Number:</span><span className="font-semibold">{billData.plateNumber}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Driver Name:</span><span className="font-semibold">{billData.driverName}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Entry Time:</span><span>{formatDateTime(billData.entryTime)}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Exit Time:</span><span>{formatDateTime(billData.exitTime)}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Duration:</span><span>{billData.duration} hour(s)</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Payment Date:</span><span>{formatDateTime(billData.paymentDate)}</span></div>
            </div>
            <div className="flex justify-between items-center mt-4 bg-blue-50 rounded-lg px-4 py-3">
              <span className="font-bold text-gray-700">Total Amount:</span>
              <span className="text-2xl font-bold text-blue-700">{billData.amountPaid} Rwf</span>
            </div>
            <button
              onClick={() => setBillData(null)}
              className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-sm font-medium transition-colors"
            >
              Close Bill
            </button>
          </div>
        </div>
      )}

      {/* Records Table */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-700 mb-4">All Parking Records ({records.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-blue-50 text-blue-800">
                <th className="px-3 py-3 text-left font-semibold">#</th>
                <th className="px-3 py-3 text-left font-semibold">Plate</th>
                <th className="px-3 py-3 text-left font-semibold">Driver</th>
                <th className="px-3 py-3 text-left font-semibold">Slot</th>
                <th className="px-3 py-3 text-left font-semibold">Entry Time</th>
                <th className="px-3 py-3 text-left font-semibold">Exit Time</th>
                <th className="px-3 py-3 text-left font-semibold">Duration (hrs)</th>
                <th className="px-3 py-3 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.length === 0 ? (
                <tr><td colSpan="8" className="text-center py-8 text-gray-400">No records found.</td></tr>
              ) : (
                records.map((rec, i) => (
                  <tr key={rec.RecordID} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-3 py-3 text-gray-500">{i + 1}</td>
                    <td className="px-3 py-3 font-semibold text-blue-700">{rec.PlateNumber}</td>
                    <td className="px-3 py-3">{rec.DriverName}</td>
                    <td className="px-3 py-3">{rec.SlotNumber}</td>
                    <td className="px-3 py-3">{formatDateTime(rec.EntryTime)}</td>
                    <td className="px-3 py-3">{rec.ExitTime ? formatDateTime(rec.ExitTime) : <span className="text-yellow-600 font-medium">Active</span>}</td>
                    <td className="px-3 py-3">{rec.Duration ?? '—'}</td>
                    <td className="px-3 py-3 flex gap-1 flex-wrap">
                      {!rec.ExitTime && (
                        <button
                          onClick={() => handleExitOpen(rec)}
                          className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1.5 rounded text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400"
                        >
                          Exit
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(rec.RecordID)}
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

export default ParkingRecords;
