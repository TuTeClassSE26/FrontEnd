/**
 * Wire types of the Backend learning-path API (BackEnd/docs/LEARNING_PATH.md §8).
 * Mirrors TuteClass.Application/Services/LearningPaths/Models/LearningPathModels.cs.
 */

export type LearningPathStatus = 'DRAFT' | 'PUBLISHED' | 'COMPLETED' | 'ARCHIVED'
export type LearningPathGoal = 'AUTO' | 'REINFORCE' | 'ADVANCE'
export type LearnerTier = 'WEAK' | 'AVERAGE' | 'STRONG' | 'INSUFFICIENT_DATA'
export type StageStrategy = 'REMEDIATE' | 'CONSOLIDATE' | 'EXTEND' | 'FINAL_TEST' | 'PRE_TEST'
export type ActivityKind = 'FLASHCARD' | 'MATCHING' | 'QUIZ' | 'CHECKPOINT' | 'FINAL_TEST' | 'PRE_TEST'
export type ActivityStatus = 'LOCKED' | 'AVAILABLE' | 'COMPLETED' | 'SKIPPED'
export type ContentSource = 'CURRICULUM' | 'BANK' | 'AI' | 'BANK_AI' | 'TEACHER' | 'KNOWLEDGE_CARD'
export type CognitiveLevelName = 'Recognize' | 'Understand' | 'Apply' | 'ApplyHigh'

export interface LessonSuggestion {
  lessonNodeId: string
  name: string
  chapterName: string | null
  percent: number | null
  questionCount: number
  recognizePercent: number | null
  understandPercent: number | null
  applyPercent: number | null
  strategy: StageStrategy
  strategyLabel: string
  reason: string
  /** Series of the lesson node, so the wizard can open on the book that holds the weak lessons. */
  textbookSeriesId?: string | null
}

export interface LearningPathSuggestion {
  studentId: string
  subjectId: string
  gradeLevel: string
  learnerTier: LearnerTier
  learnerTierLabel: string
  averageScoreOn10: number | null
  gradedAssignmentCount: number
  lessons: LessonSuggestion[]
}

export interface LearningPathSummary {
  learningPathId: string
  classId: string
  studentId: string
  title: string
  status: LearningPathStatus
  goal: LearningPathGoal
  learnerTier: LearnerTier
  learnerTierLabel: string
  startDate: string
  endDate: string | null
  weeks: number
  weekdays: number[]
  sessionMinutes: number
  completedActivities: number
  totalActivities: number
  progressPercent: number
  earnedXp: number
  aiEnriched: boolean
  hasPreTest: boolean
  /** Advanced path: pre-test and final test use the harder blueprint (10/30/60). */
  advancedTests?: boolean
  createdAt: string
  publishedAt: string | null
}

/** One row of GET /api/learning-paths (teacher management page). */
export interface LearningPathTracking {
  summary: LearningPathSummary
  className: string
  studentName: string
  studentAvatarUrl: string | null
  completedStages: number
  totalStages: number
  currentStageTitle: string | null
  currentActivityId: string | null
  currentActivityTitle: string | null
  currentActivityKind: ActivityKind | null
  currentSessionDate: string | null
  /** Activities of sessions scheduled up to today. */
  expectedActivities: number
  behindActivities: number
  failedCheckpoints: number
  averageScorePercent: number | null
  lastActivityAt: string | null
  needsAttention: boolean
}

export interface TeacherLearningPathFilters {
  classId?: string
  status?: LearningPathStatus
}

// ── Activity content (teacher sees answers; student sees them only after finishing) ──

export interface FlashcardCard {
  id: string
  knowledgeNodeId: string | null
  front: string
  back: string
  example?: string | null
  commonMistake?: string | null
  hint?: string | null
  /** Part of `back` hidden in the fill-in-the-blank game; absent = the whole back. */
  keyword?: string | null
  /** Knowledge card the item was copied from. */
  sourceCardId?: string | null
}

export interface QuizOptionView {
  id: string
  content: string
  /** Present for the teacher and once the activity is finished. */
  isCorrect?: boolean
}

export interface QuizQuestionView {
  id: string
  type: 'MCQ' | 'TRUE_FALSE' | string
  level: CognitiveLevelName
  content: string
  options: QuizOptionView[]
  hints: string[]
  source?: string | null
  explanation?: string | null
  /** Teacher only: short answer used by the matching game instead of the correct option. */
  matchText?: string | null
}

export interface MatchingPairView {
  leftId: string
  rightId: string
  left: string
  right: string
  /** Teacher only. */
  knowledgeNodeId?: string | null
  /** Teacher only: knowledge card the pair was copied from. */
  sourceCardId?: string | null
}

