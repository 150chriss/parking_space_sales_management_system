const express = require('express');
const router = express.Router();
const Car = require('../models/Car');

// GET all cars
router.get('/', async (req, res) => {
  try {
    const cars = await Car.find();
    res.json(cars);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching cars', error: err.message });
  }
});

// GET single car by plate number
router.get('/:plateNumber', async (req, res) => {
  try {
    const car = await Car.findOne({ PlateNumber: req.params.plateNumber });
    if (!car) return res.status(404).json({ message: 'Car not found.' });
    res.json(car);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching car', error: err.message });
  }
});

// POST - Add a new car
router.post('/', async (req, res) => {
  const { plateNumber, driverName, phoneNumber } = req.body;
  if (!plateNumber || !driverName || !phoneNumber) {
    return res.status(400).json({ message: 'All fields are required.' });
  }

  try {
    // Check for duplicate plate number
    const existingCar = await Car.findOne({ PlateNumber: plateNumber });
    if (existingCar) {
      return res.status(409).json({ message: 'Car with this plate number already exists.' });
    }

    await Car.create({ PlateNumber: plateNumber, DriverName: driverName, PhoneNumber: phoneNumber });
    res.status(201).json({ message: 'Car added successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Error adding car', error: err.message });
  }
});

// PUT - Update car
router.put('/:plateNumber', async (req, res) => {
  const { driverName, phoneNumber } = req.body;
  try {
    const car = await Car.findOneAndUpdate(
      { PlateNumber: req.params.plateNumber },
      { DriverName: driverName, PhoneNumber: phoneNumber },
      { new: true }
    );
    if (!car) return res.status(404).json({ message: 'Car not found.' });
    res.json({ message: 'Car updated successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Error updating car', error: err.message });
  }
});

// DELETE - Remove car
router.delete('/:plateNumber', async (req, res) => {
  try {
    const car = await Car.findOneAndDelete({ PlateNumber: req.params.plateNumber });
    if (!car) return res.status(404).json({ message: 'Car not found.' });
    res.json({ message: 'Car deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting car', error: err.message });
  }
});

module.exports = router;
