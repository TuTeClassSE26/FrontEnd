import { http, HttpResponse, type RequestHandler } from 'msw';

export const handlers: RequestHandler[] = [
  http.get('http://localhost:8080/api/classes/mine', () => {
    return HttpResponse.json([
      {
        classId: 'math-9a',
        className: 'Toán 9A',
        subjectId: 'sub-1',
        gradeId: 'grd-9',
        description: 'Lớp chuyên Toán',
        requireStudentApproval: true,
        allowStudentInvite: true,
        studentCount: 30,
        pendingApprovalCount: 2,
        createdAt: '2026-08-01T00:00:00Z',
        tone: 'amber',
      },
    ]);
  }),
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
  http.get('http://localhost:8080/api/classes/:classId/settings', ({ params }) => {
    const classId = String(params.classId);
    return HttpResponse.json({
      classId,
      className: 'Toán 9A',
      imageUrl: null,
      subject: { subjectId: 'sub-1', subjectName: 'Toán' },
      gradeLevel: 'Grade9',
      description: 'Lớp Toán 9A',
      feeType: 'Monthly',
      feeAmount: 500000,
      status: 'Active',
      settings: {
        requireStudentApproval: true,
        allowStudentLeave: false,
        allowStudentViewGrades: true,
        allowFeedActivity: true,
      },
    });
  }),
];
