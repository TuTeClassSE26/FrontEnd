import axios from 'axios';
import { apiClient } from '@/services/api/apiClient';
import { createLogger, createOperationId } from '@/services/logger';
import { classEndpoints } from '@/features/classes/api/classEndpoints';
import { TeacherStudentListApiError } from '@/features/classes/types/classStudent.errors';
import type {
  AcademicLevel,
  AssessmentCommentOutput,
  AssessmentCommentOutputDto,
  AssignmentAnalysis,
  AssignmentAnalysisResponseDto,
  AttentionReason,
  GenerateAssessmentCommentResponseDto,
  GenerateAssessmentCommentResult,
  OverviewSavedComment,
  OverviewSavedCommentDto,
  ScoreTrend,
  StudentClassNote,
  StudentClassNoteDto,
  StudentClassNotesListResponseDto,
  StudentOverview,
  StudentOverviewResponseDto,
  ThinkingLevel,
  TopicRate,
  UpsertStudentClassNoteInput,
} from '@/features/classes/types/studentAssessment.types';
import {
  academicLevels,
  attentionReasons,
  scoreTrends,
  thinkingLevels,
} from '@/features/classes/types/studentAssessment.types';

const logger = createLogger('StudentAssessment');

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function requiredString(value: unknown, field: string) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new TeacherStudentListApiError(`Phản hồi máy chủ thiếu trường ${field}.`);
  }
  return value.trim();
}

function optionalNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new TeacherStudentListApiError('Phản hồi máy chủ có trường số không hợp lệ.');
  }
  return value;
}

function requiredNumber(value: unknown, field: string) {
  const num = optionalNumber(value);
  if (num === null) throw new TeacherStudentListApiError(`Phản hồi máy chủ thiếu trường ${field}.`);
  return num;
}

function requiredDate(value: unknown, field: string) {
  const date = requiredString(value, field);
  if (Number.isNaN(Date.parse(date))) {
    throw new TeacherStudentListApiError(`Phản hồi máy chủ có trường ${field} không hợp lệ.`);
  }
  return date;
}

function optionalDate(value: unknown, field: string) {
  if (value === null || value === undefined) return null;
  return requiredDate(value, field);
}

function mapAcademicLevel(value: unknown): AcademicLevel | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string' || !(academicLevels as readonly string[]).includes(value)) {
    throw new TeacherStudentListApiError('Phản hồi máy chủ có học lực không hợp lệ.');
  }
  return value as AcademicLevel;
}

function mapTrend(value: unknown): ScoreTrend {
  if (typeof value === 'string' && (scoreTrends as readonly string[]).includes(value)) {
    return value as ScoreTrend;
  }
  throw new TeacherStudentListApiError('Phản hồi máy chủ có xu hướng không hợp lệ.');
}

function mapThinkingLevel(value: unknown): ThinkingLevel {
  if (typeof value === 'string' && (thinkingLevels as readonly string[]).includes(value)) {
    return value as ThinkingLevel;
  }
  throw new TeacherStudentListApiError('Phản hồi máy chủ có mức tư duy không hợp lệ.');
}

function mapTopicRate(item: unknown, index: number): TopicRate {
  const row = asRecord(item);
  if (!row) throw new TeacherStudentListApiError(`Phản hồi máy chủ có chủ đề [${index}] không hợp lệ.`);
  return {
    topicName: requiredString(row.topicName, `topic[${index}].topicName`),
    correctRate: optionalNumber(row.correctRate),
  };
}

function mapAttentionReason(value: unknown): AttentionReason | null {
  if (typeof value !== 'string') return null;
  if ((attentionReasons as readonly string[]).includes(value)) return value as AttentionReason;
  return null;
}

export function mapAttentionReasons(value: unknown): AttentionReason[] {
  if (!Array.isArray(value)) return [];
  return value.map(mapAttentionReason).filter((item): item is AttentionReason => item !== null);
}

