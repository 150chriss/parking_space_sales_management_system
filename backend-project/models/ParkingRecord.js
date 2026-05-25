const mongoose = require('mongoose');
const Counter = require('./Counter');

const parkingRecordSchema = new mongoose.Schema({
  RecordID: { type: Number, unique: true },
  EntryTime: { type: Date, required: true },
  ExitTime: { type: Date, default: null },
  Duration: { type: Number, default: null },
  PlateNumber: { type: String, required: true },
  SlotNumber: { type: String, required: true }
});

parkingRecordSchema.pre('save', async function () {
  if (this.isNew) {
    this.RecordID = await Counter.nextVal('RecordID');
  }
});

module.exports = mongoose.model('ParkingRecord', parkingRecordSchema);
