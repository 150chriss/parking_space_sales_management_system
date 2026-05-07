import { useState, useEffect } from 'react';
import { getDailyReport, getAllPayments } from '../api/paymentAPI';

function Reports() {
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportData, setReportData] = useState([]);
  const [allPayments, setAllPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [billRecord, setBillRecord] = useState(null);

  useEffect(() => {
    fetchAllPayments();
    fetchReport();
  }, []);

  const fetchAllPayments = async () => {
    try {
      const res = await getAllPayments();
      setAllPayments(res.data);
    } catch (e) {
      // ignore
    }
  };

  const fetchReport = async (date) => {
    setLoading(true);
    setError('');
    try {
      const res = await getDailyReport(date || reportDate);
      setReportData(res.data);
    } catch (e) {
      setError('Failed to load report.');
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (e) => {
    setReportDate(e.target.value);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchReport(reportDate);
  };

  const formatDateTime = (dt) => {
    if (!dt) return '—';
    return new Date(dt).toLocaleString();
  };

  const totalRevenue = reportData.reduce((sum, p) => sum + parseFloat(p.AmountPaid || 0), 0);
  const allTimeRevenue = allPayments.reduce((sum, p) => sum + parseFloat(p.AmountPaid || 0), 0);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">📊 Reports</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-700 text-white rounded-xl p-5 shadow-md">
          <p className="text-blue-100 text-sm">All-Time Revenue</p>
          <p className="text-3xl font-bold mt-1">{allTimeRevenue.toLocaleString()} Rwf</p>
          <p className="text-blue-200 text-xs mt-1">{allPayments.length} total payments</p>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-700 text-white rounded-xl p-5 shadow-md">
          <p className="text-green-100 text-sm">Daily Revenue ({reportDate})</p>
          <p className="text-3xl font-bold mt-1">{totalRevenue.toLocaleString()} Rwf</p>
          <p className="text-green-200 text-xs mt-1">{reportData.length} payments today</p>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-700 text-white rounded-xl p-5 shadow-md">
          <p className="text-purple-100 text-sm">Avg. Per Transaction</p>
          <p className="text-3xl font-bold mt-1">
            {reportData.length > 0 ? Math.round(totalRevenue / reportData.length).toLocaleString() : 0} Rwf
          </p>
          <p className="text-purple-200 text-xs mt-1">For selected date</p>
        </div>
      </div>

      {/* Daily Report */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <h2 className="text-xl font-semibold text-gray-700">Daily Parking Payment Report</h2>
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="date"
              value={reportDate}
              onChange={handleDateChange}
              className="border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {loading ? 'Loading...' : 'Search'}
            </button>
          </form>
        </div>

        {error && <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-green-50 text-green-800">
                <th className="px-3 py-3 text-left font-semibold">#</th>
                <th className="px-3 py-3 text-left font-semibold">Plate Number</th>
                <th className="px-3 py-3 text-left font-semibold">Driver</th>
                <th className="px-3 py-3 text-left font-semibold">Entry Time</th>
                <th className="px-3 py-3 text-left font-semibold">Exit Time</th>
                <th className="px-3 py-3 text-left font-semibold">Duration (hrs)</th>
                <th className="px-3 py-3 text-left font-semibold">Amount (Rwf)</th>
                <th className="px-3 py-3 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {reportData.length === 0 ? (
                <tr><td colSpan="8" className="text-center py-8 text-gray-400">No payments found for {reportDate}.</td></tr>
              ) : (
                reportData.map((row, i) => (
                  <tr key={row.PaymentID} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-3 py-3 text-gray-500">{i + 1}</td>
                    <td className="px-3 py-3 font-semibold text-blue-700">{row.PlateNumber}</td>
                    <td className="px-3 py-3">{row.DriverName}</td>
                    <td className="px-3 py-3">{formatDateTime(row.EntryTime)}</td>
                    <td className="px-3 py-3">{formatDateTime(row.ExitTime)}</td>
                    <td className="px-3 py-3">{row.Duration}</td>
                    <td className="px-3 py-3 font-semibold text-green-700">{parseFloat(row.AmountPaid).toLocaleString()}</td>
                    <td className="px-3 py-3">
                      <button
                        onClick={() => setBillRecord(row)}
                        className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1.5 rounded text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400"
                      >
                        View Bill
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {reportData.length > 0 && (
              <tfoot>
                <tr className="bg-green-50 font-semibold">
                  <td colSpan="6" className="px-3 py-3 text-right text-green-800">Total Revenue:</td>
                  <td className="px-3 py-3 text-green-700 text-base">{totalRevenue.toLocaleString()} Rwf</td>
                  <td></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Bill Modal */}
      {billRecord && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md">
            <div className="text-center mb-4">
              <div className="text-4xl mb-2">🧾</div>
              <h3 className="text-xl font-bold text-blue-800">SmartPark - Parking Bill</h3>
              <p className="text-gray-500 text-sm">Rubavu District, Western Province, Rwanda</p>
              <p className="text-gray-400 text-xs mt-1">Bill #{billRecord.PaymentID}</p>
            </div>
            <div className="border-t border-b border-gray-200 py-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Plate Number:</span>
                <span className="font-semibold">{billRecord.PlateNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Driver Name:</span>
                <span className="font-semibold">{billRecord.DriverName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Entry Time:</span>
                <span>{formatDateTime(billRecord.EntryTime)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Exit Time:</span>
                <span>{formatDateTime(billRecord.ExitTime)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Duration:</span>
                <span>{billRecord.Duration} hour(s)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Rate:</span>
                <span>500 Rwf/hour (min. 1 hour)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Payment Date:</span>
                <span>{formatDateTime(billRecord.PaymentDate)}</span>
              </div>
            </div>
            <div className="flex justify-between items-center mt-4 bg-blue-50 rounded-lg px-4 py-3">
              <span className="font-bold text-gray-700">Total Amount Paid:</span>
              <span className="text-2xl font-bold text-blue-700">{parseFloat(billRecord.AmountPaid).toLocaleString()} Rwf</span>
            </div>
            <button
              onClick={() => setBillRecord(null)}
              className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Reports;
