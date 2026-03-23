const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/:year/:month', (req, res) => {
  const { year, month } = req.params;
  const monthPad = String(month).padStart(2, '0');
  const userId = req.user.id;

  const salary = db.prepare('SELECT * FROM salary WHERE year = ? AND month = ? AND user_id = ?').get(year, month, userId);
  const fixedExpenses = db.prepare('SELECT * FROM fixed_expenses WHERE active = 1 AND user_id = ?').all(userId);
  const variableExpenses = db.prepare(
    "SELECT * FROM variable_expenses WHERE strftime('%Y', date) = ? AND strftime('%m', date) = ? AND user_id = ?"
  ).all(year, monthPad, userId);

  const totalFixed = fixedExpenses.reduce((s, e) => s + e.amount, 0);
  const totalVariable = variableExpenses.reduce((s, e) => s + e.amount, 0);
  const totalSpent = totalFixed + totalVariable;

  const byCategory = {};
  [...fixedExpenses.map(e => ({ ...e, type: 'fixed' })),
   ...variableExpenses.map(e => ({ ...e, type: 'variable' }))].forEach(e => {
    if (!byCategory[e.category]) byCategory[e.category] = 0;
    byCategory[e.category] += e.amount;
  });

  res.json({
    salary: salary?.amount || 0,
    totalFixed,
    totalVariable,
    totalSpent,
    remaining: (salary?.amount || 0) - totalSpent,
    byCategory,
    fixedExpenses,
    variableExpenses
  });
});

module.exports = router;
