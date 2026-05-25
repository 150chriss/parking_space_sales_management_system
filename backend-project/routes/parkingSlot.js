const express = require('express');
const router = express.Router();
const ParkingSlot = require('../models/ParkingSlot');
const ParkingRecord = require('../models/ParkingRecord');

// GET all parking slots (with auto-repair for stuck Occupied slots)
router.get('/', async (req, res) => {
  try {
    // Auto-repair: find slots that are Occupied but have no active (no ExitTime) record
    const occupiedSlots = await ParkingSlot.find({ SlotStatus: 'Occupied' });
    for (const slot of occupiedSlots) {
      const activeRecord = await ParkingRecord.findOne({
        SlotNumber: slot.SlotNumber,
        ExitTime: null
      });
      if (!activeRecord) {
        // No active record using this slot — free it
        await ParkingSlot.findOneAndUpdate(
          { SlotNumber: slot.SlotNumber },
          { SlotStatus: 'Available' }
        );
      }
    }

    const slots = await ParkingSlot.find().sort({ SlotNumber: 1 });
    res.json(slots);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching slots', error: err.message });
  }
});

// GET available slots only
router.get('/available', async (req, res) => {
  try {
    const slots = await ParkingSlot.find({ SlotStatus: 'Available' }).sort({ SlotNumber: 1 });
    res.json(slots);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching available slots', error: err.message });
  }
});

// GET single slot by SlotNumber
router.get('/:slotNumber', async (req, res) => {
  try {
    const slot = await ParkingSlot.findOne({ SlotNumber: req.params.slotNumber });
    if (!slot) return res.status(404).json({ message: 'Slot not found.' });
    res.json(slot);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching slot', error: err.message });
  }
});

// POST - Add a new parking slot
router.post('/', async (req, res) => {
  const { slotNumber, slotStatus } = req.body;
  if (!slotNumber) {
    return res.status(400).json({ message: 'Slot number is required.' });
  }
  try {
    const existing = await ParkingSlot.findOne({ SlotNumber: slotNumber });
    if (existing) {
      return res.status(409).json({ message: 'Parking slot already exists.' });
    }
    await ParkingSlot.create({
      SlotNumber: slotNumber,
      SlotStatus: slotStatus || 'Available'
    });
    res.status(201).json({ message: 'Parking slot added successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Error adding slot', error: err.message });
  }
});

// PUT - Update slot status
router.put('/:slotNumber', async (req, res) => {
  const { slotStatus } = req.body;
  try {
    const slot = await ParkingSlot.findOneAndUpdate(
      { SlotNumber: req.params.slotNumber },
      { SlotStatus: slotStatus },
      { new: true }
    );
    if (!slot) return res.status(404).json({ message: 'Slot not found.' });
    res.json({ message: 'Slot updated successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Error updating slot', error: err.message });
  }
});

// DELETE - Remove slot
router.delete('/:slotNumber', async (req, res) => {
  try {
    const slot = await ParkingSlot.findOneAndDelete({ SlotNumber: req.params.slotNumber });
    if (!slot) return res.status(404).json({ message: 'Slot not found.' });
    res.json({ message: 'Slot deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting slot', error: err.message });
  }
});

module.exports = router;