function normalizeCommentOutput(value: AssessmentCommentOutputDto | null | undefined): AssessmentCommentOutput {
  const row = asRecord(value);
  const text =
    row && typeof row.nhanXetChung === 'string' && row.nhanXetChung.trim()
      ? row.nhanXetChung.trim()
      : null;
  return { nhanXetChung: text };
}

function normalizeSavedComment(value: OverviewSavedCommentDto | null | undefined): OverviewSavedComment | null {
  if (value == null) return null;
  return {
    inputHash: requiredString(value.inputHash, 'savedComment.inputHash'),
    generatedAt: requiredDate(value.generatedAt, 'savedComment.generatedAt'),
    output: normalizeCommentOutput(value.output),
  };
}

export function normalizeStudentOverview(dto: StudentOverviewResponseDto): StudentOverview {
  return {
    averageScore: optionalNumber(dto.averageScore),
    academicLevel: mapAcademicLevel(dto.academicLevel),
    trend: mapTrend(dto.trend),
    scoreDelta: optionalNumber(dto.scoreDelta),
    strengths: Array.isArray(dto.strengths) ? dto.strengths.map(mapTopicRate) : [],
    weaknesses: Array.isArray(dto.weaknesses) ? dto.weaknesses.map(mapTopicRate) : [],
    points: Array.isArray(dto.points)
      ? dto.points.map((point, index) => ({
          assignmentId: requiredString(point.assignmentId, `points[${index}].assignmentId`),
          title: requiredString(point.title, `points[${index}].title`),
          gradedAt: requiredDate(point.gradedAt, `points[${index}].gradedAt`),
          score: requiredNumber(point.score, `points[${index}].score`),
        }))
      : [],
    aiInputHash: typeof dto.aiInputHash === 'string' ? dto.aiInputHash : '',
    savedComment: normalizeSavedComment(dto.savedComment),
  };
}

export function normalizeGenerateCommentResult(
  dto: GenerateAssessmentCommentResponseDto,
): GenerateAssessmentCommentResult {
  return {
    generated: Boolean(dto.generated),
    reusedExisting: Boolean(dto.reusedExisting),
    inputHash: requiredString(dto.inputHash, 'inputHash'),
    generatedAt: requiredDate(dto.generatedAt, 'generatedAt'),
    output: normalizeCommentOutput(dto.output),
  };
}

export function normalizeAssignmentAnalysis(dto: AssignmentAnalysisResponseDto): AssignmentAnalysis {
  return {
    assignmentId: requiredString(dto.assignmentId, 'assignmentId'),
    title: requiredString(dto.title, 'title'),
    gradedAt: requiredDate(dto.gradedAt, 'gradedAt'),
    score: requiredNumber(dto.score, 'score'),
    trend: mapTrend(dto.trend),
    scoreDelta: optionalNumber(dto.scoreDelta),
    topics: Array.isArray(dto.topics) ? dto.topics.map(mapTopicRate) : [],
    thinkingLevels: Array.isArray(dto.thinkingLevels)
      ? dto.thinkingLevels.map((row, index) => {
          const item = asRecord(row);
          if (!item) throw new TeacherStudentListApiError(`thinkingLevels[${index}] không hợp lệ.`);
          return {
            level: mapThinkingLevel(item.level),
            correctRate: optionalNumber(item.correctRate),
          };
        })
      : [],
    teacherComment:
      typeof dto.teacherComment === 'string' && dto.teacherComment.trim()
        ? dto.teacherComment.trim()
        : null,
  };
}

function normalizeNote(dto: StudentClassNoteDto): StudentClassNote {
  return {
    noteId: requiredString(dto.noteId, 'noteId'),
    classId: requiredString(dto.classId, 'classId'),
    studentId: requiredString(dto.studentId, 'studentId'),
    title: requiredString(dto.title, 'title'),
    content: requiredString(dto.content, 'content'),
    createdAt: requiredDate(dto.createdAt, 'createdAt'),
    updatedAt: optionalDate(dto.updatedAt, 'updatedAt'),
  };
}

