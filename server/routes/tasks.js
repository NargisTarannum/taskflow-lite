import express from 'express';
import Task from '../models/Task.js';

const router = express.Router();

// GET /api/tasks - fetch all tasks, newest first
router.get('/', async (req, res) => {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 });
    res.status(200).json(tasks);
  } catch (error) {
    console.error('Failed to fetch tasks:', error.message);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

export default router;
