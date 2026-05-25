const mongoose = require('mongoose');
const Counter = require('./Counter');

const userSchema = new mongoose.Schema({
  UserID: { type: Number, unique: true },
  Username: { type: String, required: true, unique: true },
  Password: { type: String, required: true },
  CreatedAt: { type: Date, default: Date.now }
});

userSchema.pre('save', async function () {
  if (this.isNew) {
    this.UserID = await Counter.nextVal('UserID');
  }
});

module.exports = mongoose.model('User', userSchema);
