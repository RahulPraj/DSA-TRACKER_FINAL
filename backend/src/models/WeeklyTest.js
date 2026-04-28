const mongoose = require('mongoose');

const weeklyTestSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  testNumber : { type: Number, default: 1 },   // Test 1, Test 2, ... globally per user
  questions  : [{
    question  : { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
    name      : String,
    difficulty: String,
    platform  : String,
    codeLink  : String,
    answered  : { type: Boolean, default: false },
    correct   : { type: Boolean, default: null  },
    timeTaken : { type: Number,  default: 0 },
  }],
  status      : { type: String, enum: ['active','completed'], default: 'active' },
  score       : { type: Number, default: 0 },
  totalQ      : { type: Number, default: 0 },
  totalTime   : { type: Number, default: 0 },
  percentage  : { type: Number, default: 0 },
  badge       : { type: String, default: '' },       // badge at time of test
  motivation  : { type: String, default: '' },
  scheduledFor: { type: Date   },                    // the Sunday this test belongs to
  startedAt   : { type: Date, default: Date.now },
  completedAt : { type: Date, default: null },
  weekNumber  : { type: Number },
  year        : { type: Number },
  expiresAt   : { type: Date, default: null },
}, { timestamps: true });

weeklyTestSchema.index({ user: 1, weekNumber: 1, year: 1 });
weeklyTestSchema.index({ user: 1, testNumber: 1 });

module.exports = mongoose.model('WeeklyTest', weeklyTestSchema);
