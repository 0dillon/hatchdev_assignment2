import cors from 'cors';
import express from 'express';
import { createTodoStore } from './storage.js';

export const VALID_PRIORITIES = ['low', 'medium', 'high'];
export const VALID_STATUSES = ['pending', 'in-progress', 'completed'];

function validateTodoPayload(body, { partial = false } = {}) {
  const errors = [];
  const clean = {};

  if (!partial || body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim()) {
      errors.push('title is required and must be a non-empty string');
    } else {
      clean.title = body.title.trim();
    }
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      errors.push('description must be a string');
    } else {
      clean.description = body.description.trim();
    }
  }

  if (body.priority !== undefined) {
    if (!VALID_PRIORITIES.includes(body.priority)) {
      errors.push(`priority must be one of: ${VALID_PRIORITIES.join(', ')}`);
    } else {
      clean.priority = body.priority;
    }
  }

  if (body.status !== undefined) {
    if (!VALID_STATUSES.includes(body.status)) {
      errors.push(`status must be one of: ${VALID_STATUSES.join(', ')}`);
    } else {
      clean.status = body.status;
    }
  }

  if (body.dueDate !== undefined) {
    if (typeof body.dueDate !== 'string') {
      errors.push('dueDate must be a string');
    } else {
      clean.dueDate = body.dueDate.trim();
    }
  }

  return { errors, clean };
}

/**
 * Builds the Express application with injected todo store.
 */
export function createApp({ store = createTodoStore() } = {}) {
  const app = express();

  const allowedOrigins = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',').map((s) => s.trim()).filter(Boolean)
    : null;

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || !allowedOrigins || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
    })
  );

  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/todos', async (req, res, next) => {
    try {
      const { status, priority, search } = req.query;
      const todos = await store.list({ status, priority, search });
      res.json({ todos });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/todos', async (req, res, next) => {
    try {
      const { errors, clean } = validateTodoPayload(req.body || {}, { partial: false });
      if (errors.length > 0) {
        return res.status(400).json({ error: errors.join('; ') });
      }
      const todo = await store.create(clean);
      return res.status(201).json({ todo });
    } catch (err) {
      return next(err);
    }
  });

  app.patch('/api/todos/:id', async (req, res, next) => {
    try {
      const { errors, clean } = validateTodoPayload(req.body || {}, { partial: true });
      if (errors.length > 0) {
        return res.status(400).json({ error: errors.join('; ') });
      }
      const todo = await store.update(req.params.id, clean);
      if (!todo) {
        return res.status(404).json({ error: 'Todo not found' });
      }
      return res.json({ todo });
    } catch (err) {
      return next(err);
    }
  });

  app.delete('/api/todos/:id', async (req, res, next) => {
    try {
      const removed = await store.remove(req.params.id);
      if (!removed) {
        return res.status(404).json({ error: 'Todo not found' });
      }
      return res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      return next(err);
    }
  });

  app.use((err, _req, res, _next) => {
    const status = err.message?.includes('CORS') ? 403 : 500;
    res.status(status).json({ error: err.message || 'Internal server error' });
  });

  return app;
}
