import { useEffect, useState } from 'react';
import { todoApi } from './api.js';

const EMPTY_FORM = {
  title: '',
  description: '',
  priority: 'medium',
  status: 'pending',
  dueDate: '',
};

function formatDisplayDate(dateStr) {
  if (!dateStr) return 'No due date';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `Due ${parts[2]}/${parts[1]}/${parts[0]}`;
}

export default function App() {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState(EMPTY_FORM);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [search, setSearch] = useState('');

  async function loadTodos() {
    try {
      setError('');
      const { todos: items } = await todoApi.list({
        status: filterStatus,
        priority: filterPriority,
        search: search.trim(),
      });
      setTodos(items);
    } catch (err) {
      setError(err.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTodos();
  }, [filterStatus, filterPriority, search]);

  async function handleCreate(e) {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Please enter a task title.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const { todo } = await todoApi.create(form);
      setTodos((prev) => [todo, ...prev]);
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err.message || 'Failed to create task');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id, status) {
    setError('');
    const previous = todos;
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    try {
      const { todo } = await todoApi.update(id, { status });
      setTodos((prev) => prev.map((t) => (t.id === id ? todo : t)));
    } catch (err) {
      setTodos(previous);
      setError(err.message || 'Failed to update status');
    }
  }

  async function handleDelete(id) {
    setError('');
    const previous = todos;
    setTodos((prev) => prev.filter((t) => t.id !== id));
    try {
      await todoApi.remove(id);
    } catch (err) {
      setTodos(previous);
      setError(err.message || 'Failed to delete task');
    }
  }

  const counts = {
    total: todos.length,
    pending: todos.filter((t) => t.status === 'pending').length,
    inProgress: todos.filter((t) => t.status === 'in-progress').length,
    completed: todos.filter((t) => t.status === 'completed').length,
  };

  return (
    <div className="page">
      <header className="header">
        <div>
          <h1>TaskFlow</h1>
          <p className="subtitle">Full-stack Todo App · Vercel Frontend &amp; Dockerized Render Backend</p>
        </div>
        <div className="stats">
          <span className="stat-pill">Total: {counts.total}</span>
          <span className="stat-pill">Pending: {counts.pending}</span>
          <span className="stat-pill">In Progress: {counts.inProgress}</span>
          <span className="stat-pill">Done: {counts.completed}</span>
        </div>
      </header>

      <main className="container">
        <section className="card form-card">
          <h2>Add New Task</h2>
          <form onSubmit={handleCreate} className="todo-form">
            <div className="form-row">
              <input
                type="text"
                placeholder="Task title (e.g., Deploy backend on Render)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>

            <div className="form-row">
              <textarea
                rows={2}
                placeholder="Description (optional)"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="form-grid">
              <label>
                <span>Priority</span>
                <select
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                >
                  <option value="low">low</option>
                  <option value="medium">medium</option>
                  <option value="high">high</option>
                </select>
              </label>

              <label>
                <span>Status</span>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="pending">pending</option>
                  <option value="in-progress">in-progress</option>
                  <option value="completed">completed</option>
                </select>
              </label>

              <label>
                <span>Due Date</span>
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                />
              </label>

              <div className="submit-wrap">
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Adding...' : 'Add Task'}
                </button>
              </div>
            </div>
          </form>
        </section>

        <section className="filters">
          <input
            type="search"
            className="search-input"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="pending">pending</option>
            <option value="in-progress">in-progress</option>
            <option value="completed">completed</option>
          </select>
          <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}>
            <option value="all">All priorities</option>
            <option value="low">low</option>
            <option value="medium">medium</option>
            <option value="high">high</option>
          </select>
        </section>

        {error && <div className="error-banner">{error}</div>}

        <section className="todo-list">
          {loading ? (
            <div className="empty-state">Loading tasks...</div>
          ) : todos.length === 0 ? (
            <div className="empty-state">No tasks match your filters.</div>
          ) : (
            todos.map((todo) => (
              <article
                key={todo.id}
                className={`card todo-card ${todo.status === 'completed' ? 'is-completed' : ''}`}
              >
                <div className="todo-content">
                  <div className="todo-title-row">
                    <h3>{todo.title}</h3>
                    <span className={`badge badge-${todo.priority}`}>{todo.priority}</span>
                  </div>
                  {todo.description && <p className="todo-desc">{todo.description}</p>}
                  <p className="todo-due">{formatDisplayDate(todo.dueDate)}</p>
                </div>

                <div className="todo-actions">
                  <select
                    aria-label={`Status for ${todo.title}`}
                    className="status-select"
                    value={todo.status}
                    onChange={(e) => handleStatusChange(todo.id, e.target.value)}
                  >
                    <option value="pending">pending</option>
                    <option value="in-progress">in-progress</option>
                    <option value="completed">completed</option>
                  </select>
                  <button
                    type="button"
                    className="btn-delete"
                    onClick={() => handleDelete(todo.id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
