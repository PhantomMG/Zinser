const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => {
  const active = req.query.active !== 'false';
  const rows = db.prepare('SELECT * FROM fixed_expenses WHERE active = ? AND user_id = ? ORDER BY category, name')
    .all(active ? 1 : 0, req.user.id);
  res.json(rows);
});

router.post('/', (req, res) => {
  const { name, amount, category, due_day, notes } = req.body;
  const result = db.prepare(
    'INSERT INTO fixed_expenses (name, amount, category, due_day, notes, user_id) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(name, amount, category, due_day || null, notes || '', req.user.id);
  res.json({ id: result.lastInsertRowid, name, amount, category, due_day, notes });
});

router.put('/:id', (req, res) => {
  const { name, amount, category, due_day, notes, active } = req.body;
  db.prepare(
    'UPDATE fixed_expenses SET name=?, amount=?, category=?, due_day=?, notes=?, active=? WHERE id=? AND user_id=?'
  ).run(name, amount, category, due_day || null, notes || '', active !== false ? 1 : 0, req.params.id, req.user.id);
  res.json({ success: true });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM fixed_expenses WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ success: true });
});

module.exports = router;
