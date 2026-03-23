const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => {
  const { month, year } = req.query;
  let query = 'SELECT * FROM variable_expenses WHERE user_id = ?';
  const params = [req.user.id];
  if (month && year) {
    query += " AND strftime('%m', date) = ? AND strftime('%Y', date) = ?";
    params.push(String(month).padStart(2, '0'), String(year));
  }
  query += ' ORDER BY date DESC';
  res.json(db.prepare(query).all(...params));
});

router.post('/', (req, res) => {
  const { name, amount, category, date, notes } = req.body;
  const result = db.prepare(
    'INSERT INTO variable_expenses (name, amount, category, date, notes, user_id) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(name, amount, category, date, notes || '', req.user.id);
  res.json({ id: result.lastInsertRowid, name, amount, category, date, notes });
});

router.put('/:id', (req, res) => {
  const { name, amount, category, date, notes } = req.body;
  db.prepare(
    'UPDATE variable_expenses SET name=?, amount=?, category=?, date=?, notes=? WHERE id=? AND user_id=?'
  ).run(name, amount, category, date, notes || '', req.params.id, req.user.id);
  res.json({ success: true });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM variable_expenses WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ success: true });
});

module.exports = router;