function mapAssessmentError(
  error: unknown,
  context: 'overview' | 'analysis' | 'notes' | 'comment',
) {
  if (error instanceof TeacherStudentListApiError) return error;
  if (!axios.isAxiosError(error)) {
    const fallback =
      context === 'notes'
        ? 'Không thể tải ghi chú học sinh. Vui lòng thử lại.'
        : context === 'analysis'
          ? 'Không thể tải phân tích bài tập. Vui lòng thử lại.'
          : context === 'comment'
            ? 'Không thể tạo nhận xét AI. Vui lòng thử lại.'
            : 'Không thể tải tổng quan học sinh. Vui lòng thử lại.';
    return new TeacherStudentListApiError(fallback);
  }
  const status = error.response?.status;
  const data = asRecord(error.response?.data);
  const title = typeof data?.title === 'string' && data.title ? data.title : undefined;
  const detail = typeof data?.detail === 'string' && data.detail ? data.detail : undefined;
  if (status === 401) {
    return new TeacherStudentListApiError('Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.', status);
  }
  if (status === 403) {
    return new TeacherStudentListApiError('Bạn không có quyền xem dữ liệu học sinh này.', status);
  }
  if (status === 404) {
    return new TeacherStudentListApiError('Không tìm thấy học viên hoặc bài tập trong lớp này.', status);
  }
  if (status === 409) {
    return new TeacherStudentListApiError(
      detail ?? title ?? 'Bài chưa được chấm hoặc học viên chưa có bài làm đã chấm.',
      status,
    );
  }
  if (status === 503) {
    return new TeacherStudentListApiError(
      detail ?? title ?? 'Dịch vụ nhận xét AI tạm thời không khả dụng.',
      status,
    );
  }
  const fallback =
    context === 'notes'
      ? 'Không thể tải ghi chú học sinh. Vui lòng thử lại.'
      : context === 'analysis'
        ? 'Không thể tải phân tích bài tập. Vui lòng thử lại.'
        : context === 'comment'
          ? 'Không thể tạo nhận xét AI. Vui lòng thử lại.'
          : 'Không thể tải tổng quan học sinh. Vui lòng thử lại.';
  return new TeacherStudentListApiError(detail ?? title ?? fallback, status);
}

