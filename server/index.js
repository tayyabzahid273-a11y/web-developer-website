const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');

const app = express();
const prisma = new PrismaClient();

app.use(cors({ origin: '*' }));
app.use(express.json());

app.get('/api', (req, res) => {
  res.send('Backend is running! 🚀');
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
        amount: Number(amount) || 0,
      },
    });
    res.status(201).json({ success: true, order: newOrder });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = app;