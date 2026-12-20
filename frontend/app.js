const API_BASE = 'http://localhost:3000/api/todos';

let todos = [];
let activeFilter = 'all';
let editingId = null;

// Update these references if your tweaked HTML uses different IDs/classes
const formEl = document.getElementById('todo-form');
const inputEl = document.getElementById('todo-input');
const priorityEl = document.getElementById('todo-priority');
const listEl = document.getElementById('todo-list');
const emptyStateEl = document.getElementById('empty-state');
const counterEl = document.getElementById('task-counter');
const filterButtons = document.querySelectorAll('.filter-btn');

async function apiRequest(url = '', options = {}) {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function getFilteredTodos() {
  if (activeFilter === 'active') return todos.filter((t) => !t.completed);
  if (activeFilter === 'completed') return todos.filter((t) => t.completed);
  return todos;
}

function priorityBadgeClass(priority) {
  if (priority === 'Tinggi') return 'bg-rose-50 text-rose-700 border-rose-200';
  if (priority === 'Rendah') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  return 'bg-amber-50 text-amber-700 border-amber-200';
}

function render() {
  const visibleTodos = getFilteredTodos();
  const remainingCount = todos.filter((t) => !t.completed).length;
  counterEl.textContent = `${remainingCount} Tersisa`;

  listEl.innerHTML = '';
  emptyStateEl.classList.toggle('hidden', visibleTodos.length > 0);

  for (const todo of visibleTodos) {
    const li = document.createElement('li');
    li.className =
      'flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/60';

    if (editingId === todo.id) {
      li.innerHTML = `
        <form class="edit-form flex-1 flex flex-col sm:flex-row gap-2" data-id="${todo.id}">
          <input
            type="text"
            class="edit-input flex-1 px-3 py-1.5 rounded-lg border border-indigo-400 bg-white text-sm focus:outline-none"
            value="${escapeHtml(todo.title)}"
            required
          />
          <select class="edit-priority px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs">
            <option value="Rendah" ${todo.priority === 'Rendah' ? 'selected' : ''}>Rendah</option>
            <option value="Sedang" ${todo.priority === 'Sedang' ? 'selected' : ''}>Sedang</option>
            <option value="Tinggi" ${todo.priority === 'Tinggi' ? 'selected' : ''}>Tinggi</option>
          </select>
          <div class="flex gap-1.5">
            <button type="submit" class="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium cursor-pointer">Simpan</button>
            <button type="button" class="cancel-edit px-3 py-1.5 rounded-lg bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer">Batal</button>
          </div>
        </form>
      `;
    } else {
      li.innerHTML = `
        <label class="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">
          <input
            type="checkbox"
            data-action="toggle"
            data-id="${todo.id}"
            ${todo.completed ? 'checked' : ''}
            class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span class="truncate text-sm ${todo.completed ? 'line-through text-slate-400' : 'text-slate-800 font-medium'}">
            ${escapeHtml(todo.title)}
          </span>
          <span class="shrink-0 text-[11px] px-2 py-0.5 rounded-full border ${priorityBadgeClass(todo.priority)}">
            ${todo.priority}
          </span>
        </label>
        <div class="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-action="edit"
            data-id="${todo.id}"
            class="px-2.5 py-1 rounded-lg text-xs text-slate-600 hover:bg-slate-200 cursor-pointer"
          >
            Edit
          </button>
          <button
            type="button"
            data-action="delete"
            data-id="${todo.id}"
            class="px-2.5 py-1 rounded-lg text-xs text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            Hapus
          </button>
        </div>
      `;
    }

    listEl.appendChild(li);
  }
}

async function loadTodos() {
  todos = await apiRequest();
  render();
}

async function addTodo(title, priority) {
  const trimmed = title.trim();
  if (!trimmed) return;

  const created = await apiRequest('', {
    method: 'POST',
    body: JSON.stringify({ title: trimmed, priority }),
  });
  todos.unshift(created);
  render();
}

async function toggleTodo(id) {
  const current = todos.find((t) => t.id === id);
  if (!current) return;

  const updated = await apiRequest(`/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ completed: !current.completed }),
  });
  todos = todos.map((t) => (t.id === id ? updated : t));
  render();
}

async function updateTodo(id, title, priority) {
  const trimmed = title.trim();
  if (!trimmed) return;

  const updated = await apiRequest(`/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ title: trimmed, priority }),
  });
  todos = todos.map((t) => (t.id === id ? updated : t));
  editingId = null;
  render();
}

async function deleteTodo(id) {
  await apiRequest(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
  todos = todos.filter((t) => t.id !== id);
  if (editingId === id) editingId = null;
  render();
}

formEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await addTodo(inputEl.value, priorityEl.value);
    inputEl.value = '';
    inputEl.focus();
  } catch (err) {
    alert(err.message);
  }
});

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.filter;
    filterButtons.forEach((b) => {
      const isActive = b === btn;
      b.className = isActive
        ? 'filter-btn bg-slate-900 text-white px-3 py-1.5 rounded-lg cursor-pointer'
        : 'filter-btn bg-slate-100 text-slate-600 hover:bg-slate-200 px-3 py-1.5 rounded-lg cursor-pointer';
    });
    render();
  });
});

listEl.addEventListener('click', async (e) => {
  const target = e.target;
  if (target.classList.contains('cancel-edit')) {
    editingId = null;
    render();
    return;
  }

  const action = target.dataset.action;
  const id = target.dataset.id;
  if (!action || !id) return;

  try {
    if (action === 'toggle') await toggleTodo(id);
    if (action === 'edit') {
      editingId = id;
      render();
    }
    if (action === 'delete') await deleteTodo(id);
  } catch (err) {
    alert(err.message);
  }
});

listEl.addEventListener('submit', async (e) => {
  if (!e.target.classList.contains('edit-form')) return;
  e.preventDefault();
  const id = e.target.dataset.id;
  const title = e.target.querySelector('.edit-input').value;
  const priority = e.target.querySelector('.edit-priority').value;
  try {
    await updateTodo(id, title, priority);
  } catch (err) {
    alert(err.message);
  }
});

loadTodos().catch((err) => {
  emptyStateEl.textContent = `Gagal memuat data API: ${err.message}`;
  emptyStateEl.classList.remove('hidden');
});