/** One flashcard as the teacher saves it (PUT activities/{id}/flashcards). */
export interface FlashcardPayload {
  knowledgeNodeId: string | null
  front: string
  back: string
  example?: string | null
  commonMistake?: string | null
  hint?: string | null
  keyword?: string | null
  sourceCardId?: string | null
}

/** One matching pair as the teacher saves it (PUT activities/{id}/matching). */
export interface MatchingPairPayload {
  knowledgeNodeId: string | null
  left: string
  right: string
  sourceCardId?: string | null
}

export interface MatchingSideItem {
  id: string
  text: string
  /** Matching round (1-based, at most 6 pairs each); the API shuffles the right column inside a round. */
  round?: number
}

/** Union of every content shape the API returns; read the field that matches the kind. */
export interface ActivityContent {
  cards?: FlashcardCard[]
  questions?: QuizQuestionView[]
  pairs?: MatchingPairView[]
  left?: MatchingSideItem[]
  right?: MatchingSideItem[]
}

export interface LearningActivity {
  activityId: string
  orderIndex: number
  kind: ActivityKind
  title: string
  instructions: string | null
  targetLevel: CognitiveLevelName | null
  estimatedMinutes: number
  requestedItemCount: number
  missingItemCount: number
  passThresholdPercent: number
  maxAttempts: number
  hintsAllowed: number
  canTestOut: boolean
  /** Hard Vận dụng set of an advanced lesson: kept when the student tests out of the practice. */
  isChallenge?: boolean
  xpReward: number
  contentSource: ContentSource
  status: ActivityStatus
  attemptCount: number
  bestScorePercent: number | null
  lastScorePercent: number | null
  passed: boolean | null
  completedAt: string | null
  content: ActivityContent
}

export interface LearningSession {
  sessionId: string
  orderIndex: number
  weekIndex: number
  scheduledDate: string
  minutes: number
  title: string
  goal: string | null
  activities: LearningActivity[]
}

export interface LearningStage {
  stageId: string
  orderIndex: number
  curriculumNodeId: string | null
  title: string
  chapterName: string | null
  strategy: StageStrategy
  strategyLabel: string
  baselinePercent: number | null
  baselineQuestionCount: number
  strategyReason: string | null
  preTestPercent: number | null
  preTestQuestionCount: number
  adjustedByPreTest: boolean
  remedialCount: number
  sessions: LearningSession[]
}

export interface LearningPathDetail {
  summary: LearningPathSummary
  description: string | null
  rationale: string | null
  stages: LearningStage[]
}

export interface CreateLearningPathPayload {
  title?: string | null
  description?: string | null
  nodeIds: string[]
  goal?: LearningPathGoal
  startDate: string
  weeks: number
  weekdays: number[]
  sessionMinutes: number
  includePreTest?: boolean
}

export interface UpdateActivityPayload {
  title?: string | null
  instructions?: string | null
  passThresholdPercent?: number | null
  maxAttempts?: number | null
  hintsAllowed?: number | null
  estimatedMinutes?: number | null
  /** Question activities only: new size (≥ questions it holds). */
  requestedItemCount?: number | null
}

export interface AiFillResult {
  activitiesUpdated: number
  itemsAdded: number
  itemsRejected: number
  path: LearningPathDetail
}

// ── Question bank (teacher) ──

export interface BankQuestionPick {
  bankQuestionId: string
  knowledgeNodeId: string
  knowledgeName: string | null
  level: CognitiveLevelName
  type: 'MCQ' | 'TRUE_FALSE' | string
  content: string
  options: { id: string; content: string; isCorrect: boolean }[]
  inActivity: boolean
  usedElsewhereInPath: boolean
  seenByStudent: boolean
  /** From the shared bank ("Kho chung") rather than the teacher's own assignments. */
  isShared?: boolean
}

export interface ActivityBank {
  activityId: string
  requestedItemCount: number
  missingItemCount: number
  /** Questions per level the activity should hold. */
  wanted: Partial<Record<CognitiveLevelName, number>>
  current: Partial<Record<CognitiveLevelName, number>>
  questions: BankQuestionPick[]
}

export interface BankFillResult {
  activitiesUpdated: number
  itemsAdded: number
  stillMissing: number
  path: LearningPathDetail
}

/** POST /publish: what publishing filled in, and what still went out short. */
export interface PublishResult {
  path: LearningPathDetail
  cardActivitiesRefreshed: number
  questionsFromBank: number
  questionsFromAi: number
  /** Why AI could not (fully) fill the gaps. */
  aiNote: string | null
  /** One line per activity that went out with fewer questions than planned. */
  warnings: string[]
  /** Titles of activities removed because they had no content at all. */
  droppedActivities: string[]
}

