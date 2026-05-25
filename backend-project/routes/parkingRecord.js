const express = require('express');
const router = express.Router();
const ParkingRecord = require('../models/ParkingRecord');
const ParkingSlot = require('../models/ParkingSlot');
const Car = require('../models/Car');

// Helper: calculate duration in hours
function calculateDuration(entryTime, exitTime) {
  const diffMs = new Date(exitTime) - new Date(entryTime);
  return parseFloat((diffMs / (1000 * 60 * 60)).toFixed(2));
}

// Helper: calculate parking fee (500 Rwf/hour, minimum 1 hour)
function calculateFee(duration) {
  const hours = duration < 1 ? 1 : Math.ceil(duration);
  return hours * 500;
}

// GET all parking records with car info (populate)
router.get('/', async (req, res) => {
  try {
    const records = await ParkingRecord.find().sort({ EntryTime: -1 });

    // Manually join Car data (since we store PlateNumber as string ref)
    const result = await Promise.all(records.map(async (rec) => {
      const car = await Car.findOne({ PlateNumber: rec.PlateNumber });
      return {
        RecordID: rec.RecordID,
        EntryTime: rec.EntryTime,
        ExitTime: rec.ExitTime,
        Duration: rec.Duration,
        PlateNumber: rec.PlateNumber,
        SlotNumber: rec.SlotNumber,
        DriverName: car?.DriverName || '',
        PhoneNumber: car?.PhoneNumber || ''
      };
    }));

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching records', error: err.message });
  }
});

// GET only active (no exit) parking records
router.get('/active', async (req, res) => {
  try {
    const records = await ParkingRecord.find({ ExitTime: null }).sort({ EntryTime: -1 });

    const result = await Promise.all(records.map(async (rec) => {
      const car = await Car.findOne({ PlateNumber: rec.PlateNumber });
      return {
        RecordID: rec.RecordID,
        EntryTime: rec.EntryTime,
        ExitTime: rec.ExitTime,
        Duration: rec.Duration,
        PlateNumber: rec.PlateNumber,
        SlotNumber: rec.SlotNumber,
        DriverName: car?.DriverName || '',
        PhoneNumber: car?.PhoneNumber || ''
      };
    }));

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching active records', error: err.message });
  }
});

// GET single parking record by RecordID
router.get('/:id', async (req, res) => {
  try {
    const rec = await ParkingRecord.findOne({ RecordID: parseInt(req.params.id) });
    if (!rec) return res.status(404).json({ message: 'Record not found.' });

    const car = await Car.findOne({ PlateNumber: rec.PlateNumber });
    res.json({
      RecordID: rec.RecordID,
      EntryTime: rec.EntryTime,
      ExitTime: rec.ExitTime,
      Duration: rec.Duration,
      PlateNumber: rec.PlateNumber,
      SlotNumber: rec.SlotNumber,
      DriverName: car?.DriverName || '',
      PhoneNumber: car?.PhoneNumber || ''
    });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching record', error: err.message });
  }
});

// POST - Create a new parking record (car entry)
router.post('/', async (req, res) => {
  const { entryTime, plateNumber, slotNumber } = req.body;
  if (!entryTime || !plateNumber || !slotNumber) {
    return res.status(400).json({ message: 'Entry time, plate number, and slot number are required.' });
  }

  try {
    // Check slot is available
    const slot = await ParkingSlot.findOne({ SlotNumber: slotNumber, SlotStatus: 'Available' });
    if (!slot) {
      return res.status(400).json({ message: 'Slot is not available.' });
    }

    // Check car exists
    const car = await Car.findOne({ PlateNumber: plateNumber });
    if (!car) {
      return res.status(404).json({ message: 'Car not found. Please register the car first.' });
    }

    const record = await ParkingRecord.create({ EntryTime: entryTime, PlateNumber: plateNumber, SlotNumber: slotNumber });

    // Mark slot as occupied
    await ParkingSlot.findOneAndUpdate({ SlotNumber: slotNumber }, { SlotStatus: 'Occupied' });

    res.status(201).json({ message: 'Parking record created successfully.', recordId: record.RecordID });
  } catch (err) {
    res.status(500).json({ message: 'Error creating record', error: err.message });
  }
});

// PUT - Update parking record (exit OR edit entry details)
router.put('/:id', async (req, res) => {
  const { exitTime, entryTime, slotNumber } = req.body;
  const recordId = parseInt(req.params.id);

  try {
    const record = await ParkingRecord.findOne({ RecordID: recordId });
    if (!record) return res.status(404).json({ message: 'Record not found.' });

    // ── EDIT mode: update entry time / slot before exit ──
    if (!exitTime && (entryTime || slotNumber)) {
      record.EntryTime = entryTime || record.EntryTime;
      record.SlotNumber = slotNumber || record.SlotNumber;
      await record.save();
      return res.json({ message: 'Record updated successfully.' });
    }

    // ── EXIT mode ──
    if (!exitTime) {
      return res.status(400).json({ message: 'Exit time is required.' });
    }

    const duration = calculateDuration(record.EntryTime, exitTime);
    const fee = calculateFee(duration);

    record.ExitTime = exitTime;
    record.Duration = duration;
    await record.save();

    // Free the slot
    await ParkingSlot.findOneAndUpdate(
      { SlotNumber: record.SlotNumber },
      { SlotStatus: 'Available' }
    );

    res.json({
      message: 'Parking record updated successfully.',
      duration,
      fee,
      recordId
    });
  } catch (err) {
    res.status(500).json({ message: 'Error updating record', error: err.message });
  }
});

// DELETE - Remove parking record
router.delete('/:id', async (req, res) => {
  try {
    const record = await ParkingRecord.findOne({ RecordID: parseInt(req.params.id) });
    if (!record) return res.status(404).json({ message: 'Record not found.' });

    const slotNumber = record.SlotNumber;
    await ParkingRecord.findOneAndDelete({ RecordID: parseInt(req.params.id) });

    // Free the slot if no other active record is using it
    const activeRecord = await ParkingRecord.findOne({ SlotNumber: slotNumber, ExitTime: null });
    if (!activeRecord) {
      await ParkingSlot.findOneAndUpdate({ SlotNumber: slotNumber }, { SlotStatus: 'Available' });
    }

    res.json({ message: 'Parking record deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting record', error: err.message });
  }
});

module.exports = router;
