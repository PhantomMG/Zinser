const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/users', (req, res) => {
  const users = db.prepare('SELECT id, username, is_admin, created_at FROM users').all();
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const monthPad = String(month).padStart(2, '0');

  const enriched = users.map(user => {
    const salary = db.prepare('SELECT amount FROM salary WHERE user_id = ? AND year = ? AND month = ?')
      .get(user.id, year, month);
    const totalFixed = db.prepare('SELECT COALESCE(SUM(amount),0) as total FROM fixed_expenses WHERE user_id = ? AND active = 1')
      .get(user.id).total;
    const totalVariable = db.prepare(
      "SELECT COALESCE(SUM(amount),0) as total FROM variable_expenses WHERE user_id = ? AND strftime('%Y', date) = ? AND strftime('%m', date) = ?"
    ).get(user.id, String(year), monthPad).total;
    const shoppingCount = db.prepare('SELECT COUNT(*) as count FROM shopping_items WHERE user_id = ? AND in_list = 1')
      .get(user.id).count;

    return {
      ...user,
      currentMonth: {
        salary: salary?.amount || 0,
        totalFixed,
        totalVariable,
        totalSpent: totalFixed + totalVariable,
        remaining: (salary?.amount || 0) - totalFixed - totalVariable,
        shoppingItems: shoppingCount
      }
    };
  });

  res.json(enriched);
});

router.delete('/users/:id', (req, res) => {
  const userId = req.params.id;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.is_admin) return res.status(400).json({ error: 'Cannot delete admin user' });

  const tables = ['salary', 'fixed_expenses', 'variable_expenses', 'shopping_items', 'price_history', 'chat_messages'];
  for (const table of tables) {
    db.prepare(`DELETE FROM ${table} WHERE user_id = ?`).run(userId);
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(userId);
  res.json({ success: true });
});

module.exports = router;
