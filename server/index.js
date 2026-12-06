import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';

const app = express();

// Vercel Serverless ke liye Prisma Client
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

app.get('/api', (req, res) => {
  res.send('Backend is running on Vercel! 🚀');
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

    res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      order: newOrder,
    });
  } catch (error) {
    console.error('❌ Error placing order:', error);
    res.status(500).json({
      success: false,
      message: 'Something went wrong while placing the order.',
      error: error.message 
    });
  }
});

export default app;