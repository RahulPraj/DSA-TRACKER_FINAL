const express    = require('express');
const Question   = require('../models/Question');
const WeeklyTest = require('../models/WeeklyTest');
const User       = require('../models/User');
const protect    = require('../middleware/auth');

const router = express.Router();
router.use(protect);

/* ─── Helpers ──────────────────────────────────────────── */
function getWeekNumber(d = new Date()) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return {
    week: Math.ceil((((date - yearStart) / 86400000) + 1) / 7),
    year: date.getUTCFullYear(),
  };
}

// Get the most recent past Sunday (or today if Sunday)
function getLastSunday(d = new Date()) {
  const day = d.getDay(); // 0=Sun
  const diff = day === 0 ? 0 : day;
  const sun = new Date(d);
  sun.setDate(d.getDate() - diff);
  sun.setHours(0, 0, 0, 0);
  return sun;
}

// Next Sunday from now
function getNextSunday(d = new Date()) {
  const day = d.getDay();
  const daysUntil = day === 0 ? 7 : 7 - day;
  const sun = new Date(d);
  sun.setDate(d.getDate() + daysUntil);
  sun.setHours(0, 0, 0, 0);
  return sun;
}

function isSunday(d = new Date()) { return d.getDay() === 0; }

function getMotivation(score, total) {
  const pct = total ? score / total : 0;
  if (pct >= 0.8) return { text: 'Excellent 🔥', level: 'excellent' };
  if (pct >= 0.4) return { text: 'Good 👍',       level: 'good' };
  return               { text: 'Keep practicing 💪', level: 'low' };
}

// Badge ladder based on avg score & tests taken
function computeBadge(allTests) {
  if (!allTests.length) return 'Newcomer';
  const avg = allTests.reduce((s, t) => s + t.percentage, 0) / allTests.length;
  const n   = allTests.length;
  if (avg >= 90 && n >= 8)  return 'Legend';
  if (avg >= 80 && n >= 6)  return 'Platinum';
  if (avg >= 70 && n >= 4)  return 'Gold';
  if (avg >= 60 && n >= 3)  return 'Silver';
  if (avg >= 40 && n >= 1)  return 'Bronze';
  return 'Newcomer';
}

// Check & reset monthly skip counter; demote badge if 2+ skips
async function updateSkipTracking(user) {
  const now = new Date();
  const lastReset = new Date(user.lastSkipReset);
  // New calendar month
  if (now.getMonth() !== lastReset.getMonth() || now.getFullYear() !== lastReset.getFullYear()) {
    user.skippedThisMonth = 0;
    user.lastSkipReset    = now;
    user.badgeDemoted     = false;
  }
}

