import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { normalizeNote, normalizeTodo, teacherClassActivityService } from '../../../src/features/teaching/teacher-overview/services/teacherClassActivityService';

const classId = '55555555-5555-5555-5555-555555555501';

describe('teacherClassActivityService', () => {
  it('loads and maps notes and todos from the selected class', async () => {
    server.use(
      http.get(`http://localhost:8080/api/classes/${classId}/notes`, () => HttpResponse.json([{ noteId: 'note-1', classId, content: 'Ghi chú', createdAt: '2026-08-13T00:00:00.000Z', updatedAt: null }])),
      http.get(`http://localhost:8080/api/classes/${classId}/todos`, () => HttpResponse.json([{ todoId: 'todo-1', classId, title: 'Việc cần làm', isCompleted: false, dueAt: null, createdAt: '2026-08-13T00:00:00.000Z', updatedAt: null }])),
    );

    await expect(teacherClassActivityService.getNotes(classId)).resolves.toMatchObject([{ content: 'Ghi chú' }]);
    await expect(teacherClassActivityService.getTodos(classId)).resolves.toMatchObject([{ title: 'Việc cần làm', isCompleted: false }]);
  });

  it('sends complete Update Todo payload when toggling completion', async () => {
    let receivedBody: unknown;
    server.use(http.put(`http://localhost:8080/api/classes/${classId}/todos/todo-1`, async ({ request }) => {
      receivedBody = await request.json();
      return HttpResponse.json({ todoId: 'todo-1', classId, title: 'Việc cần làm', isCompleted: true, dueAt: null, createdAt: '2026-08-13T00:00:00.000Z', updatedAt: null });
    }));

    await teacherClassActivityService.updateTodo(classId, 'todo-1', 'Việc cần làm', true, null);
    expect(receivedBody).toEqual({ title: 'Việc cần làm', isCompleted: true, dueAt: null });
  });

  it('uses the note and todo CRUD endpoints with generated payload shapes', async () => {
    const calls: string[] = [];
    server.use(
      http.post(`http://localhost:8080/api/classes/${classId}/notes`, async ({ request }) => {
        calls.push(`create-note:${JSON.stringify(await request.json())}`);
        return HttpResponse.json({ noteId: 'note-1', classId, content: 'Ghi chú mới', createdAt: '2026-08-13T00:00:00.000Z', updatedAt: null });
      }),
      http.delete(`http://localhost:8080/api/classes/${classId}/notes/note-1`, () => { calls.push('delete-note'); return new HttpResponse(null, { status: 204 }); }),
      http.post(`http://localhost:8080/api/classes/${classId}/todos`, async ({ request }) => {
        calls.push(`create-todo:${JSON.stringify(await request.json())}`);
        return HttpResponse.json({ todoId: 'todo-1', classId, title: 'Việc mới', isCompleted: false, dueAt: null, createdAt: '2026-08-13T00:00:00.000Z', updatedAt: null });
      }),
      http.delete(`http://localhost:8080/api/classes/${classId}/todos/todo-1`, () => { calls.push('delete-todo'); return new HttpResponse(null, { status: 204 }); }),
    );

    await teacherClassActivityService.createNote(classId, 'Ghi chú mới');
    await teacherClassActivityService.deleteNote(classId, 'note-1');
    await teacherClassActivityService.createTodo(classId, 'Việc mới', null);
    await teacherClassActivityService.deleteTodo(classId, 'todo-1');
    expect(calls).toEqual([
      'create-note:{"content":"Ghi chú mới"}',
      'delete-note',
      'create-todo:{"title":"Việc mới","dueAt":null}',
      'delete-todo',
    ]);
  });

  it('rejects malformed API data at the service boundary', () => {
    expect(() => normalizeNote({ noteId: 'n', classId, content: null, createdAt: 'invalid' }, 0)).toThrow('content');
    expect(() => normalizeTodo({ todoId: 't', classId, title: 'Việc', isCompleted: undefined, createdAt: '2026-08-13T00:00:00.000Z' }, 0)).toThrow('isCompleted');
  });
});
