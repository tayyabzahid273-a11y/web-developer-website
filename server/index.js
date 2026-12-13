require('dotenv/config');

const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');

const app = express();
const prisma = new PrismaClient();

// Allowed browser origins. Comma-separated in CORS_ORIGINS; "*" allows any.
// Requests without an Origin header (curl, uptime checks) are always allowed.
const allowedOrigins = (process.env.CORS_ORIGINS || '*')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} is not allowed by CORS`));
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
};

app.use(cors(corsOptions));
// Answer preflight requests for every route, including unmatched ones.
// Express 5 requires a named wildcard instead of a bare "*".
app.options('/{*path}', cors(corsOptions));
app.use(express.json());

app.get('/api', (req, res) => {
  res.json({ status: 'ok', message: 'Backend is running! 🚀' });
});

app.post('/api/orders', async (req, res) => {
  try {
    const { customerName, email, phone, service, amount } = req.body;
    const newOrder = await prisma.order.create({
      data: {
        customerName,
        email,
        phone,
        service,
        amount: Math.round(Number(amount)) || 0,
      },
    });
    res.status(201).json({ success: true, order: newOrder });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
module.exports = app;