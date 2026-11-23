import type { TeacherGradingAnswer, TeacherGradingStudent } from '../types/teacherGrading.types'

const isTeacherEdit = (answer: TeacherGradingAnswer) =>
  answer.gradedBy === 'TEACHER_MANUAL' && answer.gradingStatus !== 'TEACHER_CONFIRMED'

export interface MergedGradingStudent {
  student: TeacherGradingStudent
  /** True when the teacher's unsaved edits were laid over the server copy and still have to be saved. */
  hasLocalEdits: boolean
}

/**
 * Lays the teacher's unsaved edits over the fresh server copy, answer by answer.
 * Everything the teacher did not touch (AI results, other answers, deleted questions) comes from the server,
 * so a failed or interrupted save can neither overwrite newer server data nor leave the student stuck on a stale copy.
 */
export function mergeServerGradingStudent(local: TeacherGradingStudent, server: TeacherGradingStudent): MergedGradingStudent {
  let hasLocalEdits = false
  const answers = server.answers.map(serverAnswer => {
    const localAnswer = local.answers.find(item => item.questionId === serverAnswer.questionId)
    if (!localAnswer) return serverAnswer
    let merged = serverAnswer
    // Only a score the teacher typed by hand counts as theirs; an AI score on the server side always wins.
    if (isTeacherEdit(localAnswer) && (localAnswer.score !== serverAnswer.score || serverAnswer.gradedBy !== 'TEACHER_MANUAL')) {
      hasLocalEdits = true
      merged = { ...merged, score: localAnswer.score, gradingStatus: 'UNGRADED', gradedBy: 'TEACHER_MANUAL' }
    }
    if ((localAnswer.comment ?? '') !== (serverAnswer.comment ?? '')) {
      hasLocalEdits = true
      merged = { ...merged, comment: localAnswer.comment }
    }
    return merged
  })
  const generalCommentEdited = local.generalComment !== server.generalComment
  if (generalCommentEdited) hasLocalEdits = true
  return {
    hasLocalEdits,
    student: {
      ...server,
      answers,
      generalComment: generalCommentEdited ? local.generalComment : server.generalComment,
      saveState: hasLocalEdits ? 'saving' : server.saveState,
    },
  }
}
