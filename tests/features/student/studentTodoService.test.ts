import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { studentTodoService } from '../../../src/features/student/studentoverview/services/studentTodoService';
import { server } from '../../mocks/server';

const classId = '55555555-5555-5555-5555-555555555501';
const todoId = '66666666-6666-6666-6666-666666666601';
const endpoint = `http://localhost:8080/api/classes/${classId}/todos`;
const todo = { todoId, classId, ownerUserId: '77777777-7777-7777-7777-777777777701', title: 'Ôn tập chương một', isCompleted: false, dueAt: null, createdAt: '2026-08-14T00:00:00.000Z', updatedAt: null };

describe('studentTodoService', () => {
  it('maps the current student todo list from the selected class endpoint', async () => {
    server.use(http.get(endpoint, () => HttpResponse.json([todo])));
    await expect(studentTodoService.getTodos(classId)).resolves.toEqual([expect.objectContaining({ todoId, classId, title: todo.title, isCompleted: false })]);
  });

  it('sends create, update and delete payloads without an owner user id', async () => {
    const calls: unknown[] = [];
    server.use(
      http.post(endpoint, async ({ request }) => { calls.push(await request.json()); return HttpResponse.json(todo, { status: 201 }); }),
      http.put(`${endpoint}/${todoId}`, async ({ request }) => { calls.push(await request.json()); return HttpResponse.json({ ...todo, isCompleted: true }); }),
      http.delete(`${endpoint}/${todoId}`, () => new HttpResponse(null, { status: 204 })),
    );
    await studentTodoService.createTodo(classId, todo.title, null);
    await studentTodoService.updateTodo(classId, todoId, todo.title, true, null);
    await expect(studentTodoService.deleteTodo(classId, todoId)).resolves.toBeUndefined();
    expect(calls).toEqual([{ title: todo.title, dueAt: null }, { title: todo.title, isCompleted: true, dueAt: null }]);
  });

  it.each([400, 401, 403, 404, 500])('keeps HTTP %i failures available to the hook', async (status) => {
    server.use(http.get(endpoint, () => new HttpResponse(null, { status })));
    await expect(studentTodoService.getTodos(classId)).rejects.toMatchObject({ response: { status } });
  });
});
