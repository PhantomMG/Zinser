const express = require('express');
const cors = require('cors');
const { authMiddleware, adminMiddleware } = require('./middleware/auth');

const app = express();
app.use(cors());
app.use(express.json());

// Public routes
app.use('/api/auth', require('./routes/auth'));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Protected routes
app.use('/api/salary', authMiddleware, require('./routes/salary'));
app.use('/api/fixed-expenses', authMiddleware, require('./routes/fixedExpenses'));
app.use('/api/variable-expenses', authMiddleware, require('./routes/variableExpenses'));
app.use('/api/shopping', authMiddleware, require('./routes/shopping'));
app.use('/api/chat', authMiddleware, require('./routes/chat'));
app.use('/api/summary', authMiddleware, require('./routes/summary'));
app.use('/api/savings', authMiddleware, require('./routes/savings'));

// Admin routes
app.use('/api/admin', authMiddleware, adminMiddleware, require('./routes/admin'));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
