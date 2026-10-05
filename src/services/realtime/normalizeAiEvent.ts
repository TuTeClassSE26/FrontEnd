const id = (value: unknown) => value == null ? undefined : String(value).trim().toLowerCase() || undefined

export function normalizeAiEvent(payload: unknown) {
  const outer = (payload ?? {}) as Record<string, any>
  const data = outer.data ?? outer.Data ?? outer.notification?.data ?? outer.Notification?.Data ?? outer
  const read = (...keys: string[]) => {
    for (const object of [data, outer]) {
      for (const key of keys) if (object?.[key] != null) return object[key]
    }
    return undefined
  }
  const count = (...keys: string[]) => {
    const value = read(...keys)
    return value != null && Number.isFinite(Number(value)) ? Number(value) : undefined
  }
  return {
    ...outer,
    ...data,
    eventId: id(read('eventId', 'EventId', 'event_id')),
    assignmentId: id(read('assignmentId', 'AssignmentId', 'assignment_id', 'assignmentID', 'AssignmentID', 'entityId', 'EntityId')),
    jobId: id(read('jobId', 'JobId', 'job_id')),
    batchJobId: id(read('batchJobId', 'BatchJobId', 'batch_job_id')),
    submissionId: id(read('submissionId', 'SubmissionId', 'submission_id')),
    attemptId: id(read('attemptId', 'AttemptId', 'attempt_id')),
    questionId: id(read('questionId', 'QuestionId', 'question_id')),
    status: String(read('status', 'Status') ?? '').trim().toUpperCase(),
    type: String(read('type', 'Type', 'eventType', 'event_type') ?? '').toUpperCase(),
    completedCount: count('completedCount', 'CompletedCount', 'completed_count'),
    totalCount: count('totalCount', 'TotalCount', 'total_count'),
    errorMessage: read('errorMessage', 'ErrorMessage', 'error_message', 'message'),
    errorCode: read('errorCode', 'ErrorCode', 'error_code'),
  }
}
