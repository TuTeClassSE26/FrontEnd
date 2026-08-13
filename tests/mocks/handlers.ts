import { http, HttpResponse, type RequestHandler } from 'msw';

export const handlers: RequestHandler[] = [
  http.get('http://localhost:8080/api/classes/:classId/join-requests', ({ params }) => {
    const classId = String(params.classId);
    return HttpResponse.json({
      classId,
      className: 'Toán 9A',
      items: [],
      page: 1,
      pageSize: 20,
      totalCount: 0,
    });
  }),
];
