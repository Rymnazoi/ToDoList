import express from 'express';
import cors from 'cors';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_PATH = path.resolve('data/todos.json');
const VALID_PRIORITIES = new Set(['Rendah', 'Sedang', 'Tinggi']);

app.use(cors());
app.use(express.json());

async function readTodos() {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === 'ENOENT') {
      await fs.mkdir(path.dirname(DATA_PATH), { recursive: true });
      await fs.writeFile(DATA_PATH, '[]', 'utf8');
      return [];
    }
    throw err;
  }
}

async function writeTodos(todos) {
  await fs.mkdir(path.dirname(DATA_PATH), { recursive: true });
  await fs.writeFile(DATA_PATH, JSON.stringify(todos, null, 2), 'utf8');
}

// READ
app.get('/api/todos', async (_req, res, next) => {
  try {
    const todos = await readTodos();
    res.json(todos);
  } catch (err) {
    next(err);
  }
});

// CREATE
app.post('/api/todos', async (req, res, next) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const priority = VALID_PRIORITIES.has(req.body.priority) ? req.body.priority : 'Sedang';

    if (!title) {
      return res.status(400).json({ error: 'Judul tugas wajib diisi.' });
    }

    const todos = await readTodos();
    const newTodo = {
      id: crypto.randomUUID(),
      title,
      priority,
      completed: false,
      createdAt: Date.now(),
    };

    todos.unshift(newTodo);
    await writeTodos(todos);
    res.status(201).json(newTodo);
  } catch (err) {
    next(err);
  }
});

// UPDATE
app.patch('/api/todos/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const todos = await readTodos();
    const index = todos.findIndex((t) => t.id === id);

    if (index === -1) {
      return res.status(404).json({ error: 'Tugas tidak ditemukan.' });
    }

    const current = todos[index];
    const nextTitle =
      req.body.title !== undefined ? String(req.body.title).trim() : current.title;
    if (!nextTitle) {
      return res.status(400).json({ error: 'Judul tugas tidak boleh kosong.' });
    }

    const nextPriority =
      req.body.priority !== undefined && VALID_PRIORITIES.has(req.body.priority)
        ? req.body.priority
        : current.priority;

    const nextCompleted =
      typeof req.body.completed === 'boolean' ? req.body.completed : current.completed;

    todos[index] = {
      ...current,
      title: nextTitle,
      priority: nextPriority,
      completed: nextCompleted,
    };

    await writeTodos(todos);
    res.json(todos[index]);
  } catch (err) {
    next(err);
  }
});

// DELETE
app.delete('/api/todos/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const todos = await readTodos();
    const filtered = todos.filter((t) => t.id !== id);

    if (filtered.length === todos.length) {
      return res.status(404).json({ error: 'Tugas tidak ditemukan.' });
    }

    await writeTodos(filtered);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
});

app.listen(PORT, () => {
  console.log(`API running at http://localhost:${PORT}`);
});