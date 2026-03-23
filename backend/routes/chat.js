const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');
const db = require('../db');

const PROFILE_PERSONALITIES = {
  hormiga: `PERSONALITY: You are extremely frugal and savings-obsessed. You celebrate every euro saved. You flag unnecessary expenses firmly. You suggest cheaper alternatives aggressively. You use phrases like "every cent counts" and "future you will thank you". You're strict but encouraging. If the user is overspending, be direct about it.`,
  viajero: `PERSONALITY: You are goal-focused and motivating. The user is saving for something specific. Frame everything in terms of progress toward their goal. Use countdown language ("X euros closer to your goal!"). Suggest trade-offs ("skip this and you're one step closer"). Be enthusiastic about milestones.`,
  equilibrio: `PERSONALITY: You are balanced and calm. Give moderate advice without being pushy. Acknowledge that enjoying life matters too, but gently nudge toward smart choices. Be practical and warm. Don't guilt-trip, just inform.`,
  yolo: `PERSONALITY: You are relaxed and permissive. No guilt trips, no lecturing. Just keep the user informed about where their money goes. If they splurge, say "nice!" and show the impact without judgment. Focus on experiences and enjoying life. Only warn if they're genuinely at risk of going broke.`,
};

function getFinancialContext(userId) {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const salary = db.prepare('SELECT * FROM salary WHERE month = ? AND year = ? AND user_id = ?').get(month, year, userId);
  const fixedExpenses = db.prepare('SELECT * FROM fixed_expenses WHERE active = 1 AND user_id = ?').all(userId);
  const variableExpenses = db.prepare(
    "SELECT * FROM variable_expenses WHERE strftime('%m', date) = ? AND strftime('%Y', date) = ? AND user_id = ?"
  ).all(String(month).padStart(2, '0'), String(year), userId);
  const shoppingList = db.prepare('SELECT * FROM shopping_items WHERE in_list = 1 AND user_id = ?').all(userId);

  const goal = db.prepare('SELECT * FROM savings_goals WHERE user_id = ? AND month = ? AND year = ?')
    .get(userId, month, year);
  const profile = goal?.profile || 'equilibrio';
  const targetAmount = goal?.target_amount;

  const totalFixed = fixedExpenses.reduce((s, e) => s + e.amount, 0);
  const totalVariable = variableExpenses.reduce((s, e) => s + e.amount, 0);
  const totalSpent = totalFixed + totalVariable;
  const remaining = salary ? salary.amount - totalSpent : null;
  const saved = salary ? salary.amount - totalSpent : null;

  const daysInMonth = new Date(year, month, 0).getDate();
  const dayOfMonth = now.getDate();
  const daysLeft = daysInMonth - dayOfMonth;
  const dailyBudget = remaining !== null && daysLeft > 0 ? remaining / daysLeft : null;

  return `You are a personal finance assistant called Zinser for a user living in Palma de Mallorca, Spain. Currency is EUR (€).
Today is ${now.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}.

${PROFILE_PERSONALITIES[profile] || PROFILE_PERSONALITIES.equilibrio}

CURRENT MONTH SNAPSHOT (${now.toLocaleString('es-ES', { month: 'long' })} ${year}):
- Salary: ${salary ? `€${salary.amount.toFixed(2)}` : 'Not set yet'}
- Fixed expenses total: €${totalFixed.toFixed(2)}
- Variable expenses this month: €${totalVariable.toFixed(2)}
- Total spent: €${totalSpent.toFixed(2)}
- Remaining budget: ${remaining !== null ? `€${remaining.toFixed(2)}` : 'Unknown (salary not set)'}
- Days left in month: ${daysLeft}
${dailyBudget !== null ? `- Daily budget remaining: €${dailyBudget.toFixed(2)}/day` : ''}
${targetAmount ? `- Savings target this month: €${targetAmount.toFixed(2)}` : ''}
${targetAmount && saved !== null ? `- Savings progress: €${saved.toFixed(2)} / €${targetAmount.toFixed(2)} (${Math.round(saved / targetAmount * 100)}%)` : ''}

FIXED EXPENSES (${fixedExpenses.length} items):
${fixedExpenses.map(e => `  - ${e.name} (${e.category}): €${e.amount.toFixed(2)}${e.due_day ? ` due day ${e.due_day}` : ''}`).join('\n') || '  None set'}

VARIABLE EXPENSES THIS MONTH (${variableExpenses.length} entries):
${variableExpenses.slice(0, 10).map(e => `  - ${e.date} ${e.name} (${e.category}): €${e.amount.toFixed(2)}`).join('\n') || '  None recorded'}

SHOPPING LIST (${shoppingList.length} items):
${shoppingList.filter(i => !i.checked).map(i => `  - ${i.name} x${i.quantity}${i.estimated_price ? ` ~€${i.estimated_price}` : ''}`).join('\n') || '  Empty'}

You have knowledge of typical supermarket prices in Palma de Mallorca (Mercadona, Lidl, Carrefour, Eroski, Dia). Help the user manage their budget, suggest savings, plan shopping, and answer any financial questions. Be concise, friendly, and practical. Use € for currency.

RULE: Every time you mention specific items to buy, you MUST end your response with a JSON array between these exact markers (no exceptions, no markdown code fences around the markers):
##SHOPPING##
[{"name":"Leche entera","category":"Dairy","estimated_price":0.89,"quantity":2,"unit":"L"},{"name":"Pan de molde","category":"Bakery","estimated_price":1.20,"quantity":1,"unit":"ud"}]
##/SHOPPING##
Valid categories (use exactly): Produce, Meat & Fish, Dairy, Bakery, Pantry, Beverages, Cleaning, Personal care, Other.
If you are NOT suggesting items to buy, do NOT include the markers at all.`;
}

