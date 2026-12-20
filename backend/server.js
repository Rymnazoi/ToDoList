const crypto = require('crypto');
const express = require('express');
const fs = require('fs/promises');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const FRONTEND_DIR = path.join(__dirname, '../frontend');
const DATA_FILE = path.join(__dirname, 'data/todos.json');

app.use(express.json());
app.use(express.static(FRONTEND_DIR));

async function readTodos() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function writeTodos(todos) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(todos, null, 2), 'utf8');
}

// GET /api/todos
app.get('/api/todos', async (_req, res, next) => {
  try {
    const todos = await readTodos();
    res.json(todos);
  } catch (err) {
    next(err);
  }
});

// POST /api/todos
app.post('/api/todos', async (req, res, next) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    if (!title) {
      return res.status(400).json({ error: 'Title is required.' });
    }

    const allowedPriorities = ['Rendah', 'Sedang', 'Tinggi'];
    const priority = allowedPriorities.includes(req.body?.priority)
      ? req.body.priority
      : 'Sedang';

    const todos = await readTodos();
    const newTodo = {
      id: crypto.randomUUID(),
      title,
      priority,
      completed: false,
      createdAt: Date.now()
    };

    todos.push(newTodo);
    await writeTodos(todos);
    res.status(201).json(newTodo);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/todos/:id (also supports PUT if your frontend uses PUT)
async function updateTodo(req, res, next) {
  try {
    const todos = await readTodos();
    const todo = todos.find((item) => item.id === req.params.id);
    if (!todo) {
      return res.status(404).json({ error: 'Todo not found.' });
    }

    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      todo.title = req.body.title.trim();
    }
    if (typeof req.body?.priority === 'string' && req.body.priority.trim()) {
      todo.priority = req.body.priority.trim();
    }
    if (typeof req.body?.completed === 'boolean') {
      todo.completed = req.body.completed;
    }

    await writeTodos(todos);
    res.json(todo);
  } catch (err) {
    next(err);
  }
}

app.patch('/api/todos/:id', updateTodo);
app.put('/api/todos/:id', updateTodo);

// DELETE /api/todos/:id
app.delete('/api/todos/:id', async (req, res, next) => {
  try {
    const todos = await readTodos();
    const filtered = todos.filter((item) => item.id !== req.params.id);
    if (filtered.length === todos.length) {
      return res.status(404).json({ error: 'Todo not found.' });
    }

    await writeTodos(filtered);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// Serve frontend/index.html at http://localhost:3000/
app.get('/', (_req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, 'index.html'));
});

// Central error handler
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});