const express   = require('express');
const mongoose  = require('mongoose');
const cors      = require('cors');
const helmet    = require('helmet');
const morgan    = require('morgan');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const authRoutes       = require('./routes/auth');
const questionRoutes   = require('./routes/questions');
const weeklyTestRoutes = require('./routes/weeklyTest');
const statsRoutes      = require('./routes/stats');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ──────────────────────────────────────────────
app.use(helmet());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(cors({
  origin     : [process.env.CLIENT_URL || 'http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/api/', rateLimit({ windowMs: 15 * 60 * 1000, max: 500 }));

// ── MongoDB Atlas ───────────────────────────────────────────
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log('✅  MongoDB Atlas connected — dsatracker'))
  .catch(err => { console.error('❌  MongoDB error:', err.message); process.exit(1); });

mongoose.connection.on('disconnected', () => console.warn('⚠️   MongoDB disconnected'));
mongoose.connection.on('reconnected',  () => console.log('✅  MongoDB reconnected'));

// ── Routes ──────────────────────────────────────────────────
app.use('/api/auth',        authRoutes);
app.use('/api/questions',   questionRoutes);
app.use('/api/weekly-test', weeklyTestRoutes);
app.use('/api/stats',       statsRoutes);

app.get('/api/health', (_, res) =>
  res.json({ status: 'ok', db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' })
);

// ── Error handlers ──────────────────────────────────────────
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

require('./cron/weeklyTestCron');

app.listen(PORT, () =>
  console.log(`🚀  Server → http://localhost:${PORT}  [${process.env.NODE_ENV}]`)
);
