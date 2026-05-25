const express = require('express');
const router = express.Router();
const Payment = require('../models/Payment');
const ParkingRecord = require('../models/ParkingRecord');
const ParkingSlot = require('../models/ParkingSlot');
const Car = require('../models/Car');

// Helper: build full payment object with joined data
async function buildPaymentObj(payment) {
  const record = await ParkingRecord.findOne({ RecordID: payment.RecordID });
  const car = record ? await Car.findOne({ PlateNumber: record.PlateNumber }) : null;
  return {
    PaymentID: payment.PaymentID,
    AmountPaid: payment.AmountPaid,
    PaymentDate: payment.PaymentDate,
    RecordID: payment.RecordID,
    EntryTime: record?.EntryTime || null,
    ExitTime: record?.ExitTime || null,
    Duration: record?.Duration || null,
    PlateNumber: record?.PlateNumber || '',
    SlotNumber: record?.SlotNumber || '',
    DriverName: car?.DriverName || '',
    PhoneNumber: car?.PhoneNumber || ''
  };
}

// GET all payments with full details
router.get('/', async (req, res) => {
  try {
    const payments = await Payment.find().sort({ PaymentDate: -1 });
    const result = await Promise.all(payments.map(buildPaymentObj));
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching payments', error: err.message });
  }
});

// GET daily report — MUST be before /:id
router.get('/report/daily', async (req, res) => {
  try {
    const { date } = req.query;
    let payments;

    if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      payments = await Payment.find({ PaymentDate: { $gte: start, $lte: end } }).sort({ PaymentDate: -1 });
    } else {
      payments = await Payment.find().sort({ PaymentDate: -1 });
    }

    const result = await Promise.all(payments.map(buildPaymentObj));
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Error generating report', error: err.message });
  }
});

// GET single payment by PaymentID
router.get('/:id', async (req, res) => {
  try {
    const payment = await Payment.findOne({ PaymentID: parseInt(req.params.id) });
    if (!payment) return res.status(404).json({ message: 'Payment not found.' });
    const result = await buildPaymentObj(payment);
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching payment', error: err.message });
  }
});

// POST - Record a payment
router.post('/', async (req, res) => {
  const { amountPaid, paymentDate, recordId } = req.body;
  if (!amountPaid || !recordId) {
    return res.status(400).json({ message: 'Amount paid and record ID are required.' });
  }

  try {
    // Check for duplicate payment
    const existing = await Payment.findOne({ RecordID: parseInt(recordId) });
    if (existing) {
      return res.status(409).json({ message: 'Payment for this parking record already exists.' });
    }

    // Get the parking record
    const record = await ParkingRecord.findOne({ RecordID: parseInt(recordId) });
    if (!record) return res.status(404).json({ message: 'Parking record not found.' });

    const pDate = paymentDate ? new Date(paymentDate) : new Date();
    const payment = await Payment.create({ AmountPaid: amountPaid, PaymentDate: pDate, RecordID: parseInt(recordId) });

    // Free the slot if the record has an exit time
    if (record.ExitTime && record.SlotNumber) {
      await ParkingSlot.findOneAndUpdate(
        { SlotNumber: record.SlotNumber, SlotStatus: 'Occupied' },
        { SlotStatus: 'Available' }
      );
    }

    res.status(201).json({ message: 'Payment recorded successfully.', paymentId: payment.PaymentID });
  } catch (err) {
    res.status(500).json({ message: 'Error recording payment', error: err.message });
  }
});

// PUT - Update payment
router.put('/:id', async (req, res) => {
  const { amountPaid, paymentDate } = req.body;
  if (!amountPaid) return res.status(400).json({ message: 'Amount is required.' });

  try {
    const payment = await Payment.findOneAndUpdate(
      { PaymentID: parseInt(req.params.id) },
      {
        AmountPaid: amountPaid,
        ...(paymentDate && { PaymentDate: new Date(paymentDate) })
      },
      { new: true }
    );
    if (!payment) return res.status(404).json({ message: 'Payment not found.' });
    res.json({ message: 'Payment updated successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Error updating payment', error: err.message });
  }
});

// DELETE - Remove payment
router.delete('/:id', async (req, res) => {
  try {
    const payment = await Payment.findOneAndDelete({ PaymentID: parseInt(req.params.id) });
    if (!payment) return res.status(404).json({ message: 'Payment not found.' });
    res.json({ message: 'Payment deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting payment', error: err.message });
  }
});

module.exports = router;
