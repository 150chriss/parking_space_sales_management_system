const mongoose = require('mongoose');
const Counter = require('./Counter');

const paymentSchema = new mongoose.Schema({
  PaymentID: { type: Number, unique: true },
  AmountPaid: { type: Number, required: true },
  PaymentDate: { type: Date, default: Date.now },
  RecordID: { type: Number, required: true }
});

paymentSchema.pre('save', async function () {
  if (this.isNew) {
    this.PaymentID = await Counter.nextVal('PaymentID');
  }
});

module.exports = mongoose.model('Payment', paymentSchema);
