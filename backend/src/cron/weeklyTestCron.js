const cron       = require('node-cron');
const WeeklyTest = require('../models/WeeklyTest');
const User       = require('../models/User');

function getWeekNumber(d = new Date()) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return {
    week: Math.ceil((((date - yearStart) / 86400000) + 1) / 7),
    year: date.getUTCFullYear(),
  };
}

function getSundaysInMonth(year, month) {
  const sundays = [];
  const d = new Date(year, month, 1);
  while (d.getMonth() === month) {
    if (d.getDay() === 0) sundays.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return sundays;
}

function computeBadge(allTests) {
  if (!allTests.length) return 'Newcomer';
  const avg = allTests.reduce((s, t) => s + (t.percentage || 0), 0) / allTests.length;
  const n   = allTests.length;
  if (avg >= 90 && n >= 8) return 'Legend';
  if (avg >= 80 && n >= 6) return 'Platinum';
  if (avg >= 70 && n >= 4) return 'Gold';
  if (avg >= 60 && n >= 3) return 'Silver';
  if (avg >= 40 && n >= 1) return 'Bronze';
  return 'Newcomer';
}

// Every Monday at 00:01 — expire any active tests from last week & check skip penalty
cron.schedule('1 0 * * 1', async () => {
  console.log('⏳ Monday cron: expiring old tests & checking skip penalties...');
  try {
    const now = new Date();
    const { week, year } = getWeekNumber(now);

    // Expire any tests that are still active but from previous weeks
    const expiredTests = await WeeklyTest.find({
      status: 'active',
      $or: [{ weekNumber: { $lt: week } }, { year: { $lt: year } }],
    });

    for (const test of expiredTests) {
      test.status     = 'completed';
      test.score      = test.questions.filter(q => q.correct === true).length;
      test.percentage = Math.round((test.score / (test.totalQ || 1)) * 100);
      test.completedAt = new Date();
      test.motivation = 'Test auto-expired';
      await test.save();
      console.log(`  ⏰ Auto-expired test for user ${test.user}`);
    }

    // For every user: check if they skipped last Sunday (no test taken for prev week)
    const prevWeek = week - 1;
    const prevYear = prevWeek < 1 ? year - 1 : year;
    const actualPrevWeek = prevWeek < 1 ? 52 : prevWeek;

    const allUsers = await User.find({});
    for (const user of allUsers) {
      const hadTest = await WeeklyTest.findOne({
        user: user._id,
        weekNumber: actualPrevWeek,
        year: prevYear,
        status: 'completed',
      });

      if (!hadTest) {
        // They skipped last Sunday
        const nowDate = new Date();
        const lastReset = new Date(user.lastSkipReset);
        // Reset monthly counter if new month
        if (nowDate.getMonth() !== lastReset.getMonth() || nowDate.getFullYear() !== lastReset.getFullYear()) {
          user.skippedThisMonth = 0;
          user.lastSkipReset    = nowDate;
          user.badgeDemoted     = false;
        }

        user.skippedThisMonth = (user.skippedThisMonth || 0) + 1;

        // Demote badge if 2+ skips this month and not already demoted
        if (user.skippedThisMonth >= 2 && !user.badgeDemoted) {
          const LADDER = ['Newcomer','Bronze','Silver','Gold','Platinum','Legend'];
          const allTests = await WeeklyTest.find({ user: user._id, status: 'completed' }).lean();
          const currentBadge = computeBadge(allTests);
          const idx = LADDER.indexOf(currentBadge);
          user.badge        = LADDER[Math.max(0, idx - 1)];
          user.badgeDemoted = true;
          console.log(`  📉 Badge demoted for user ${user._id}: ${currentBadge} → ${user.badge}`);
        }
        await user.save();
      }
    }

    console.log('✅ Monday cron complete');
  } catch (err) {
    console.error('❌ Cron error:', err.message);
  }
});

// Every 1st of month at 00:05 — reset monthly skip counters
cron.schedule('5 0 1 * *', async () => {
  console.log('⏳ Monthly cron: resetting skip counters...');
  try {
    await User.updateMany({}, {
      $set: { skippedThisMonth: 0, lastSkipReset: new Date(), badgeDemoted: false },
    });
    console.log('✅ Monthly skip counters reset');
  } catch (err) {
    console.error('❌ Monthly cron error:', err.message);
  }
});

console.log('✅ Cron jobs scheduled');
