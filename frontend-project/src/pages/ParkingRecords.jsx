import { useState, useEffect, useRef } from 'react';
import { getAllRecords, addRecord, updateRecord, deleteRecord } from '../api/parkingRecordAPI';
import { getAllCars } from '../api/carAPI';
import { getAvailableSlots, getAllSlots } from '../api/parkingSlotAPI';
import { addPayment, getAllPayments } from '../api/paymentAPI';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

const fmt = (dt) => dt ? new Date(dt).toLocaleString() : '—';

const getCurrentDateTimeLocal = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
};

const calculateEstimatedFee = (entryTime, exitTimeStr) => {
  if (!entryTime || !exitTimeStr) return 0;
  const entry = new Date(entryTime);
  const exit = new Date(exitTimeStr);
  if (exit <= entry) return 0;
  const diffHours = (exit - entry) / (1000 * 60 * 60);
  const hours = diffHours < 1 ? 1 : Math.ceil(diffHours);
  return hours * 500;
};

function ParkingRecords() {
  const [records, setRecords] = useState([]);
  const [cars, setCars] = useState([]);
  const [slots, setSlots] = useState([]);        // available slots for entry form
  const [allSlots, setAllSlots] = useState([]);  // all slots for edit form
  const [payments, setPayments] = useState([]);

  // Entry form
  const [form, setForm] = useState({ entryTime: '', plateNumber: '', slotNumber: '' });

  // Edit record modal (update entry time / slot before exit)
  const [editRecord, setEditRecord] = useState(null);
  const [editForm, setEditForm] = useState({ entryTime: '', slotNumber: '' });

  // Exit modal
  const [exitRecordId, setExitRecordId] = useState(null);
  const [exitRecord, setExitRecord] = useState(null);
  const [exitTime, setExitTime] = useState('');

  // Bill modal
  const [bill, setBill] = useState(null);
  const billRef = useRef(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const handlePrintBill = () => {
    if (!billRef.current) return;
    const printWindow = window.open('', '', 'width=800,height=900');
    printWindow.document.write(`
      <html>
        <head>
          <title>SmartPark Bill - ${bill?.plateNumber}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;900&display=swap" rel="stylesheet">
          <style>body { font-family: 'Inter', sans-serif; background: white; }</style>
        </head>
        <body class="p-8 flex items-center justify-center">
          <div class="w-full max-w-md border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
            ${billRef.current.innerHTML}
          </div>
          <script>
            setTimeout(() => {
              window.print();
              window.close();
            }, 1000);
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleDownloadPDF = async () => {
    if (!billRef.current) return;
    try {
      setIsDownloading(true);
      const canvas = await html2canvas(billRef.current, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const pdfWidth = 210; // A4 width in mm
      const margin = 20;
      const contentWidth = pdfWidth - margin * 2;
      const contentHeight = (canvas.height * contentWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', margin, margin, contentWidth, contentHeight);
      pdf.save(`SmartPark_Bill_${bill.plateNumber}.pdf`);
    } catch (err) {
      setError('Failed to generate PDF.');
    } finally {
      setIsDownloading(false);
    }
  };

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchAll = async () => {
    try {
      const [rec, carList, slotList, allSlotList, payList] = await Promise.all([
        getAllRecords(), getAllCars(), getAvailableSlots(), getAllSlots(), getAllPayments()
      ]);
      setRecords(rec.data);
      setCars(carList.data);
      setSlots(slotList.data);
      setAllSlots(allSlotList.data);
      setPayments(payList.data);
    } catch { setError('Failed to load data.'); }
  };

  useEffect(() => { fetchAll(); }, []);

  // ── Entry ──────────────────────────────────────────────
  const handleEntrySubmit = async (e) => {
    e.preventDefault();
    if (!form.entryTime || !form.plateNumber || !form.slotNumber) { setError('All fields are required.'); return; }
    setLoading(true);
    try {
      await addRecord(form);
      setSuccess('Car entry recorded successfully.');
      setForm({ entryTime: '', plateNumber: '', slotNumber: '' });
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create record.');
    } finally { setLoading(false); setTimeout(() => setSuccess(''), 3000); }
  };

  // ── Edit record ────────────────────────────────────────
  const openEdit = (rec) => {
    const dt = rec.EntryTime ? new Date(rec.EntryTime).toISOString().slice(0, 16) : '';
    setEditRecord(rec);
    setEditForm({ entryTime: dt, slotNumber: rec.SlotNumber });
    setError('');
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editForm.entryTime) { setError('Entry time is required.'); return; }
    setLoading(true);
    try {
      await updateRecord(editRecord.RecordID, { entryTime: editForm.entryTime, slotNumber: editForm.slotNumber });
      setSuccess('Record updated successfully.');
      setEditRecord(null);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed.');
    } finally { setLoading(false); setTimeout(() => setSuccess(''), 3000); }
  };

  // ── Exit ───────────────────────────────────────────────
  const handleExitSubmit = async (e) => {
    e.preventDefault();
    if (!exitTime) { setError('Exit time is required.'); return; }
    if (new Date(exitTime) <= new Date(exitRecord.EntryTime)) {
      setError('Exit time must be after the entry time.');
      return;
    }
    setLoading(true);
    try {
      const res = await updateRecord(exitRecordId, { exitTime });
      const { duration, fee } = res.data;
      const paymentDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
      await addPayment({ amountPaid: fee, paymentDate, recordId: exitRecordId });
      setBill({
        plateNumber: exitRecord?.PlateNumber,
        driverName: exitRecord?.DriverName,
        slotNumber: exitRecord?.SlotNumber,
        entryTime: exitRecord?.EntryTime,
        exitTime, duration, amountPaid: fee, paymentDate
      });
      setSuccess(`Exit recorded. Duration: ${duration} hrs. Fee: ${fee} Rwf`);
      setExitRecordId(null); setExitRecord(null); setExitTime('');
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record exit.');
    } finally { setLoading(false); }
  };

  // ── Delete ─────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this parking record? This cannot be undone.')) return;
    try { await deleteRecord(id); setSuccess('Record deleted.'); fetchAll(); }
    catch (err) { setError(err.response?.data?.message || 'Delete failed.'); }
    finally { setTimeout(() => setSuccess(''), 3000); }
  };

  // ── View bill for completed record ─────────────────────
  const viewBill = (rec) => {
    const payment = payments.find(p => p.RecordID === rec.RecordID);
    if (!payment) { setError('No payment found for this record.'); return; }
    setBill({
      plateNumber: rec.PlateNumber,
      driverName: rec.DriverName,
      slotNumber: rec.SlotNumber,
      entryTime: rec.EntryTime,
      exitTime: rec.ExitTime,
      duration: rec.Duration,
      amountPaid: payment.AmountPaid,
      paymentDate: payment.PaymentDate,
      paymentId: payment.PaymentID,
    });
  };

  const active = records.filter(r => !r.ExitTime).length;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="mb-8 animate-fade-in-up">
          <h1 className="text-4xl font-extrabold gradient-text tracking-tight mb-2">Parking Records</h1>
          <p className="text-slate-500 text-sm font-medium">Record car entries, exits, and auto-generate payments with ease.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 animate-fade-in-up delay-100">
          {[
            { label: 'Total Records', value: records.length, bg: 'from-blue-500 to-indigo-600', shadow: 'shadow-blue-200/50' },
            { label: 'Active (Parked)', value: active, bg: 'from-amber-400 to-orange-500', shadow: 'shadow-amber-200/50' },
            { label: 'Completed', value: records.length - active, bg: 'from-emerald-400 to-teal-500', shadow: 'shadow-emerald-200/50' },
          ].map(s => (
            <div key={s.label} className={`bg-gradient-to-br ${s.bg} text-white rounded-2xl p-6 text-center shadow-xl ${s.shadow} transform hover:-translate-y-1 transition-all duration-300`}>
              <p className="text-4xl font-black tracking-tight">{s.value}</p>
              <p className="text-sm font-semibold mt-2 opacity-90 uppercase tracking-wider">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Alerts */}
        {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm font-medium">{error}</div>}
        {success && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl mb-4 text-sm font-medium">{success}</div>}

        {/* Entry Form */}
        <div className="glass-card rounded-2xl p-6 mb-8 animate-fade-in-up delay-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1.5 h-6 rounded-full bg-gradient-to-b from-indigo-500 to-violet-600"></div>
            <h2 className="text-lg font-extrabold text-slate-800">Record Car Entry</h2>
          </div>
          <form onSubmit={handleEntrySubmit} className="grid grid-cols-1 md:grid-cols-4 gap-5">
            <div>
              <label className="label-text">Plate Number *</label>
              <select
                value={form.plateNumber}
                onChange={e => { setForm({ ...form, plateNumber: e.target.value }); setError(''); }}
                className="input-field"
                required
              >
                <option value="">Select car...</option>
                {cars.map(c => <option key={c.PlateNumber} value={c.PlateNumber}>{c.PlateNumber} — {c.DriverName}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text">Available Slot *</label>
              <select
                value={form.slotNumber}
                onChange={e => { setForm({ ...form, slotNumber: e.target.value }); setError(''); }}
                className="input-field"
                required
              >
                <option value="">Select slot...</option>
                {slots.map(s => <option key={s.SlotNumber} value={s.SlotNumber}>{s.SlotNumber}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text">Entry Time *</label>
              <input
                type="datetime-local" value={form.entryTime}
                onChange={e => { setForm({ ...form, entryTime: e.target.value }); setError(''); }}
                className="input-field"
                required
              />
            </div>
            <div className="flex items-end">
              <button type="submit" disabled={loading}
                className="w-full btn-primary py-2.5 rounded-xl text-sm">
                {loading ? 'Saving...' : 'Record Entry'}
              </button>
            </div>
          </form>
        </div>

        {/* ── Edit Record Modal ── */}
        {editRecord && (
          <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
              <h3 className="text-lg font-bold text-gray-800 mb-1">Edit Parking Record</h3>
              <p className="text-sm text-gray-500 mb-4">
                Car: <strong className="text-gray-800">{editRecord.PlateNumber}</strong> — {editRecord.DriverName}
              </p>
              {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">{error}</div>}
              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-1.5">Entry Time *</label>
                  <input
                    type="datetime-local" value={editForm.entryTime}
                    onChange={e => setEditForm({ ...editForm, entryTime: e.target.value })}
                    className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-yellow-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-1.5">Slot Number</label>
                  <select
                    value={editForm.slotNumber}
                    onChange={e => setEditForm({ ...editForm, slotNumber: e.target.value })}
                    className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-yellow-500"
                  >
                    {allSlots.map(s => (
                      <option key={s.SlotNumber} value={s.SlotNumber}>
                        {s.SlotNumber} — {s.SlotStatus}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-3">
                  <button type="submit" disabled={loading}
                    className="flex-1 bg-yellow-500 hover:bg-yellow-600 disabled:bg-yellow-300 text-white font-bold py-2.5 rounded-xl text-sm transition-colors">
                    {loading ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button type="button" onClick={() => { setEditRecord(null); setError(''); }}
                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2.5 rounded-xl text-sm transition-colors">
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── Exit Modal ── */}
        {exitRecordId && (
          <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
              <h3 className="text-lg font-bold text-gray-800 mb-1">Record Car Exit</h3>
              <p className="text-sm text-gray-500 mb-1">
                Car: <strong className="text-gray-800">{exitRecord?.PlateNumber}</strong> — {exitRecord?.DriverName}
              </p>
              <p className="text-xs text-gray-400 mb-4">
                Entry: {fmt(exitRecord?.EntryTime)} | Slot: {exitRecord?.SlotNumber}
              </p>
              <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 mb-4 text-xs text-blue-700 font-medium">
                Fee: 500 Rwf/hour (minimum 1 hour). Payment will be auto-recorded.
                {exitTime && exitRecord && (
                  <div className="mt-2 pt-2 border-t border-blue-200 text-sm font-bold text-blue-900">
                    Estimated Amount to Pay: {calculateEstimatedFee(exitRecord.EntryTime, exitTime)} Rwf
                  </div>
                )}
              </div>
              {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">{error}</div>}
              <form onSubmit={handleExitSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-1.5">Exit Time *</label>
                  <input
                    type="datetime-local" value={exitTime}
                    onChange={e => setExitTime(e.target.value)}
                    className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div className="flex gap-3">
                  <button type="submit" disabled={loading}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold py-2.5 rounded-xl text-sm transition-colors">
                    {loading ? 'Processing...' : 'Confirm Exit & Pay'}
                  </button>
                  <button type="button" onClick={() => { setExitRecordId(null); setExitRecord(null); setError(''); }}
                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2.5 rounded-xl text-sm transition-colors">
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── Bill Modal ── */}
        {bill && (
          <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in-up">
              {/* Printable area */}
              <div ref={billRef} className="bg-white">
                <div className="bg-gradient-to-r from-blue-900 to-indigo-900 px-6 py-6 text-center text-white">
                  <p className="text-3xl font-black mb-1 tracking-tighter">SP</p>
                  <h3 className="text-xl font-bold tracking-wide">SmartPark — Parking Bill</h3>
                  <p className="text-blue-200 text-xs mt-1">Rubavu District, Western Province, Rwanda</p>
                  {bill.paymentId && <p className="text-blue-300 font-mono text-xs mt-1.5 bg-blue-950/50 inline-block px-2 py-0.5 rounded">Bill #{bill.paymentId}</p>}
                </div>
                <div className="p-6 space-y-3">
                  {[
                    ['Plate Number', bill.plateNumber],
                    ['Driver Name', bill.driverName],
                    ['Slot Number', bill.slotNumber],
                    ['Entry Time', fmt(bill.entryTime)],
                    ['Exit Time', fmt(bill.exitTime)],
                    ['Duration', `${bill.duration} hour(s)`],
                    ['Rate', '500 Rwf/hour (min. 1 hour)'],
                    ['Payment Date', fmt(bill.paymentDate)],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between items-center border-b border-gray-100 pb-2 text-sm">
                      <span className="text-gray-500 font-medium">{label}</span>
                      <span className="font-bold text-gray-800">{value}</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-4 mt-4">
                    <span className="font-bold text-indigo-900 uppercase tracking-wide text-xs">Total Amount Paid</span>
                    <span className="text-2xl font-black text-indigo-700">{bill.amountPaid} <span className="text-sm font-bold text-indigo-500">Rwf</span></span>
                  </div>
                </div>
              </div>
              {/* Actions */}
              <div className="px-6 pb-6 pt-2 flex gap-3">
                <button onClick={handlePrintBill}
                  className="flex-1 btn-secondary py-3 rounded-xl text-sm flex items-center justify-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
                  Print
                </button>
                <button onClick={handleDownloadPDF} disabled={isDownloading}
                  className="flex-1 btn-success py-3 rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-70">
                  {isDownloading ? (
                    'Downloading...'
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                      PDF
                    </>
                  )}
                </button>
                <button onClick={() => setBill(null)}
                  className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold py-3 rounded-xl text-sm transition-colors">
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Records Table */}
        <div className="glass-card rounded-2xl p-6 animate-fade-in-up delay-300">
          <div className="flex items-center gap-3 mb-6">
            <h2 className="text-lg font-extrabold text-slate-800">All Parking Records</h2>
            <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-3 py-1 rounded-full shadow-inner">{records.length}</span>
          </div>
          <div className="overflow-x-auto rounded-xl shadow-sm border border-slate-100">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-left border-b border-slate-200 uppercase tracking-wider text-xs">
                  <th className="px-4 py-4 font-bold rounded-tl-xl">#</th>
                  <th className="px-4 py-4 font-bold">Plate</th>
                  <th className="px-4 py-4 font-bold">Driver</th>
                  <th className="px-4 py-4 font-bold">Slot</th>
                  <th className="px-4 py-4 font-bold">Entry Time</th>
                  <th className="px-4 py-4 font-bold">Exit Time</th>
                  <th className="px-4 py-4 font-bold">Duration</th>
                  <th className="px-4 py-4 font-bold">Status</th>
                  <th className="px-4 py-4 font-bold rounded-tr-xl">Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.length === 0 ? (
                  <tr><td colSpan="9" className="text-center py-16 text-slate-400 text-sm bg-white">No records found. Record a car entry above.</td></tr>
                ) : records.map((rec, i) => (
                  <tr key={rec.RecordID} className="bg-white border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-4 text-slate-400 font-medium">{i + 1}</td>
                    <td className="px-4 py-4">
                      <span className="bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs px-2.5 py-1 rounded-lg shadow-sm">{rec.PlateNumber}</span>
                    </td>
                    <td className="px-4 py-4 font-semibold text-slate-800">{rec.DriverName}</td>
                    <td className="px-4 py-4">
                      <span className="bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold text-xs px-2.5 py-1 rounded-lg shadow-sm">{rec.SlotNumber}</span>
                    </td>
                    <td className="px-4 py-4 text-slate-600 text-xs font-medium">{fmt(rec.EntryTime)}</td>
                    <td className="px-4 py-4 text-slate-600 text-xs font-medium">{rec.ExitTime ? fmt(rec.ExitTime) : '—'}</td>
                    <td className="px-4 py-4 text-slate-600 font-medium">{rec.Duration != null ? `${rec.Duration} hrs` : '—'}</td>
                    <td className="px-4 py-4">
                      {rec.ExitTime
                        ? <span className="bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs px-2.5 py-1 rounded-full shadow-sm">Done</span>
                        : <span className="bg-amber-100 text-amber-700 border border-amber-200 font-bold text-xs px-2.5 py-1 rounded-full shadow-sm">Active</span>
                      }
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex gap-2 flex-wrap">
                        {!rec.ExitTime && (
                          <>
                            <button
                              onClick={() => openEdit(rec)}
                              className="btn-warning px-3 py-1.5 rounded-lg text-xs">
                              Edit
                            </button>
                            <button
                              onClick={() => { setExitRecordId(rec.RecordID); setExitRecord(rec); setExitTime(getCurrentDateTimeLocal()); setError(''); }}
                              className="btn-primary px-3 py-1.5 rounded-lg text-xs">
                              Exit
                            </button>
                          </>
                        )}
                        {rec.ExitTime && (
                          <button
                            onClick={() => viewBill(rec)}
                            className="bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:from-violet-600 hover:to-fuchsia-600 text-white font-medium shadow-md shadow-violet-200 transition-all duration-300 active:scale-95 px-3 py-1.5 rounded-lg text-xs">
                            Bill
                          </button>
                        )}
                        <button onClick={() => handleDelete(rec.RecordID)}
                          className="btn-danger px-3 py-1.5 rounded-lg text-xs">
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}

export default ParkingRecords;
