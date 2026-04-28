const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name    : { type: String, required: true, trim: true, maxlength: 50 },
  email   : { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6, select: false },

  // ── Badge / test tracking ─────────────────────────────
  badge          : { type: String, default: 'Newcomer', enum: ['Newcomer','Bronze','Silver','Gold','Platinum','Legend'] },
  totalTestsTaken: { type: Number, default: 0 },
  testNumber     : { type: Number, default: 0 },   // increments every Sunday test
  skippedThisMonth: { type: Number, default: 0 },  // resets monthly
  lastSkipReset  : { type: Date, default: Date.now },
  badgeDemoted   : { type: Boolean, default: false },
}, { timestamps: true });

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function(c) { return bcrypt.compare(c, this.password); };
userSchema.methods.toJSON = function() { const o = this.toObject(); delete o.password; return o; };

module.exports = mongoose.model('User', userSchema);
