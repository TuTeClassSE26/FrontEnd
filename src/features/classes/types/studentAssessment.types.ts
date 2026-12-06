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
  readonly targetRef?: string | null;
  readonly dimension?: string | null;
  readonly assessmentId?: string | null;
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

export const insightScopes = [
  'OVERVIEW',
  'KNOWLEDGE',
  'HIGHLIGHTS',
] as const;
export type InsightScope = (typeof insightScopes)[number];

export const insightStatuses = [
  'NOT_GENERATED',
  'GENERATING',
  'READY',
  'STALE',
  'FAILED',
  'INSUFFICIENT_DATA',
  'SAFE_FALLBACK',
  'INSUFFICIENT_EVIDENCE', // legacy alias from older API payloads
] as const;
export type InsightStatus = (typeof insightStatuses)[number];

export interface InsightRecommendationDto {
  readonly targetRef?: string;
  readonly text?: string;
}

export interface InsightItemDto {
  readonly insightId?: string;
  readonly assessmentRef?: string | null;
  readonly type?: string;
  readonly interpretation?: string;
  readonly explanation?: string | null;
  readonly evidenceIds?: readonly string[];
  readonly recommendation?: string | InsightRecommendationDto | null;
  readonly limitations?: readonly string[];
  readonly strengthNarrative?: string | null;
  readonly weaknessNarrative?: string | null;
}

export interface StructuredInsightsResponseDto {
  readonly scope?: string | number;
  readonly targetRef?: string | null;
  readonly status?: string | number;
  readonly inputHash?: string;
  readonly generatedAt?: string | null;
  readonly schemaVersion?: string;
  readonly policyVersion?: string;
  readonly generationConfigVersion?: string;
  readonly insights?: readonly InsightItemDto[];
  readonly fallbackReason?: string | null;
}

export interface InsightRecommendation {
  targetRef: string;
  text: string;
}

export interface InsightItem {
  insightId: string;
  assessmentRef: string | null;
  type: string;
  interpretation: string;
  explanation: string | null;
  evidenceIds: string[];
  recommendation: InsightRecommendation | null;
  limitations: string[];
  strengthNarrative: string | null;
  weaknessNarrative: string | null;
}

export interface StructuredInsightsResult {
  scope: InsightScope;
  targetRef: string | null;
  status: InsightStatus;
  inputHash: string;
  generatedAt: string | null;
  insights: InsightItem[];
  fallbackReason: string | null;
}

export interface StudentReviewResponseDto {
  readonly changed?: boolean;
  readonly overview?: StructuredInsightsResponseDto | null;
  readonly highlights?: StructuredInsightsResponseDto | null;
}

/** Result of the single "Nhận xét" button (overview + strengths/weaknesses). */
export interface StudentReviewResult {
  /** false: no new data since the saved review, nothing was regenerated. */
  changed: boolean;
  overview: StructuredInsightsResult | null;
  highlights: StructuredInsightsResult | null;
}

/** Result of the class-wide "Nhận xét cả lớp" button. */
export interface ClassReviewResult {
  totalStudents: number;
  /** Students queued for a new review (data changed or no review yet). 0 = nothing new. */
  queuedStudents: number;
  /** Active students without graded work, who cannot be reviewed yet. */
  noDataStudents: number;
  /** A class review is already running in the background. */
  alreadyRunning: boolean;
}

export interface GenerateInsightsParams {
  scope?: InsightScope;
  targetRef?: string;
  from?: string;
  to?: string;
  force?: boolean;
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
  readonly savedInsights?: StructuredInsightsResponseDto | null;
  readonly savedHighlightInsights?: StructuredInsightsResponseDto | null;
  readonly highlightInputHash?: string | null;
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
  targetRef?: string | null;
  dimension?: string | null;
  assessmentId?: string | null;
}

export interface OverviewPoint {
  assignmentId: string;
  title: string;
  gradedAt: string;
  score: number;
}

export interface AssessmentCommentOutput {
  nhanXetChung: string | null;
  /** Optional structured fields; only populated when the saved comment carries them. */
  diemManh?: string[];
  canCaiThien?: string[];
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
  savedInsights: StructuredInsightsResult | null;
  savedHighlightInsights: StructuredInsightsResult | null;
  highlightInputHash: string | null;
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