/* ─── GET /api/weekly-test/status ──────────────────────── */
// Returns full state the frontend needs to decide what to show
router.get('/status', async (req, res) => {
  try {
    const now  = new Date();
    const { week, year } = getWeekNumber();
    const sunday = isSunday(now);
    const nextSun = getNextSunday(now);
    const lastSun = getLastSunday(now);

    // Active test for this week?
    let activeTest = await WeeklyTest.findOne({ user: req.user._id, weekNumber: week, year, status: 'active' })
      .populate('questions.question', 'name difficulty platform solution hint codeLink notionLink isFavourite');

    // Auto-expire
    if (activeTest?.expiresAt && now > activeTest.expiresAt) {
      activeTest.status = 'completed';
      activeTest.score  = activeTest.questions.filter(q => q.correct === true).length;
      activeTest.percentage = Math.round((activeTest.score / activeTest.totalQ) * 100);
      await activeTest.save();
      activeTest = null;
    }

    // Completed test this week?
    const completedThisWeek = await WeeklyTest.findOne({ user: req.user._id, weekNumber: week, year, status: 'completed' })
      .populate('questions.question', 'name difficulty platform solution hint codeLink notionLink isFavourite');

    // User stats
    const user = await User.findById(req.user._id);
    const allCompleted = await WeeklyTest.find({ user: req.user._id, status: 'completed' }).sort({ testNumber: 1 }).lean();
    const avgScore = allCompleted.length
      ? Math.round(allCompleted.reduce((s, t) => s + (t.percentage || 0), 0) / allCompleted.length)
      : 0;

    res.json({
      activeTest,
      completedThisWeek,
      isSunday: sunday,
      nextSunday: nextSun,
      lastSunday: lastSun,
      week, year,
      userBadge          : user.badge,
      totalTestsTaken    : user.totalTestsTaken,
      skippedThisMonth   : user.skippedThisMonth,
      badgeDemoted       : user.badgeDemoted,
      avgScore,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ─── POST /api/weekly-test/generate ───────────────────── */
router.post('/generate', async (req, res) => {
  try {
    const now = new Date();
    const { week, year } = getWeekNumber();

    // Only allowed on Sunday
    if (!isSunday(now)) {
      const nextSun = getNextSunday(now);
      return res.status(403).json({
        error: 'Tests are only available on Sunday.',
        nextSunday: nextSun,
      });
    }

    // Already took one this week?
    const existing = await WeeklyTest.findOne({ user: req.user._id, weekNumber: week, year });
    if (existing) {
      return res.status(400).json({ error: 'You already took this week\'s test.' });
    }

    let count = Math.min(5, Math.max(3, Number(req.body.count) || 5));

    // Get solved questions
    const allSolved = await Question.find({ user: req.user._id, status: 'done' }).lean();
    if (allSolved.length < 3) {
      return res.status(400).json({
        error: `You need at least 3 solved questions. You have ${allSolved.length}.`,
      });
    }

    const shuffle = arr => arr.sort(() => Math.random() - 0.5);
    const favs    = shuffle(allSolved.filter(q => q.isFavourite));
    const nonFavs = shuffle(allSolved.filter(q => !q.isFavourite));

    const seen = new Set();
    const selected = [];
    for (const q of [...favs, ...nonFavs]) {
      const id = q._id.toString();
      if (!seen.has(id)) { seen.add(id); selected.push(q); }
      if (selected.length >= count) break;
    }

    // Increment user test number
    const user = await User.findById(req.user._id);
    await updateSkipTracking(user);
    user.testNumber      = (user.testNumber || 0) + 1;
    user.totalTestsTaken = (user.totalTestsTaken || 0) + 1;
    await user.save();

    const test = await WeeklyTest.create({
      user        : req.user._id,
      testNumber  : user.testNumber,
      weekNumber  : week,
      year,
      totalQ      : selected.length,
      scheduledFor: getLastSunday(now),
      startedAt   : now,
      expiresAt   : new Date(now.getTime() + 24 * 60 * 60 * 1000),
      questions   : selected.map(q => ({
        question  : q._id,
        name      : q.name,
        difficulty: q.difficulty,
        platform  : q.platform,
        codeLink  : q.codeLink || '',
        answered  : false,
        correct   : null,
        timeTaken : 0,
      })),
    });

    const populated = await WeeklyTest.findById(test._id)
      .populate('questions.question', 'name difficulty platform solution hint codeLink notionLink isFavourite');

    res.status(201).json({ test: populated });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ─── PATCH /api/weekly-test/:id/answer ────────────────── */
router.patch('/:id/answer', async (req, res) => {
  try {
    const { questionIndex, correct, timeTaken } = req.body;
    const test = await WeeklyTest.findOne({ _id: req.params.id, user: req.user._id });
    if (!test)                    return res.status(404).json({ error: 'Test not found.' });
    if (test.status==='completed') return res.status(400).json({ error: 'Test already completed.' });

    const qEntry = test.questions[questionIndex];
    if (!qEntry) return res.status(400).json({ error: 'Invalid question index.' });

    qEntry.answered  = true;
    qEntry.correct   = correct;
    qEntry.timeTaken = timeTaken || 0;
    test.score       = test.questions.filter(q => q.correct === true).length;

    const allAnswered = test.questions.every(q => q.answered);
    if (allAnswered) {
      await finaliseTest(test, req.user._id);
    } else {
      test.markModified('questions');
      await test.save();
    }

    if (qEntry.question) {
      await Question.findByIdAndUpdate(qEntry.question, {
        $push: { testHistory: { date: new Date(), correct, timeTaken: timeTaken || 0 } },
        $set : { lastTestedAt: new Date() },
      });
    }

    const motivation = allAnswered ? getMotivation(test.score, test.totalQ) : null;
    res.json({ test, motivation });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ─── PATCH /api/weekly-test/:id/complete ──────────────── */
router.patch('/:id/complete', async (req, res) => {
  try {
    const { totalTime } = req.body;
    const test = await WeeklyTest.findOne({ _id: req.params.id, user: req.user._id });
    if (!test) return res.status(404).json({ error: 'Test not found.' });
    test.totalTime = totalTime || 0;
    await finaliseTest(test, req.user._id);
    res.json({ test, motivation: getMotivation(test.score, test.totalQ) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Shared finalise logic
async function finaliseTest(test, userId) {
  test.status      = 'completed';
  test.completedAt = new Date();
  test.score       = test.questions.filter(q => q.correct === true).length;
  test.percentage  = Math.round((test.score / test.totalQ) * 100);
  test.motivation  = getMotivation(test.score, test.totalQ).text;
  test.markModified('questions');
  await test.save();

  // Recalculate badge
  const user     = await User.findById(userId);
  const allTests = await WeeklyTest.find({ user: userId, status: 'completed' }).lean();
  await updateSkipTracking(user);

  // Check monthly skips (Sundays passed this month)
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const sundaysThisMonth = getSundaysInMonth(now.getFullYear(), now.getMonth());
  const testsTakenThisMonth = allTests.filter(t =>
    t.completedAt && new Date(t.completedAt) >= startOfMonth
  ).length;
  const skips = Math.max(0, sundaysThisMonth.length - testsTakenThisMonth);
  user.skippedThisMonth = skips;

  const newBadge = computeBadge(allTests);

  // If skipped >= 2 this month, demote one level
  if (skips >= 2 && !user.badgeDemoted) {
    const LADDER = ['Newcomer','Bronze','Silver','Gold','Platinum','Legend'];
    const idx = LADDER.indexOf(newBadge);
    user.badge       = LADDER[Math.max(0, idx - 1)];
    user.badgeDemoted = true;
  } else {
    user.badge = newBadge;
  }

  test.badge = user.badge;
  await test.save();
  await user.save();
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

/* ─── GET /api/weekly-test/history ─────────────────────── */
router.get('/history', async (req, res) => {
  try {
    const tests = await WeeklyTest.find({ user: req.user._id, status: 'completed' })
      .sort({ testNumber: 1 }).lean();
    res.json({ tests });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

/* ─── GET /api/weekly-test/:id ─────────────────────────── */
router.get('/:id', async (req, res) => {
  try {
    const test = await WeeklyTest.findOne({ _id: req.params.id, user: req.user._id })
      .populate('questions.question', 'name difficulty platform solution hint codeLink notionLink isFavourite');
    if (!test) return res.status(404).json({ error: 'Test not found.' });
    res.json({ test });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
