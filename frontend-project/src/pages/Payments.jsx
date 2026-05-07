import { useState, useEffect } from 'react';
import { getAllPayments, addPayment } from '../api/paymentAPI';
import { getAllRecords } from '../api/parkingRecordAPI';

function Payments() {
  const [payments, setPayments] = useState([]);
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState({ amountPaid: '', paymentDate: '', recordId: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchAll = async () => {
    try {
      const [pay, rec] = await Promise.all([getAllPayments(), getAllRecords()]);
      setPayments(pay.data);
      // Only show records that don't have a payment yet
      const paidRecordIds = pay.data.map(p => p.RecordID);
      setRecords(rec.data.filter(r => !paidRecordIds.includes(r.RecordID) && r.ExitTime));
    } catch (e) {
      setError('Failed to load data.');
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleRecordSelect = (e) => {
    const recordId = e.target.value;
    setForm({ ...form, recordId });
    if (recordId) {
      const rec = records.find(r => r.RecordID === parseInt(recordId));
      if (rec && rec.Duration) {
        const hours = rec.Duration < 1 ? 1 : Math.ceil(rec.Duration);
        setForm(prev => ({ ...prev, recordId, amountPaid: hours * 500 }));
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.amountPaid || !form.recordId) {
      setError('Amount and parking record are required.');
      return;
    }
    setLoading(true);
    try {
      await addPayment(form);
      setSuccess('Payment recorded successfully.');
      setForm({ amountPaid: '', paymentDate: '', recordId: '' });
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record payment.');
    } finally {
      setLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  const formatDateTime = (dt) => {
    if (!dt) return '—';
    return new Date(dt).toLocaleString();
  };

  const totalRevenue = payments.reduce((sum, p) => sum + parseFloat(p.AmountPaid || 0), 0);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">💰 Payment Management</h1>

      {/* Revenue Summary */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-xl p-6 mb-6 shadow-lg">
        <p className="text-purple-100 text-sm">Total Revenue</p>
        <p className="text-4xl font-bold mt-1">{totalRevenue.toLocaleString()} Rwf</p>
        <p className="text-purple-200 text-sm mt-1">{payments.length} payment(s) recorded</p>
      </div>

      {/* Form */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <h2 className="text-xl font-semibold text-gray-700 mb-4">Record Manual Payment</h2>

        {error && <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}
        {success && <div className="bg-green-50 border border-green-300 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">{success}</div>}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Parking Record *</label>
            <select
              name="recordId"
              value={form.recordId}
              onChange={handleRecordSelect}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              required
            >
              <option value="">Select completed record...</option>
              {records.map(r => (
                <option key={r.RecordID} value={r.RecordID}>
                  #{r.RecordID} - {r.PlateNumber} ({r.Duration} hrs)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Amount (Rwf) *</label>
            <input
              type="number"
              name="amountPaid"
              value={form.amountPaid}
              onChange={handleChange}
              placeholder="Amount in Rwf"
              min="0"
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Date</label>
            <input
              type="datetime-local"
              name="paymentDate"
              value={form.paymentDate}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-60"
            >
              {loading ? 'Saving...' : 'Record Payment'}
            </button>
          </div>
        </form>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-700 mb-4">Payment History ({payments.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-purple-50 text-purple-800">
                <th className="px-3 py-3 text-left font-semibold">#</th>
                <th className="px-3 py-3 text-left font-semibold">Plate Number</th>
                <th className="px-3 py-3 text-left font-semibold">Driver</th>
                <th className="px-3 py-3 text-left font-semibold">Entry Time</th>
                <th className="px-3 py-3 text-left font-semibold">Exit Time</th>
                <th className="px-3 py-3 text-left font-semibold">Duration (hrs)</th>
                <th className="px-3 py-3 text-left font-semibold">Amount (Rwf)</th>
                <th className="px-3 py-3 text-left font-semibold">Payment Date</th>
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 ? (
                <tr><td colSpan="8" className="text-center py-8 text-gray-400">No payments found.</td></tr>
              ) : (
                payments.map((pay, i) => (
                  <tr key={pay.PaymentID} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-3 py-3 text-gray-500">{i + 1}</td>
                    <td className="px-3 py-3 font-semibold text-blue-700">{pay.PlateNumber}</td>
                    <td className="px-3 py-3">{pay.DriverName}</td>
                    <td className="px-3 py-3">{formatDateTime(pay.EntryTime)}</td>
                    <td className="px-3 py-3">{formatDateTime(pay.ExitTime)}</td>
                    <td className="px-3 py-3">{pay.Duration}</td>
                    <td className="px-3 py-3 font-semibold text-green-700">{parseFloat(pay.AmountPaid).toLocaleString()}</td>
                    <td className="px-3 py-3">{formatDateTime(pay.PaymentDate)}</td>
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

export default Payments;