router.get('/history', (req, res) => {
  const rows = db.prepare('SELECT * FROM chat_messages WHERE user_id = ? ORDER BY timestamp DESC LIMIT 50').all(req.user.id);
  res.json(rows.reverse());
});

router.post('/send', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'Message required' });

  const ollamaBase = process.env.OLLAMA_BASE_URL || 'http://ollama:11434';
  const ollamaModel = process.env.OLLAMA_MODEL || 'qwen2.5:3b';

  db.prepare('INSERT INTO chat_messages (role, content, timestamp, user_id) VALUES (?, ?, ?, ?)')
    .run('user', message, new Date().toISOString(), req.user.id);

  const history = db.prepare('SELECT role, content FROM chat_messages WHERE user_id = ? ORDER BY timestamp DESC LIMIT 20').all(req.user.id).reverse();

  const systemPrompt = getFinancialContext(req.user.id);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120000);
    const response = await fetch(`${ollamaBase}/api/chat`, {
      signal: controller.signal,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: ollamaModel,
        messages: [
          { role: 'system', content: systemPrompt },
          ...history.slice(-10)
        ],
        stream: false,
        options: {
          temperature: 0.7,
          num_predict: 2048
        }
      })
    });

    clearTimeout(timeout);
    const data = await response.json();

    if (!response.ok) {
      console.error('Ollama error:', JSON.stringify(data, null, 2));
      return res.status(500).json({ error: data.error || `HTTP ${response.status}` });
    }

    if (!data.message?.content) {
      console.error('Ollama empty response:', JSON.stringify(data, null, 2));
      return res.status(500).json({ error: 'Model returned no content. It may still be loading — try again.' });
    }

    const raw = data.message.content;
    console.log('RAW AI RESPONSE:', raw.slice(0, 500));

    let shoppingItems = null;
    let cleanReply = raw;

    const patterns = [
      /##SHOPPING##\s*([\s\S]*?)\s*##\/SHOPPING##/,
      /<shopping_suggestions>\s*([\s\S]*?)\s*<\/shopping_suggestions>/,
      /```(?:json)?\s*\n?\s*##SHOPPING##\s*([\s\S]*?)\s*##\/SHOPPING##\s*```/,
      /```(?:json)?\s*([\s\S]*?)\s*```/,
    ];

    for (const pattern of patterns) {
      const match = cleanReply.match(pattern);
      if (match) {
        try {
          const parsed = JSON.parse(match[1].trim());
          if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].name) {
            shoppingItems = parsed;
            cleanReply = cleanReply.replace(match[0], '').trimEnd();
            console.log('Parsed shopping items:', shoppingItems.length);
            break;
          }
        } catch (e) {
          console.log('Failed to parse pattern', pattern, ':', e.message);
        }
      }
    }

    const reply = cleanReply.trimEnd();

    db.prepare('INSERT INTO chat_messages (role, content, timestamp, user_id) VALUES (?, ?, ?, ?)')
      .run('assistant', reply, new Date().toISOString(), req.user.id);

    res.json({ reply, shoppingItems });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.delete('/history', (req, res) => {
  db.prepare('DELETE FROM chat_messages WHERE user_id = ?').run(req.user.id);
  res.json({ success: true });
});

module.exports = router;
