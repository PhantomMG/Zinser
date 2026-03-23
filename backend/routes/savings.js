const express = require('express');
const router = express.Router();
const db = require('../db');

const PROFILES = {
  hormiga:    { label: 'Hormiga',    defaultPct: 30, desc: 'Maximum savings. Every cent counts.' },
  viajero:    { label: 'Viajero',    defaultPct: 20, desc: 'Save for a goal. Stay focused.' },
  equilibrio: { label: 'Equilibrio', defaultPct: 15, desc: 'Balanced life. Gentle nudges.' },
  yolo:       { label: 'YOLO',       defaultPct: 5,  desc: 'Enjoy life. Just stay informed.' },
};

// GET current month goal & profile
router.get('/current', (req, res) => {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const goal = db.prepare('SELECT * FROM savings_goals WHERE user_id = ? AND month = ? AND year = ?')
    .get(req.user.id, month, year);
  res.json({ goal: goal || null, profiles: PROFILES });
});

// GET goal for specific month
router.get('/:year/:month', (req, res) => {
  const goal = db.prepare('SELECT * FROM savings_goals WHERE user_id = ? AND month = ? AND year = ?')
    .get(req.user.id, req.params.month, req.params.year);
  res.json(goal || null);
});

// PUT set/update goal & profile
router.put('/:year/:month', (req, res) => {
  const { target_amount, profile } = req.body;
  const { year, month } = req.params;
  const validProfile = PROFILES[profile] ? profile : 'equilibrio';

  const existing = db.prepare('SELECT id FROM savings_goals WHERE user_id = ? AND month = ? AND year = ?')
    .get(req.user.id, month, year);

  if (existing) {
    db.prepare('UPDATE savings_goals SET target_amount = ?, profile = ? WHERE id = ?')
      .run(target_amount, validProfile, existing.id);
  } else {
    db.prepare('INSERT INTO savings_goals (user_id, month, year, target_amount, profile) VALUES (?, ?, ?, ?, ?)')
      .run(req.user.id, month, year, target_amount, validProfile);
  }
  res.json({ success: true });
});

// GET savings history (last 12 months)
router.get('/history', (req, res) => {
  const userId = req.user.id;
  const now = new Date();
  const months = [];

  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const month = d.getMonth() + 1;
    const year = d.getFullYear();
    const monthPad = String(month).padStart(2, '0');

    const salary = db.prepare('SELECT amount FROM salary WHERE user_id = ? AND month = ? AND year = ?')
      .get(userId, month, year);
    const totalFixed = db.prepare('SELECT COALESCE(SUM(amount),0) as total FROM fixed_expenses WHERE user_id = ? AND active = 1')
      .get(userId).total;
    const totalVariable = db.prepare(
      "SELECT COALESCE(SUM(amount),0) as total FROM variable_expenses WHERE user_id = ? AND strftime('%Y', date) = ? AND strftime('%m', date) = ?"
    ).get(userId, String(year), monthPad).total;

    const goal = db.prepare('SELECT target_amount, profile FROM savings_goals WHERE user_id = ? AND month = ? AND year = ?')
      .get(userId, month, year);

    const salaryAmt = salary?.amount || 0;
    const totalSpent = totalFixed + totalVariable;
    const saved = salaryAmt - totalSpent;
    const savingsRate = salaryAmt > 0 ? (saved / salaryAmt) * 100 : 0;

    months.push({
      month, year,
      label: `${d.toLocaleString('en', { month: 'short' })} ${year}`,
      salary: salaryAmt,
      spent: totalSpent,
      saved,
      savingsRate: Math.round(savingsRate * 10) / 10,
      target: goal?.target_amount || null,
      profile: goal?.profile || null,
      hitTarget: goal?.target_amount ? saved >= goal.target_amount : null,
    });
  }

  // Compute stats
  const withSalary = months.filter(m => m.salary > 0);
  const streak = (() => {
    let count = 0;
    for (let i = withSalary.length - 1; i >= 0; i--) {
      if (withSalary[i].saved > 0) count++;
      else break;
    }
    return count;
  })();
  const bestMonth = withSalary.length > 0
    ? withSalary.reduce((best, m) => m.saved > best.saved ? m : best, withSalary[0])
    : null;
  const avgRate = withSalary.length > 0
    ? Math.round(withSalary.reduce((s, m) => s + m.savingsRate, 0) / withSalary.length * 10) / 10
    : 0;

  res.json({
    months,
    stats: {
      streak,
      bestMonth: bestMonth ? { label: bestMonth.label, saved: bestMonth.saved } : null,
      avgSavingsRate: avgRate,
    }
  });
});

module.exports = router;
