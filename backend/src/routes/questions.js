const express  = require('express');
const multer   = require('multer');
const XLSX     = require('xlsx');
const { body, validationResult } = require('express-validator');
const Question = require('../models/Question');
const protect  = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// ── Multer — memory storage, 5 MB per file ──────────────────
const upload = multer({
  storage: multer.memoryStorage(),
  limits : { fileSize: 5 * 1024 * 1024 },
}).fields([
  { name: 'solutionFile', maxCount: 1 },
  { name: 'hintFile',     maxCount: 1 },
]);

const parseForm = (req, res, next) => upload(req, res, err => {
  if (err) return res.status(400).json({ error: err.message });
  next();
});

const toAttachment = f => ({
  name   : f.originalname,
  type   : f.mimetype,
  size   : f.size,
  data   : `data:${f.mimetype};base64,${f.buffer.toString('base64')}`,
  isImage: f.mimetype.startsWith('image/'),
});

// ── GET /api/questions ─────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const {
      page = 1, limit = 200,
      difficulty, status, platform, search, favourite,
      sortBy = 'createdAt', order = 'desc',
    } = req.query;

    const filter = { user: req.user._id };
    if (difficulty && difficulty !== 'all') filter.difficulty   = difficulty;
    if (status     && status     !== 'all') filter.status       = status;
    if (platform   && platform   !== 'all') filter.platform     = platform;
    if (favourite  === 'true')              filter.isFavourite  = true;
    if (search) filter.name = { $regex: search, $options: 'i' };

    const skip = (Number(page) - 1) * Number(limit);
    const sort = { [sortBy]: order === 'asc' ? 1 : -1 };

    const [questions, total] = await Promise.all([
      Question.find(filter).sort(sort).skip(skip).limit(Number(limit)).lean(),
      Question.countDocuments(filter),
    ]);
    res.json({ questions, pagination: { total, page: Number(page), pages: Math.ceil(total / Number(limit)) } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── GET /api/questions/export/excel ───────────────────────
router.get('/export/excel', async (req, res) => {
  try {
    const questions = await Question.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    const data = questions.map((q, i) => ({
      '#'            : i + 1,
      'Date'         : q.date,
      'Question'     : q.name,
      'Difficulty'   : q.difficulty,
      'Status'       : q.status,
      'Platform'     : q.platform,
      'Favourite'    : q.isFavourite ? 'Yes' : 'No',
      'Code Link'    : q.codeLink    || '',
      'Notion Link'  : q.notionLink  || '',
      'Solution'     : q.solution    || '',
      'Hint'         : q.hint        || '',
      'Revision Count': q.revisionCount || 0,
      'Last Revised' : q.lastRevisedAt ? new Date(q.lastRevisedAt).toLocaleDateString() : '',
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    ws['!cols'] = [
      {wch:4},{wch:12},{wch:40},{wch:10},{wch:10},{wch:14},{wch:10},
      {wch:36},{wch:36},{wch:60},{wch:40},{wch:8},{wch:14},
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Questions');

    const sumRows = [
      ['DSA Tracker Export',''],
      ['Generated', new Date().toLocaleString()],['',''],
      ['Total',         questions.length],
      ['Solved',        questions.filter(q=>q.status==='done').length],
      ['Favourites',    questions.filter(q=>q.isFavourite).length],['',''],
      ['Easy solved',   questions.filter(q=>q.difficulty==='easy'  &&q.status==='done').length],
      ['Medium solved', questions.filter(q=>q.difficulty==='medium'&&q.status==='done').length],
      ['Hard solved',   questions.filter(q=>q.difficulty==='hard'  &&q.status==='done').length],
    ];
    const ws2 = XLSX.utils.aoa_to_sheet(sumRows);
    ws2['!cols'] = [{wch:20},{wch:20}];
    XLSX.utils.book_append_sheet(wb, ws2, 'Summary');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition',`attachment; filename=DSA_${new Date().toISOString().slice(0,10)}.xlsx`);
    res.send(buffer);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── POST /api/questions — multipart/form-data ──────────────
router.post('/', parseForm, async (req, res) => {
  if (!req.body.name?.trim()) return res.status(400).json({ error: 'Question name is required' });
  try {
    const payload = {
      user      : req.user._id,
      name      : req.body.name,
      date      : req.body.date      || new Date().toISOString().slice(0,10),
      difficulty: req.body.difficulty|| 'easy',
      status    : req.body.status    || 'pending',
      platform  : req.body.platform  || 'LeetCode',
      codeLink  : req.body.codeLink  || '',
      notionLink: req.body.notionLink|| '',
      solution  : req.body.solution  || '',
      hint      : req.body.hint      || '',
      isFavourite   : req.body.isFavourite === 'true',
      revisionNotes : req.body.revisionNotes || '',
    };
    if (req.files?.solutionFile?.[0]) payload.solutionFile = toAttachment(req.files.solutionFile[0]);
    if (req.files?.hintFile?.[0])     payload.hintFile     = toAttachment(req.files.hintFile[0]);
    const question = await Question.create(payload);
    res.status(201).json({ question });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── GET /api/questions/:id ────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const q = await Question.findOne({ _id: req.params.id, user: req.user._id });
    if (!q) return res.status(404).json({ error: 'Not found.' });
    res.json({ question: q });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── PATCH /api/questions/:id — multipart/form-data ────────
router.patch('/:id', parseForm, async (req, res) => {
  try {
    const q = await Question.findOne({ _id: req.params.id, user: req.user._id });
    if (!q) return res.status(404).json({ error: 'Not found.' });

    const fields = ['name','date','difficulty','status','platform','codeLink','notionLink','solution','hint','revisionNotes'];
    fields.forEach(k => { if (req.body[k] !== undefined) q[k] = req.body[k]; });

    if (req.body.isFavourite !== undefined) q.isFavourite = req.body.isFavourite === 'true';

    if (req.files?.solutionFile?.[0]) q.solutionFile = toAttachment(req.files.solutionFile[0]);
    else if (req.body.removeSolutionFile === 'true') q.solutionFile = null;

    if (req.files?.hintFile?.[0]) q.hintFile = toAttachment(req.files.hintFile[0]);
    else if (req.body.removeHintFile === 'true') q.hintFile = null;

    await q.save();
    res.json({ question: q });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── PATCH /api/questions/:id/toggle-status ────────────────
router.patch('/:id/toggle-status', async (req, res) => {
  try {
    const q = await Question.findOne({ _id: req.params.id, user: req.user._id });
    if (!q) return res.status(404).json({ error: 'Not found.' });
    q.status = q.status === 'done' ? 'pending' : 'done';
    await q.save();
    res.json({ question: q });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── PATCH /api/questions/:id/toggle-favourite ─────────────
router.patch('/:id/toggle-favourite', async (req, res) => {
  try {
    const q = await Question.findOne({ _id: req.params.id, user: req.user._id });
    if (!q) return res.status(404).json({ error: 'Not found.' });
    q.isFavourite = !q.isFavourite;
    await q.save();
    res.json({ question: q });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── PATCH /api/questions/:id/mark-revised ─────────────────
router.patch('/:id/mark-revised', async (req, res) => {
  try {
    const q = await Question.findOne({ _id: req.params.id, user: req.user._id });
    if (!q) return res.status(404).json({ error: 'Not found.' });
    q.lastRevisedAt = new Date();
    q.revisionCount = (q.revisionCount || 0) + 1;
    if (req.body.notes) q.revisionNotes = req.body.notes;
    await q.save();
    res.json({ question: q });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── DELETE /api/questions/:id ─────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const q = await Question.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!q) return res.status(404).json({ error: 'Not found.' });
    res.json({ message: 'Deleted.' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
