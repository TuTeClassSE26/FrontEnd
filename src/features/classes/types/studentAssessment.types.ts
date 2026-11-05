export const academicLevels = ['Excellent', 'Good', 'Fair', 'Average', 'Weak'] as const;
export type AcademicLevel = (typeof academicLevels)[number];

export const scoreTrends = ['Up', 'Down', 'Stable', 'Insufficient'] as const;
export type ScoreTrend = (typeof scoreTrends)[number];

export const thinkingLevels = ['Remember', 'Understand', 'Apply'] as const;
export type ThinkingLevel = (typeof thinkingLevels)[number];

export const attentionReasons = ['LowAcademic', 'FrequentAbsence'] as const;
export type AttentionReason = (typeof attentionReasons)[number];

export interface TopicRateDto {
  readonly topicName?: string;
  readonly correctRate?: number | null;
}

export interface ThinkingLevelDto {
  readonly level?: string;
  readonly correctRate?: number | null;
}

export interface OverviewPointDto {
  readonly assignmentId?: string;
  readonly title?: string;
  readonly gradedAt?: string;
  readonly score?: number;
}

export interface AssessmentCommentOutputDto {
  readonly nhanXetChung?: string;
  readonly mon?: string;
  readonly diemManh?: unknown;
  readonly canCaiThien?: unknown;
}

export interface OverviewSavedCommentDto {
  readonly inputHash?: string;
  readonly generatedAt?: string;
  readonly output?: AssessmentCommentOutputDto | null;
}

export interface StudentOverviewResponseDto {
  readonly averageScore?: number | null;
  readonly academicLevel?: string | null;
  readonly trend?: string;
  readonly scoreDelta?: number | null;
  readonly strengths?: readonly TopicRateDto[];
  readonly weaknesses?: readonly TopicRateDto[];
  readonly points?: readonly OverviewPointDto[];
  readonly aiInputHash?: string;
  readonly savedComment?: OverviewSavedCommentDto | null;
}

export interface GenerateAssessmentCommentResponseDto {
  readonly generated?: boolean;
  readonly reusedExisting?: boolean;
  readonly inputHash?: string;
  readonly generatedAt?: string;
  readonly output?: AssessmentCommentOutputDto | null;
}

export interface AssignmentAnalysisResponseDto {
  readonly assignmentId?: string;
  readonly title?: string;
  readonly gradedAt?: string;
  readonly score?: number;
  readonly trend?: string;
  readonly scoreDelta?: number | null;
  readonly topics?: readonly TopicRateDto[];
  readonly thinkingLevels?: readonly ThinkingLevelDto[];
  readonly teacherComment?: string | null;
}

export interface StudentClassNoteDto {
  readonly noteId?: string;
  readonly classId?: string;
  readonly studentId?: string;
  readonly title?: string;
  readonly content?: string;
  readonly createdAt?: string;
  readonly updatedAt?: string | null;
}

export interface StudentClassNotesListResponseDto {
  readonly items?: readonly StudentClassNoteDto[];
}

export interface TopicRate {
  topicName: string;
  correctRate: number | null;
}

export interface OverviewPoint {
  assignmentId: string;
  title: string;
  gradedAt: string;
  score: number;
}

export interface AssessmentCommentOutput {
  nhanXetChung: string | null;
}

export interface OverviewSavedComment {
  inputHash: string;
  generatedAt: string;
  output: AssessmentCommentOutput;
}

export interface StudentOverview {
  averageScore: number | null;
  academicLevel: AcademicLevel | null;
  trend: ScoreTrend;
  scoreDelta: number | null;
  strengths: TopicRate[];
  weaknesses: TopicRate[];
  points: OverviewPoint[];
  aiInputHash: string;
  savedComment: OverviewSavedComment | null;
}

export interface GenerateAssessmentCommentResult {
  generated: boolean;
  reusedExisting: boolean;
  inputHash: string;
  generatedAt: string;
  output: AssessmentCommentOutput;
}

export interface AssignmentAnalysis {
  assignmentId: string;
  title: string;
  gradedAt: string;
  score: number;
  trend: ScoreTrend;
  scoreDelta: number | null;
  topics: TopicRate[];
  thinkingLevels: { level: ThinkingLevel; correctRate: number | null }[];
  teacherComment: string | null;
}

export interface StudentClassNote {
  noteId: string;
  classId: string;
  studentId: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string | null;
}

export interface UpsertStudentClassNoteInput {
  title: string;
  content: string;
}