export const studentAssessmentApi = {
  async getOverview(
    classId: string,
    studentId: string,
    from: string,
    to: string,
  ): Promise<StudentOverview> {
    const operationId = createOperationId('student-overview');
    logger.info('overview.started', { classId, studentId, from, to }, operationId);
    try {
      const response = await apiClient.get<StudentOverviewResponseDto>(
        classEndpoints.studentOverview(classId, studentId),
        { params: { from, to } },
      );
      const data = normalizeStudentOverview(response.data);
      logger.info('overview.succeeded', { classId, studentId, pointCount: data.points.length }, operationId);
      return data;
    } catch (error) {
      const mapped = mapAssessmentError(error, 'overview');
      logger.error('overview.failed', { classId, studentId, statusCode: mapped.status, error: mapped }, operationId);
      throw mapped;
    }
  },

  async getAssignmentAnalysis(
    classId: string,
    studentId: string,
    assignmentId: string,
  ): Promise<AssignmentAnalysis> {
    const operationId = createOperationId('student-analysis');
    logger.info('analysis.started', { classId, studentId, assignmentId }, operationId);
    try {
      const response = await apiClient.get<AssignmentAnalysisResponseDto>(
        classEndpoints.studentAssignmentAnalysis(classId, studentId, assignmentId),
      );
      const data = normalizeAssignmentAnalysis(response.data);
      logger.info('analysis.succeeded', { classId, studentId, assignmentId }, operationId);
      return data;
    } catch (error) {
      const mapped = mapAssessmentError(error, 'analysis');
      logger.error('analysis.failed', { classId, studentId, assignmentId, statusCode: mapped.status, error: mapped }, operationId);
      throw mapped;
    }
  },

  async listNotes(classId: string, studentId: string, q?: string): Promise<StudentClassNote[]> {
    const operationId = createOperationId('student-notes-list');
    logger.info('notes.list.started', { classId, studentId, hasQuery: Boolean(q?.trim()) }, operationId);
    try {
      const response = await apiClient.get<StudentClassNotesListResponseDto>(
        classEndpoints.studentNotes(classId, studentId),
        { params: { q: q?.trim() || undefined } },
      );
      const items = Array.isArray(response.data.items) ? response.data.items : [];
      const data = items.map(normalizeNote);
      logger.info('notes.list.succeeded', { classId, studentId, count: data.length }, operationId);
      return data;
    } catch (error) {
      const mapped = mapAssessmentError(error, 'notes');
      logger.error('notes.list.failed', { classId, studentId, statusCode: mapped.status, error: mapped }, operationId);
      throw mapped;
    }
  },

  async createNote(
    classId: string,
    studentId: string,
    input: UpsertStudentClassNoteInput,
  ): Promise<StudentClassNote> {
    const operationId = createOperationId('student-notes-create');
    try {
      const response = await apiClient.post<StudentClassNoteDto>(
        classEndpoints.studentNotes(classId, studentId),
        input,
      );
      const data = normalizeNote(response.data);
      logger.info('notes.create.succeeded', { classId, studentId, noteId: data.noteId }, operationId);
      return data;
    } catch (error) {
      const mapped = mapAssessmentError(error, 'notes');
      logger.error('notes.create.failed', { classId, studentId, statusCode: mapped.status, error: mapped }, operationId);
      throw mapped;
    }
  },

  async updateNote(
    classId: string,
    studentId: string,
    noteId: string,
    input: UpsertStudentClassNoteInput,
  ): Promise<StudentClassNote> {
    const operationId = createOperationId('student-notes-update');
    try {
      const response = await apiClient.put<StudentClassNoteDto>(
        classEndpoints.studentNote(classId, studentId, noteId),
        input,
      );
      const data = normalizeNote(response.data);
      logger.info('notes.update.succeeded', { classId, studentId, noteId }, operationId);
      return data;
    } catch (error) {
      const mapped = mapAssessmentError(error, 'notes');
      logger.error('notes.update.failed', { classId, studentId, noteId, statusCode: mapped.status, error: mapped }, operationId);
      throw mapped;
    }
  },

  async deleteNote(classId: string, studentId: string, noteId: string): Promise<void> {
    const operationId = createOperationId('student-notes-delete');
    try {
      await apiClient.delete(classEndpoints.studentNote(classId, studentId, noteId));
      logger.info('notes.delete.succeeded', { classId, studentId, noteId }, operationId);
    } catch (error) {
      const mapped = mapAssessmentError(error, 'notes');
      logger.error('notes.delete.failed', { classId, studentId, noteId, statusCode: mapped.status, error: mapped }, operationId);
      throw mapped;
    }
  },

  async generateComment(
    classId: string,
    studentId: string,
    from: string,
    to: string,
    force = true,
  ): Promise<GenerateAssessmentCommentResult> {
    const operationId = createOperationId('student-assessment-comment');
    logger.info('comment.started', { classId, studentId, from, to, force }, operationId);
    try {
      const response = await apiClient.post<GenerateAssessmentCommentResponseDto>(
        classEndpoints.studentAssessmentComment(classId, studentId),
        undefined,
        { params: { from, to, force } },
      );
      const data = normalizeGenerateCommentResult(response.data);
      logger.info(
        'comment.succeeded',
        { classId, studentId, generated: data.generated, reusedExisting: data.reusedExisting },
        operationId,
      );
      return data;
    } catch (error) {
      const mapped = mapAssessmentError(error, 'comment');
      logger.error('comment.failed', { classId, studentId, statusCode: mapped.status, error: mapped }, operationId);
      throw mapped;
    }
  },
};
