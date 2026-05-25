/**
 * SmartPark — MongoDB Seed Script
 * Run: npm run init-db
 * Creates indexes and optionally seeds sample data.
 */
const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Car = require('./models/Car');
const ParkingSlot = require('./models/ParkingSlot');
const ParkingRecord = require('./models/ParkingRecord');
const Payment = require('./models/Payment');

async function init() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/PSSMS');
    console.log('Connected to MongoDB: PSSMS');

    // Ensure indexes
    await User.createIndexes();
    await Car.createIndexes();
    await ParkingSlot.createIndexes();
    await ParkingRecord.createIndexes();
    await Payment.createIndexes();
    console.log('Indexes created.');

    // Check if already seeded
    const slotCount = await ParkingSlot.countDocuments();
    if (slotCount > 0) {
      console.log('Database already has data. Skipping seed.');
      process.exit(0);
    }

    // Seed sample parking slots A1–A5, B1–B5
    const slots = [];
    for (const row of ['A', 'B']) {
      for (let i = 1; i <= 5; i++) {
        slots.push({ SlotNumber: `${row}${i}`, SlotStatus: 'Available' });
      }
    }
    await ParkingSlot.insertMany(slots);
    console.log(`Seeded ${slots.length} parking slots.`);

    console.log('Database initialized successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Initialization failed:', err.message);
    process.exit(1);
  }
}

init();
