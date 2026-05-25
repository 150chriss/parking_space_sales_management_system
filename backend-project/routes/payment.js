const express = require('express');
const router = express.Router();
const db = require('../db');

// GET all payments with full details
router.get('/', (req, res) => {
  const sql = `
    SELECT p.PaymentID, p.AmountPaid, p.PaymentDate,
           pr.RecordID, pr.EntryTime, pr.ExitTime, pr.Duration,
           pr.PlateNumber, pr.SlotNumber,
           c.DriverName, c.PhoneNumber
    FROM Payment p
    JOIN ParkingRecord pr ON p.RecordID = pr.RecordID
    JOIN Car c ON pr.PlateNumber = c.PlateNumber
    ORDER BY p.PaymentDate DESC
  `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ message: 'Error fetching payments', error: err.message });
    res.json(results);
  });
});

// ⚠️ IMPORTANT: /report/daily MUST come before /:id to avoid Express matching "report" as an id
// GET daily report - payments for a specific date
router.get('/report/daily', (req, res) => {
  const { date } = req.query;
  let sql = `
    SELECT p.PaymentID, p.AmountPaid, p.PaymentDate,
           pr.RecordID, pr.EntryTime, pr.ExitTime, pr.Duration,
           pr.PlateNumber, pr.SlotNumber,
           c.DriverName
    FROM Payment p
    JOIN ParkingRecord pr ON p.RecordID = pr.RecordID
    JOIN Car c ON pr.PlateNumber = c.PlateNumber
  `;
  const params = [];
  if (date) {
    sql += ' WHERE DATE(p.PaymentDate) = ?';
    params.push(date);
  }
  sql += ' ORDER BY p.PaymentDate DESC';
  db.query(sql, params, (err, results) => {
    if (err) return res.status(500).json({ message: 'Error generating report', error: err.message });
    res.json(results);
  });
});

// GET single payment by ID
router.get('/:id', (req, res) => {
  const sql = `
    SELECT p.PaymentID, p.AmountPaid, p.PaymentDate,
           pr.RecordID, pr.EntryTime, pr.ExitTime, pr.Duration,
           pr.PlateNumber, pr.SlotNumber,
           c.DriverName, c.PhoneNumber
    FROM Payment p
    JOIN ParkingRecord pr ON p.RecordID = pr.RecordID
    JOIN Car c ON pr.PlateNumber = c.PlateNumber
    WHERE p.PaymentID = ?
  `;
  db.query(sql, [req.params.id], (err, results) => {
    if (err) return res.status(500).json({ message: 'Error fetching payment', error: err.message });
    if (results.length === 0) return res.status(404).json({ message: 'Payment not found.' });
    res.json(results[0]);
  });
});

// POST - Record a payment
router.post('/', (req, res) => {
  const { amountPaid, paymentDate, recordId } = req.body;
  if (!amountPaid || !recordId) {
    return res.status(400).json({ message: 'Amount paid and record ID are required.' });
  }
  const pDate = paymentDate || new Date().toISOString().slice(0, 19).replace('T', ' ');

  // Check for duplicate payment
  db.query('SELECT * FROM Payment WHERE RecordID = ?', [recordId], (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (results.length > 0) {
      return res.status(409).json({ message: 'Payment for this parking record already exists.' });
    }

    // Get the parking record to find the slot
    db.query('SELECT SlotNumber, ExitTime FROM ParkingRecord WHERE RecordID = ?', [recordId], (err2, recResults) => {
      if (err2) return res.status(500).json({ message: 'Database error', error: err2.message });
      if (recResults.length === 0) return res.status(404).json({ message: 'Parking record not found.' });

      const { SlotNumber, ExitTime } = recResults[0];

      db.query(
        'INSERT INTO Payment (AmountPaid, PaymentDate, RecordID) VALUES (?, ?, ?)',
        [amountPaid, pDate, recordId],
        (err3, result) => {
          if (err3) return res.status(500).json({ message: 'Error recording payment', error: err3.message });

          // Always ensure the slot is freed when payment is recorded
          // (covers cases where exit was recorded but slot wasn't freed, or manual payment)
          if (ExitTime && SlotNumber) {
            db.query(
              "UPDATE ParkingSlot SET SlotStatus = 'Available' WHERE SlotNumber = ? AND SlotStatus = 'Occupied'",
              [SlotNumber],
              (err4) => {
                if (err4) console.error('Error freeing slot on payment:', err4.message);
              }
            );
          }

          res.status(201).json({ message: 'Payment recorded successfully.', paymentId: result.insertId });
        }
      );
    });
  });
});

// PUT - Update payment
router.put('/:id', (req, res) => {
  const { amountPaid, paymentDate } = req.body;
  if (!amountPaid) return res.status(400).json({ message: 'Amount is required.' });
  db.query(
    'UPDATE Payment SET AmountPaid = ?, PaymentDate = ? WHERE PaymentID = ?',
    [amountPaid, paymentDate, req.params.id],
    (err, result) => {
      if (err) return res.status(500).json({ message: 'Error updating payment', error: err.message });
      if (result.affectedRows === 0) return res.status(404).json({ message: 'Payment not found.' });
      res.json({ message: 'Payment updated successfully.' });
    }
  );
});

// DELETE - Remove payment
router.delete('/:id', (req, res) => {
  // Get the record's slot before deleting so we can restore slot status if needed
  const getPaymentSql = `
    SELECT p.PaymentID, pr.SlotNumber, pr.ExitTime
    FROM Payment p
    JOIN ParkingRecord pr ON p.RecordID = pr.RecordID
    WHERE p.PaymentID = ?
  `;
  db.query(getPaymentSql, [req.params.id], (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error', error: err.message });
    if (results.length === 0) return res.status(404).json({ message: 'Payment not found.' });

    db.query('DELETE FROM Payment WHERE PaymentID = ?', [req.params.id], (err2, result) => {
      if (err2) return res.status(500).json({ message: 'Error deleting payment', error: err2.message });
      res.json({ message: 'Payment deleted successfully.' });
    });
  });
});

module.exports = router;
