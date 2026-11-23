import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { confirmDialog } from '@/shared/components/ConfirmDialog'
import { Alert,Button,Spin,message } from 'antd'
import { useCallback,useEffect,useRef,useState } from 'react'
import { useAttemptGradeAutosave } from '../../hooks/useAttemptGradeAutosave'
import { useTeacherGrading } from '../../hooks/useTeacherGrading'
import { useTeacherGradingActions } from '../../hooks/useTeacherGradingActions'
import { mapTeacherGradingResponse } from '../../services/teacherGradingMapper'
import { mergeServerGradingStudent } from '../../utils/mergeGradingStudent'
import type { TeacherGradingStudent,TeacherGradingViewData } from '../../types/teacherGrading.types'
import { AssignmentGradingScreen } from './AssignmentGradingScreen'

interface AssignmentGradingContainerProps {
  assignmentId: string
  onBack: () => void
  onRestoreToEditor: () => void
  onUnpublishToEditor: (jobId: string, classId: string) => void
}

export function AssignmentGradingContainer({ assignmentId, onBack, onUnpublishToEditor }: AssignmentGradingContainerProps) {
  const actions=useTeacherGradingActions(assignmentId)
  const gradingQuery=useTeacherGrading(assignmentId)
  const [data, setData]=useState<TeacherGradingViewData|null>(null)
  const [selectedStudentId, setSelectedStudentId]=useState('')
  const [filter, setFilter]=useState<'all'|'needs_grading'>('all')
  const [search, setSearch]=useState('')
  const actionRef=useRef(false)
  const [gradingBusy, setGradingBusy]=useState(false)
  const appliedAiSnapshots=useRef(new Set<string>())
  const dataRef=useRef(data)
  dataRef.current=data

  const patchStudent=useCallback((studentId: string, updater: (student: TeacherGradingStudent) => TeacherGradingStudent) => {
    setData((current) => {
      if(!current) return current
      return {
        ...current,
        students: current.students.map((student) => student.studentId===studentId? updater(student):student),
      }
    })
  }, [])

  const onSnapshot=useCallback((studentId: string, next: TeacherGradingStudent) => patchStudent(studentId, () => next), [patchStudent])
  const onSaveState=useCallback((studentId: string, saveState: TeacherGradingStudent['saveState']) => patchStudent(studentId, student => ({ ...student, saveState })), [patchStudent])
  const { queuePersist, flushAttempt }=useAttemptGradeAutosave({
    assignmentId,
    onSnapshot,
    onState: onSaveState,
  })
  const queuePersistRef=useRef(queuePersist)
  queuePersistRef.current=queuePersist

  useEffect(() => {
    if(!gradingQuery.data) return
    const mapped=mapTeacherGradingResponse(gradingQuery.data)
    const toSave: TeacherGradingStudent[]=[]
    const current=dataRef.current
    const students=mapped.students.map(student => {
      const previous=current?.assignmentId===mapped.assignmentId? current.students.find(item => item.studentId===student.studentId):undefined
      const pending=Boolean(previous)&&['saving', 'error'].includes(previous?.saveState??'')
      if(!previous||!pending) return student
      // Same version: nothing changed on the server, keep the copy being edited.
      if(previous.version===student.version) return previous
      // The server moved on (AI result, refresh) while this edit was saving or failed: lay only the teacher's
      // edits over the new server copy and save them again on the new version.
      const merged=mergeServerGradingStudent(previous, student)
      if(merged.hasLocalEdits) toSave.push(merged.student)
      return merged.student
    })
    setData({ ...mapped, students })
    toSave.forEach(student => queuePersistRef.current(student))
    setSelectedStudentId((current) => current&&mapped.students.some((student) => student.studentId===current)
      ? current
      :mapped.students[0]?.studentId??'')
  }, [gradingQuery.data])

  useEffect(() => {
    if(!gradingQuery.data) return
    const mapped=mapTeacherGradingResponse(gradingQuery.data)
    for(const student of mapped.students) {
      const aiAnswers=student.answers.filter(answer => answer.gradingStatus==='AI_SUGGESTED'&&answer.aiSuggestedScore!=null)
      if(!aiAnswers.length) continue
      const signature=JSON.stringify([assignmentId, student.attemptId, student.version, aiAnswers.map(answer => [answer.questionId, answer.aiSuggestedScore, answer.aiFeedbackJson])])
      if(appliedAiSnapshots.current.has(signature)) continue
      // The server copy must never replace a teacher edit that is still waiting to be saved:
      // queuePersist overwrites the slot's pending payload, which would silently drop that edit.
      const local=dataRef.current?.students.find(item => item.studentId===student.studentId)
      if(local&&['saving', 'error'].includes(local.saveState??'')) continue
      appliedAiSnapshots.current.add(signature)
      queuePersist(student)
    }
  }, [assignmentId, gradingQuery.data, queuePersist])

  const students=data?.students??[]
  const selectedStudent=students.find((student) => student.studentId===selectedStudentId)??null
  const visibleStudents=students.filter((student) => {
    const matchesFilter=filter==='all'||student.status==='needs_grading'||student.status==='late'
    return matchesFilter&&student.name.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi'))
  })
  const selectedIndex=selectedStudent
    ? students.findIndex((student) => student.studentId===selectedStudent.studentId)
    :-1

  const updateStudent=(studentId: string, updater: (student: TeacherGradingStudent) => TeacherGradingStudent) => {
    setData((current) => {
      if(!current) return current
      const nextStudents=current.students.map((student) => student.studentId===studentId? { ...updater(student), saveState: 'saving' as const }:student)
      const updated=nextStudents.find((student) => student.studentId===studentId)
      if(updated) queuePersist(updated)
      return { ...current, students: nextStudents }
    })
  }

  const handlePublishGrades=async () => {
    if(actionRef.current) return
    await confirmDialog({
      type: 'primary', title: 'Công bố điểm',
      content: 'Lưu, xác nhận và hoàn tất các bài đã có đủ điểm, sau đó công bố cho học sinh. Bài còn thiếu điểm sẽ chưa được công bố.',
      confirmText: 'Công bố điểm',
      onConfirm: async () => {
        if(actionRef.current) return
        actionRef.current=true
        setGradingBusy(true)
        try {
          const current=dataRef.current
          if(!current) return
          const essays=current.questions.filter(question => question.type==='essay')
          for(const student of current.students) {
            if(!student.attemptId) continue
            const complete=essays.every(question => student.answers.find(answer => answer.questionId===question.questionId)?.score!=null)
            if(!complete) continue
            // "Graded" can come from AI scores that were saved automatically and never confirmed, so a student
            // is only skipped when every essay is already teacher-confirmed.
            const statusOf=(questionId: string) => student.answers.find(item => item.questionId===questionId)?.gradingStatus
            const hasUnreviewedAi=essays.some(question => ['AI_SUGGESTED', 'UNGRADED'].includes(statusOf(question.questionId)??''))
            if(student.status==='graded'&&!hasUnreviewedAi&&student.saveState!=='saving'&&student.saveState!=='error') continue
            const saved=await flushAttempt(student)
            if(!saved) throw new Error('Không lưu được bài chấm trước khi công bố.')
            for(const question of essays.filter(item => statusOf(item.questionId)!=='TEACHER_CONFIRMED')) {
              const answer=student.answers.find(item => item.questionId===question.questionId)!
              await actions.confirmQuestion(student.attemptId, question.questionId, {
                finalScore: answer.score!,
                feedbackComment: answer.comment,
                confirmErrorClassifications: Boolean(answer.confirmErrorClassifications),
                aiFeedbackJson: answer.draftAiFeedbackJson ?? answer.aiFeedbackJson ?? null,
              })
            }
            await actions.finalizeAttempt(student.attemptId)
          }
          const result=await actions.publishGrades(assignmentId)
          void message.success(`Đã công bố điểm ${result.publishedCount} bài.`)
          await gradingQuery.refetch()
        } catch(error) {
          void message.error(getApiErrorMessage(error, 'Chưa công bố được điểm. Hãy tải lại kết quả trước khi thử lại.'))
          await gradingQuery.refetch()
        } finally {
          actionRef.current=false
          setGradingBusy(false)
        }
      },
    })
  }

  if(gradingQuery.isLoading&&!data) {
    return (
      <main className="assignment-grading" style={{ display: 'grid', placeItems: 'center', minHeight: 360 }}>
        <Spin size="large" />
      </main>
    )
  }

  if(gradingQuery.isError||!data) {
    return (
      <main className="assignment-grading" style={{ padding: 24 }}>
        <Alert
          type="error"
          showIcon
          title="Không tải được trang chấm bài"
          description={getApiErrorMessage(gradingQuery.error, 'Không có dữ liệu.')}
          action={<Button onClick={() => void gradingQuery.refetch()}>Thử lại</Button>}
        />
      </main>
    )
  }

  return <AssignmentGradingScreen
    gradingBusy={gradingBusy}
    onPublishGrades={() => { void handlePublishGrades() }}
    data={data}
    isSoftDeleted={false}
    selectedStudent={selectedStudent}
    visibleStudents={visibleStudents}
    filter={filter}
    search={search}
    onBack={onBack}
    onSearchChange={setSearch}
    onFilterChange={setFilter}
    onSelectStudent={setSelectedStudentId}
    onNavigateStudent={(direction) => {
      const target=students[selectedIndex+direction]
      if(target) setSelectedStudentId(target.studentId)
    }}
    onAnswerChange={(questionId, changes) => {
      if(!selectedStudent||actionRef.current) return
      const update='aiSuggestedScore' in changes? patchStudent:('score' in changes||'comment' in changes? updateStudent:patchStudent)
      update(selectedStudent.studentId, (student) => ({
        ...student,
        answers: student.answers.map((answer) => answer.questionId===questionId? {
          ...answer, ...changes,
          // Only a score typed by the teacher makes an answer manually graded; a comment alone keeps the
          // AI suggestion (and a confirmed grade) as it is.
          ...('score' in changes&&!('aiSuggestedScore' in changes)
            ? { gradingStatus: 'UNGRADED', gradedBy: 'TEACHER_MANUAL' }:{}),
        }:answer),
      }))
      if('aiSuggestedScore' in changes) void gradingQuery.refetch()
    }}
    onGeneralCommentChange={(generalComment) => {
      if(!selectedStudent||actionRef.current) return
      updateStudent(selectedStudent.studentId, (student) => ({ ...student, generalComment }))
    }}
    onUnpublish={() => {
      void confirmDialog({
        type: 'primary',
        title: 'Chỉnh sửa lại đề',
        content: 'Đề sẽ bị ẩn khỏi học sinh và mở lại trang soạn thảo. Không thể làm việc này nếu đã có học sinh làm bài.',
        confirmText: 'Chỉnh sửa lại đề',
        onConfirm: async () => {
          try {
            const result=await actions.unpublish(assignmentId)
            void message.success('Đã kéo đề về bản nháp.')
            onUnpublishToEditor(result.jobId, result.classId)
          } catch(unpublishError) {
            void message.error(getApiErrorMessage(unpublishError, 'Không chỉnh sửa lại đề được.'))
          }
        },
      })
    }}
    hasPrevious={selectedIndex>0}
    hasNext={selectedIndex>=0&&selectedIndex<students.length-1}
    onRefreshData={(silent) => { if(!silent) void gradingQuery.refetch(); else void gradingQuery.refetch() }}
  />
}