export interface CardRefreshResult {
  activitiesUpdated: number
  path: LearningPathDetail
}

// ── Knowledge cards (teacher) ──

export interface KnowledgeCard {
  cardId: string
  knowledgeNodeId: string
  term: string
  definition: string
  matchText: string | null
  blankKeyword: string | null
  example: string | null
  commonMistake: string | null
  hint: string | null
  source: 'TEACHER' | 'AI'
  isApproved: boolean
  createdAt: string
  updatedAt: string | null
  /** Card of the shared bank ("Kho chung"): every teacher uses it, nobody edits it. */
  isShared?: boolean
}

export interface KnowledgeCardNode {
  knowledgeNodeId: string
  name: string
  requirement: string | null
  cards: KnowledgeCard[]
}

export interface KnowledgeCardLesson {
  lessonNodeId: string
  lessonName: string
  chapterName: string | null
  knowledge: KnowledgeCardNode[]
}

export interface KnowledgeCardPayload {
  knowledgeNodeId: string
  term: string
  definition: string
  matchText?: string | null
  blankKeyword?: string | null
  example?: string | null
  commonMistake?: string | null
  hint?: string | null
  isApproved?: boolean
}

export interface KnowledgeCardDraftResult {
  created: number
  lesson: KnowledgeCardLesson
}

export interface SubmitActivityPayload {
  answers?: { questionId: string; selectedOptionIds?: string[]; statements?: Record<string, boolean> }[]
  matches?: { leftId: string; rightId: string }[]
  knownCardIds?: string[]
}

/** Instant feedback for one answered item of a QUIZ / MATCHING activity (`/check`, records nothing). */
export interface CheckedItem {
  itemId: string
  correct: boolean
  correctOptionIds: string[]
  correctStatements: Record<string, boolean> | null
  correctRightId: string | null
  explanation: string | null
}

export interface SubmitActivityResult {
  activityId: string
  scorePercent: number
  passed: boolean | null
  status: ActivityStatus
  attemptCount: number
  attemptsLeft: number
  items: { itemId: string; correct: boolean; earned: number }[]
  nextActivityId: string | null
  pathStatus: LearningPathStatus
  revealedContent: ActivityContent | null
  planChanges: string[]
  /** Redo of a finished task (or of a finished path): graded, but progress and the teacher's report do not change. */
  isPractice?: boolean
}

export interface FlashcardReviewItem {
  cardId: string
  activityId: string
  knowledgeNodeId: string | null
  front: string
  back: string
  example: string | null
  commonMistake: string | null
  hint: string | null
  box: number
  dueDate: string
  reviewCount: number
}

export interface FlashcardReviewQueue {
  learningPathId: string
  today: string
  dueCount: number
  totalCards: number
  cardsPerBox: Record<string, number>
  due: FlashcardReviewItem[]
}

export interface FlashcardReviewResult {
  cardId: string
  box: number
  dueDate: string
  reviewCount: number
  remainingDue: number
}

export interface StageImprovement {
  stageId: string
  title: string
  strategy: StageStrategy
  baselinePercent: number | null
  baselineQuestionCount: number
  preTestPercent: number | null
  preTestQuestionCount: number
  checkpointBestPercent: number | null
  finalTestPercent: number | null
  finalTestQuestionCount: number
  deltaFromBaseline: number | null
  deltaFromPreTest: number | null
  adjustedByPreTest: boolean
  remedialCount: number
}

export interface LearningPathReport {
  learningPathId: string
  status: LearningPathStatus
  progressPercent: number
  preTestPercent: number | null
  finalTestPercent: number | null
  deltaFromPreTest: number | null
  comparableDifficulty: boolean
  note: string
  stages: StageImprovement[]
}

/** A path saved to the teacher's library ("Kho lộ trình mẫu"): content only, no student, dates or progress. */
export interface LearningPathTemplate {
  templateId: string
  subjectId: string
  name: string
  description: string | null
  goal: LearningPathGoal
  weeks: number
  weekdays: number[]
  sessionMinutes: number
  hasPreTest: boolean
  advancedTests: boolean
  stageCount: number
  sessionCount: number
  activityCount: number
  stageTitles: string[]
  sourceLearningPathId: string | null
  createdAt: string
  gradeLevel: string
}

export interface SaveTemplatePayload {
  name?: string | null
  description?: string | null
}

export interface ApplyTemplatePayload {
  startDate: string
  /** Empty / missing = the weekdays the template was saved with. */
  weekdays?: number[]
  title?: string | null
}
