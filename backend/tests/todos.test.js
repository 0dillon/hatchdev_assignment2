import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { createTodoStore } from '../src/storage.js';

describe('Todo API', () => {
  let tempDir;
  let server;
  let baseUrl;

  before(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'todo-api-test-'));
    const store = createTodoStore(join(tempDir, 'todos.json'));
    const app = createApp({ store });

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await rm(tempDir, { recursive: true, force: true });
  });

  it('returns health status', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'ok');
  });

  it('supports full CRUD lifecycle and filtering', async () => {
    const listRes = await fetch(`${baseUrl}/api/todos`);
    assert.equal(listRes.status, 200);
    const initial = await listRes.json();
    assert.ok(initial.todos.length >= 1);

    const createRes = await fetch(`${baseUrl}/api/todos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Deploy Dockerized backend to Render',
        description: 'Connect GitHub repo with Dockerfile to Render',
        priority: 'high',
        status: 'pending',
        dueDate: '2026-12-21',
      }),
    });
    assert.equal(createRes.status, 201);
    const { todo: created } = await createRes.json();
    assert.equal(created.title, 'Deploy Dockerized backend to Render');
    assert.equal(created.priority, 'high');

    const patchRes = await fetch(`${baseUrl}/api/todos/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'completed' }),
    });
    assert.equal(patchRes.status, 200);
    const { todo: updated } = await patchRes.json();
    assert.equal(updated.status, 'completed');

    const filteredRes = await fetch(`${baseUrl}/api/todos?status=completed`);
    const filtered = await filteredRes.json();
    assert.ok(filtered.todos.some((t) => t.id === created.id));

    const delRes = await fetch(`${baseUrl}/api/todos/${created.id}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);
    const delData = await delRes.json();
    assert.equal(delData.deleted, true);

    const afterDel = await fetch(`${baseUrl}/api/todos/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'pending' }),
    });
    assert.equal(afterDel.status, 404);
  });

  it('validates invalid todo payloads', async () => {
    const res = await fetch(`${baseUrl}/api/todos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '   ', priority: 'urgent' }),
    });
    assert.equal(res.status, 400);
  });
});
