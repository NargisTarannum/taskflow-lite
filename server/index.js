import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import taskRoutes from './routes/tasks.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'TaskFlow Lite server is running',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/tasks', taskRoutes);

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log(`MongoDB connected (database: ${mongoose.connection.name})`))
  .catch((error) => console.error('MongoDB connection failed:', error.message));

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
