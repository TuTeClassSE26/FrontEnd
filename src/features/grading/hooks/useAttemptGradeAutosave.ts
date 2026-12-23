import { useMutation } from '@tanstack/react-query'
import { useCallback, useRef } from 'react'
import { teacherGradingApi } from '../api/teacherGrading.api'
import { applyGradeSnapshot } from '../services/teacherGradingMapper'
import type { TeacherAttemptGradeResultResponse, TeacherGradingStudent } from '../types/teacherGrading.types'

interface Slot {
  timer: number|null
  inFlight: boolean
  queued: TeacherGradingStudent|null
  savedVersions: Map<string, string>
  lastResult: TeacherAttemptGradeResultResponse|null
}

interface UseAttemptGradeAutosaveOptions {
  assignmentId: string
  onSnapshot: (studentId: string, next: TeacherGradingStudent) => void
  onState: (studentId: string, saveState: TeacherGradingStudent['saveState']) => void
}

export function useAttemptGradeAutosave({ assignmentId, onSnapshot, onState }: UseAttemptGradeAutosaveOptions) {
  const { mutateAsync: saveGrades }=useMutation({ mutationFn: (input: Parameters<typeof teacherGradingApi.saveAttemptGrades>) => teacherGradingApi.saveAttemptGrades(...input) })
  const slotsRef=useRef(new Map<string, Slot>())

  const getSlot=(attemptId: string) => {
    const existing=slotsRef.current.get(attemptId)
    if(existing) return existing
    const created: Slot={ timer: null, inFlight: false, queued: null, savedVersions: new Map(), lastResult: null }
    slotsRef.current.set(attemptId, created)
    return created
  }

  const persist=useCallback(async (student: TeacherGradingStudent) => {
    if(!student.attemptId) return null
    const result=await saveGrades([assignmentId, student.attemptId, {
      generalComment: student.generalComment,
      expectedVersion: student.version,
      questionGrades: student.answers.map((answer) => ({
        questionId: answer.questionId,
        score: answer.score,
        comment: answer.comment,
        gradingStatus: answer.gradingStatus==='AI_SUGGESTED'? 'UNGRADED':answer.gradingStatus,
        gradedBy: answer.gradingStatus==='AI_SUGGESTED'? 'AI':answer.gradedBy,
      })),
    }])
    return result
  }, [assignmentId, saveGrades])

  const flushAttempt=useCallback(async (student: TeacherGradingStudent): Promise<TeacherAttemptGradeResultResponse|null> => {
    if(!student.attemptId) return null
    const slot=getSlot(student.attemptId)
    if(slot.timer) {
      window.clearTimeout(slot.timer)
      slot.timer=null
    }
    slot.queued=student

    while(slot.queued||slot.inFlight) {
      if(slot.inFlight) {
        await new Promise((resolve) => window.setTimeout(resolve, 40))
        continue
      }
      const payload=slot.queued
      if(!payload) break
      slot.queued=null
      slot.inFlight=true
      onState(payload.studentId, 'saving')
      try {
        // Polling and React state may still contain a version superseded by our
        // own save. Only rebase known local saves; external changes must conflict.
        const version=payload.version? slot.savedVersions.get(payload.version)??payload.version:payload.version
        const result=await persist({ ...payload, version })
        const queuedAfter=slot.queued as TeacherGradingStudent|null
        if(result) {
          slot.lastResult=result
          if(result.version&&payload.version) {
            for(const [oldVersion, savedVersion] of slot.savedVersions) {
              if(savedVersion===version) slot.savedVersions.set(oldVersion, result.version)
            }
            slot.savedVersions.set(payload.version, result.version)
            if(version) slot.savedVersions.set(version, result.version)
          }
          if(queuedAfter) {
            slot.queued={ ...queuedAfter, version: result.version??queuedAfter.version }
          } else {
            onSnapshot(payload.studentId, applyGradeSnapshot(payload, result))
          }
          slot.inFlight=false
          if(!slot.queued) return result
        } else {
          slot.inFlight=false
          return null
        }
      } catch(error) {
        slot.queued??=payload
        slot.inFlight=false
        onState(payload.studentId, 'error')
        throw error
      }
    }

    // Another caller flushed the payload we queued while we waited: its result is ours too.
    return slot.lastResult
  }, [onSnapshot, onState, persist])

  const queuePersist=useCallback((student: TeacherGradingStudent) => {
    if(!student.attemptId) return
    const slot=getSlot(student.attemptId)
    slot.queued=student
    if(slot.timer) window.clearTimeout(slot.timer)
    slot.timer=window.setTimeout(() => {
      slot.timer=null
      void flushAttempt(student).catch(() => undefined)
    }, 400)
  }, [flushAttempt])

  return { queuePersist, flushAttempt }
}
