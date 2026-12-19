import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

const DEFAULT_DATA_FILE = resolve(process.cwd(), 'data', 'todos.json');

const SEED_TODOS = [
  {
    id: randomUUID(),
    title: 'Week 24 assessment vibecode a frontend and backend application and deploy on both render and vercel',
    description: 'Students are to vibecode their own application and deploy on both render and vercel',
    priority: 'medium',
    status: 'pending',
    dueDate: '2026-12-19',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: randomUUID(),
    title: 'Containerize backend & frontend with Docker',
    description: 'Create Dockerfiles and docker-compose.yml so both services build and run cleanly in containers.',
    priority: 'high',
    status: 'in-progress',
    dueDate: '2026-12-20',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

/**
 * Creates a JSON file-backed todo store.
 * @param {string} [filePath] - Optional path to the JSON data file.
 */
export function createTodoStore(filePath = process.env.DATA_FILE || DEFAULT_DATA_FILE) {
  let writeQueue = Promise.resolve();

  async function ensureFile() {
    await mkdir(dirname(filePath), { recursive: true });
    try {
      await readFile(filePath, 'utf8');
    } catch (err) {
      if (err.code === 'ENOENT') {
        await writeFile(filePath, JSON.stringify(SEED_TODOS, null, 2), 'utf8');
      } else {
        throw err;
      }
    }
  }

  async function readAll() {
    await ensureFile();
    const raw = await readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  }

  function writeAll(todos) {
    writeQueue = writeQueue.then(async () => {
      await mkdir(dirname(filePath), { recursive: true });
      await writeFile(filePath, JSON.stringify(todos, null, 2), 'utf8');
    });
    return writeQueue;
  }

  return {
    async list({ status, priority, search } = {}) {
      const todos = await readAll();
      return todos.filter((todo) => {
        if (status && status !== 'all' && todo.status !== status) return false;
        if (priority && priority !== 'all' && todo.priority !== priority) return false;
        if (search) {
          const q = search.toLowerCase();
          const inTitle = todo.title.toLowerCase().includes(q);
          const inDesc = (todo.description || '').toLowerCase().includes(q);
          if (!inTitle && !inDesc) return false;
        }
        return true;
      });
    },

    async create({ title, description = '', priority = 'medium', status = 'pending', dueDate = '' }) {
      const todos = await readAll();
      const now = new Date().toISOString();
      const todo = {
        id: randomUUID(),
        title,
        description,
        priority,
        status,
        dueDate,
        createdAt: now,
        updatedAt: now,
      };
      todos.unshift(todo);
      await writeAll(todos);
      return todo;
    },

    async update(id, patch) {
      const todos = await readAll();
      const index = todos.findIndex((t) => t.id === id);
      if (index === -1) return null;

      const updated = {
        ...todos[index],
        ...patch,
        id: todos[index].id,
        createdAt: todos[index].createdAt,
        updatedAt: new Date().toISOString(),
      };
      todos[index] = updated;
      await writeAll(todos);
      return updated;
    },

    async remove(id) {
      const todos = await readAll();
      const next = todos.filter((t) => t.id !== id);
      if (next.length === todos.length) return false;
      await writeAll(next);
      return true;
    },
  };
}
