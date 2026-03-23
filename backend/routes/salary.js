const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM salary WHERE user_id = ? ORDER BY year DESC, month DESC').all(req.user.id);
  res.json(rows);
});

router.get('/:year/:month', (req, res) => {
  const row = db.prepare('SELECT * FROM salary WHERE year = ? AND month = ? AND user_id = ?')
    .get(req.params.year, req.params.month, req.user.id);
  res.json(row || null);
});

router.post('/', (req, res) => {
  const { amount, month, year, notes } = req.body;
  try {
    const existing = db.prepare('SELECT id FROM salary WHERE user_id = ? AND month = ? AND year = ?')
      .get(req.user.id, month, year);
    if (existing) {
      db.prepare('UPDATE salary SET amount = ?, notes = ? WHERE id = ?')
        .run(amount, notes || '', existing.id);
      res.json({ id: existing.id, amount, month, year, notes });
    } else {
      const result = db.prepare(
        'INSERT INTO salary (amount, month, year, notes, user_id) VALUES (?, ?, ?, ?, ?)'
      ).run(amount, month, year, notes || '', req.user.id);
      res.json({ id: result.lastInsertRowid, amount, month, year, notes });
    }
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.put('/:id', (req, res) => {
  const { amount, notes } = req.body;
  db.prepare('UPDATE salary SET amount = ?, notes = ? WHERE id = ? AND user_id = ?')
    .run(amount, notes || '', req.params.id, req.user.id);
  res.json({ success: true });
});

module.exports = router;
