const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/list', (req, res) => {
  const rows = db.prepare('SELECT * FROM shopping_items WHERE in_list = 1 AND user_id = ? ORDER BY checked, category, name').all(req.user.id);
  res.json(rows);
});

router.post('/list', (req, res) => {
  const { name, quantity, unit, estimated_price, category } = req.body;
  const result = db.prepare(
    'INSERT INTO shopping_items (name, quantity, unit, estimated_price, category, in_list, user_id) VALUES (?, ?, ?, ?, ?, 1, ?)'
  ).run(name, quantity || 1, unit || 'ud', estimated_price || null, category, req.user.id);
  res.json({ id: result.lastInsertRowid });
});

router.put('/list/:id', (req, res) => {
  const { name, quantity, unit, estimated_price, actual_price, category, store, checked } = req.body;

  const prev = db.prepare('SELECT checked FROM shopping_items WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!prev) return res.status(404).json({ error: 'Item not found' });

  db.prepare(
    'UPDATE shopping_items SET name=?, quantity=?, unit=?, estimated_price=?, actual_price=?, category=?, store=?, checked=? WHERE id=? AND user_id=?'
  ).run(name, quantity, unit, estimated_price, actual_price, category, store || null, checked ? 1 : 0, req.params.id, req.user.id);

  const price = actual_price || estimated_price;

  if (actual_price) {
    db.prepare(
      'INSERT INTO price_history (item_name, price, store, date, user_id) VALUES (?, ?, ?, date("now"), ?)'
    ).run(name, actual_price, store || null, req.user.id);
  }

  if (checked && !prev?.checked && price) {
    const total = parseFloat(price) * parseFloat(quantity || 1);
    const today = new Date().toISOString().split('T')[0];
    db.prepare(
      'INSERT INTO variable_expenses (name, amount, category, date, notes, user_id) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(name, total, 'Shopping', today, store ? `${store} · from shopping list` : 'From shopping list', req.user.id);
  }

  res.json({ success: true });
});

router.delete('/list/:id', (req, res) => {
  db.prepare('DELETE FROM shopping_items WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ success: true });
});

router.post('/list/clear-checked', (req, res) => {
  db.prepare('DELETE FROM shopping_items WHERE in_list = 1 AND checked = 1 AND user_id = ?').run(req.user.id);
  res.json({ success: true });
});

router.get('/prices', (req, res) => {
  const { item } = req.query;
  let query = 'SELECT * FROM price_history WHERE user_id = ?';
  const params = [req.user.id];
  if (item) {
    query += ' AND LOWER(item_name) LIKE ?';
    params.push(`%${item.toLowerCase()}%`);
  }
  query += ' ORDER BY date DESC LIMIT 100';
  res.json(db.prepare(query).all(...params));
});

router.post('/prices', (req, res) => {
  const { item_name, price, store, date, notes } = req.body;
  const result = db.prepare(
    'INSERT INTO price_history (item_name, price, store, date, notes, user_id) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(item_name, price, store || null, date || new Date().toISOString().split('T')[0], notes || '', req.user.id);
  res.json({ id: result.lastInsertRowid });
});

router.get('/prices/suggest/:name', (req, res) => {
  const name = req.params.name.toLowerCase();
  const rows = db.prepare(
    `SELECT item_name, AVG(price) as avg_price, MIN(price) as min_price, MAX(price) as max_price,
     COUNT(*) as times_bought, store, MAX(date) as last_seen
     FROM price_history WHERE LOWER(item_name) LIKE ? AND user_id = ?
     GROUP BY item_name, store ORDER BY last_seen DESC LIMIT 10`
  ).all(`%${name}%`, req.user.id);
  res.json(rows);
});

module.exports = router;
