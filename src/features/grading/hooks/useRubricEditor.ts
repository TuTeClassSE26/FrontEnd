import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { QueryClientContext,useQuery } from '@tanstack/react-query'
import { message } from 'antd'
import { useContext,useEffect,useRef,useState } from 'react'
import { getBatchJobStatusApi } from '../api/essayGrading.api'
import { teacherReferenceApi } from '../api/teacherReference.api'
import { startRegradePolling } from '../services/regradePolling'
import { isRubricReconciled,persistedRubricId,withRubricSource } from '../services/rubricProvenance'
import { getRubricReferenceDraft,setRubricReferenceDraft } from '../services/rubricReferenceDrafts'
import { prepareRubricTeacherReference } from '../services/rubricTeacherReference'
import type { Rubric,RubricMethod,RubricStep } from '../types/essayGrading.types'
import type { RubricEditorProps } from '../types/rubricEditor.types'
import { normalizeRubricPayload } from '../utils/normalizeRubricPayload'
import { answerFiles,answerText,cleanMethodName,getRubricCacheKey,isValidPersistedUuid,normalizeSteps } from '../utils/rubricEditor'
import { teacherGradingQueryKeys } from './teacherGradingQueryKeys'
import { useRubricReferenceFiles } from './useRubricReferenceFiles'
import { useRubricRequests } from './useRubricRequests'
import { createLogger } from '@/services/logger'

const logger = createLogger('RubricEditor')

export function useRubricEditor({
  assignmentId='',
  questionId='',
  questionContent,
  maxScore,
  sessionInfo,
  initialRubric,
  onRubricChange,
  onFinalAnswerChange,
  onStartEdit,
  onGenerationStateChange,
  onAiRubricApplied,
  isReadOnly=false,
  finalAnswerLabel='Đáp án chuẩn',
  teacherReferenceContext,
  prepareTeacherReferenceContext,
}: RubricEditorProps) {
  const requests=useRubricRequests()
  const isPersisted=isValidPersistedUuid(assignmentId)
  const [isEditing, setIsEditing]=useState(!isReadOnly)

  useEffect(() => {
    setIsEditing(!isReadOnly)
  }, [isReadOnly])

  const startEditingMode=() => {
    setIsEditing(true)
    onStartEdit?.()
  }

  // Multi-method State
  const [methods, setMethods]=useState<RubricMethod[]>(() => {
    const norm=initialRubric? normalizeRubricPayload(initialRubric):null
    if(norm?.methods?.length) {
      return norm.methods.map((m) => ({
        ...m,
        methodName: cleanMethodName(m.methodName),
        steps: normalizeSteps(m.steps, maxScore),
      }))
    }
    if(norm?.steps?.length) {
      return [
        {
          methodName: cleanMethodName(norm.solutionMethodName),
          isPrimary: true,
          steps: normalizeSteps(norm.steps, maxScore),
        },
      ]
    }
    return []
  })

  const [activeMethodIndex, setActiveMethodIndex]=useState<number>(0)

  const [isOfficial, setIsOfficial]=useState(isPersisted&&persistedRubricId(initialRubric)? initialRubric?.isOfficial??false:false)
  const [rubricId, setRubricId]=useState(initialRubric? normalizeRubricPayload(initialRubric).rubricId:'')
  const persistedTargetRef=useRef(isPersisted? persistedRubricId(initialRubric):null)
  const ownRubricsRef=useRef(new WeakSet<object>())
  const dirtyRef=useRef(false)
  const editVersionRef=useRef(0)
  const [hasBackendConflict, setHasBackendConflict]=useState(false)
  const [conflictSnapshot, setConflictSnapshot]=useState<Rubric|null>(null)
  const [syncVersion, setSyncVersion]=useState(0)
  const confirmRetryRef=useRef<{ rubric: Rubric; applyRegrade: boolean; reconcileFirst?: boolean }|null>(null)
  const [isGenerating, setIsGenerating]=useState(false)
  const [isSaving, setIsSaving]=useState(false)
  const [isRegradeModalOpen, setIsRegradeModalOpen]=useState(false)
  const [pendingRubricToSave, setPendingRubricToSave]=useState<Rubric|null>(null)

  // AI Metadata Insights
  const [coreConcept, setCoreConcept]=useState(initialRubric?.coreConcept??'')
  const [solutionMethodName, setSolutionMethodName]=useState(initialRubric?.solutionMethodName??'')
  const [strategySteps, setStrategySteps]=useState<string[]>(initialRubric?.strategySteps??[])
  const [commonPitfalls, setCommonPitfalls]=useState<string[]>(initialRubric?.commonPitfalls??[])
  const [reviewWarnings, setReviewWarnings]=useState<string[]>(initialRubric?.reviewWarnings??[])
  const [finalAnswer, setFinalAnswer]=useState(initialRubric?.finalAnswer??'')
  const [finalAnswerSource, setFinalAnswerSource]=useState<'AI'|'TEACHER'>(
    initialRubric?.finalAnswerSource??(initialRubric?.finalAnswer? 'AI':'TEACHER')
  )

  // Feedback Modal state for Regeneration
  const [isFeedbackModalOpen, setIsFeedbackModalOpen]=useState(false)
  const [teacherFeedback, setTeacherFeedback]=useState('')
  const [referenceContent, updateReferenceContent]=useState<string | null>(() => getRubricReferenceDraft(questionId) ?? (answerFiles(initialRubric?.finalAnswer ?? '') || null))
  const setReferenceContent = (content: string) => {
    setRubricReferenceDraft(questionId, content)
    updateReferenceContent(content)
  }
  const queryClient=useContext(QueryClientContext)
  const scopeKey=`${assignmentId.trim().toLowerCase()}:${questionId.trim().toLowerCase()}:${teacherReferenceContext?.assignmentId.toLowerCase() ?? ''}:${teacherReferenceContext?.questionId.toLowerCase() ?? ''}`
  const scopeRef=useRef({ key: scopeKey, epoch: 0 })
  if(scopeRef.current.key!==scopeKey) {
    scopeRef.current={ key: scopeKey, epoch: scopeRef.current.epoch+1 }
  }
  const mountedRef=useRef(true)
  const savingRef=useRef(false)
  const generatingRef=useRef(false)
  const stopPollingRef=useRef<(() => void)|null>(null)
  const [regradeState, setRegradeState]=useState<string>('')
  const regradeOperationRef=useRef<{ jobId: string; epoch: number }|null>(null)
  const publishRubric=(rubric: Rubric) => {
    ownRubricsRef.current.add(rubric)
    onRubricChange?.(rubric)
  }
  useEffect(() => {
    mountedRef.current=true
    savingRef.current=false
    generatingRef.current=false
    setIsSaving(false)
    setIsGenerating(false)
    updateReferenceContent(getRubricReferenceDraft(questionId) ?? (answerFiles(initialRubric?.finalAnswer ?? '') || null))
    setIsRegradeModalOpen(false)
    setPendingRubricToSave(null)
    setRegradeState('')
    setHasBackendConflict(false)
    setConflictSnapshot(null)
    dirtyRef.current=false
    confirmRetryRef.current=null
    resetKnownFiles()
    persistedTargetRef.current=isPersisted? persistedRubricId(initialRubric):null
    return () => {
      onGenerationStateChange?.(false)
      mountedRef.current=false
      scopeRef.current.epoch+=1
      stopPollingRef.current?.()
      regradeOperationRef.current=null
    }
    // Scope ownership must not restart when a parent echoes our own edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey])

  const referenceContext = teacherReferenceContext ?? (isValidPersistedUuid(assignmentId) && isValidPersistedUuid(questionId) ? { assignmentId, questionId } : undefined)
  const referenceQuery = useQuery({
    queryKey: teacherGradingQueryKeys.reference(referenceContext?.assignmentId ?? '', referenceContext?.questionId ?? ''),
    queryFn: () => teacherReferenceApi.get(referenceContext!),
    enabled: Boolean(referenceContext) && getRubricReferenceDraft(questionId) === undefined,
    retry: false,
  })
  useEffect(() => {
    const state = referenceQuery.data
    if (!state || getRubricReferenceDraft(questionId) !== undefined || !state.attachments.length) return
      const files = state.attachments.map(file => {
        const marker = `teacher-reference-${file.attachmentId}${file.fileName.match(/\.[^.]+$/)?.[0] ?? '.png'}`
        const title = file.fileName.replace(/[\u005b\u005d]/g, '')
        return file.kind === 'image' ? `![${title}](${marker})` : `[${title}](${marker})`
      }).join('\n\n')
      setRubricReferenceDraft(questionId, files)
      updateReferenceContent(files)
  }, [scopeKey, questionId, referenceQuery.data])
  const isCurrent=(epoch: number) => mountedRef.current&&scopeRef.current.epoch===epoch

  const beginRegradePolling=(jobId: string, epoch: number) => {
    stopPollingRef.current?.()
    regradeOperationRef.current={ jobId, epoch }
    setRegradeState('processing')
    stopPollingRef.current=startRegradePolling({
      getStatus: () => getBatchJobStatusApi(jobId),
      reconcile: async (active) => {
        const grading=await requests.getGrading(assignmentId)
        if(!active()||!isCurrent(epoch)) return
        queryClient?.setQueryData(teacherGradingQueryKeys.assignment(assignmentId), grading)
        const refetched=await requests.getRubric(assignmentId, questionId)
        if(active()&&isCurrent(epoch)&&refetched) {
          if(dirtyRef.current) setHasBackendConflict(true)
          else publishRubric(refetched)
        }
      },
      onState: (state) => { if(isCurrent(epoch)) setRegradeState(state) },
    })
  }

  const currentSteps=methods[activeMethodIndex]?.steps??[]

  const { persistReferenceFiles, applyMethodsRef, resetKnownFiles, withUploadedLinks, hasLocalLinks }=useRubricReferenceFiles({
    referenceContent, methods, finalAnswer, isReadOnly, assignmentId, questionId,
    teacherReferenceContext, prepareTeacherReferenceContext,
    getEpoch: () => scopeRef.current.epoch, isCurrent, setReferenceContent,
  })

  const updateMethodsAndTriggerChange=(newMethods: RubricMethod[]) => {
    dirtyRef.current=true
    editVersionRef.current+=1
    setMethods(newMethods)
    const primaryMethod=newMethods.find((m) => m.isPrimary)||newMethods[0]
    const primarySteps=primaryMethod?.steps??[]

    publishRubric(withRubricSource({
      rubricId: rubricId||`rubric-${Date.now()}`,
      assignmentId,
      questionId,
      isOfficial,
      sessionInfo: sessionInfo??initialRubric?.sessionInfo??null,
      steps: primarySteps,
      methods: newMethods,
      finalAnswer,
      finalAnswerSource,
      coreConcept,
      solutionMethodName: primaryMethod?.methodName||solutionMethodName,
      strategySteps,
      commonPitfalls,
      reviewWarnings,
      totalScore: primarySteps.reduce((sum, s) => sum+(s.maxScore||0), 0),
      updatedAt: new Date().toISOString(),
    }, persistedTargetRef.current? 'persisted':'local'))
  }

  applyMethodsRef.current=updateMethodsAndTriggerChange

  const prevQuestionIdRef=useRef(scopeKey)
  const prevInitialRubricRef=useRef(initialRubric)
  const syncedVersionRef=useRef(0)

  // Sync and fetch rubric for the specific question whenever questionId, maxScore or initialRubric changes
  useEffect(() => {
    let active=true
    const forceReload=syncedVersionRef.current!==syncVersion
    syncedVersionRef.current=syncVersion
    const isQuestionChanged=prevQuestionIdRef.current!==scopeKey
    const isRubricUpdated=prevInitialRubricRef.current!==initialRubric
    prevQuestionIdRef.current=scopeKey
    prevInitialRubricRef.current=initialRubric

    if(isRubricUpdated&&isRubricReconciled(initialRubric)) {
      dirtyRef.current=false
      setHasBackendConflict(false)
    }

    if(!isQuestionChanged&&!forceReload&&initialRubric&&ownRubricsRef.current.has(initialRubric)) return
    if(!isQuestionChanged&&dirtyRef.current&&isRubricUpdated) {
      setHasBackendConflict(true)
      return
    }
    if(!isQuestionChanged&&!isRubricUpdated&&methods.length>0&&!forceReload) {
      return
    }

    const loadRubric=async () => {
      let loadedRubric=initialRubric? normalizeRubricPayload(initialRubric):null
      const hasStepsOrMethods=(r: Rubric|null) => Boolean(r?.steps?.length||r?.methods?.length)

      let loadedFromDb=false
      let remoteRubricId: string|null=null
      if((forceReload||!hasStepsOrMethods(loadedRubric))&&isPersisted&&questionId) {
        try {
          const remoteRubric=await requests.getRubric(assignmentId, questionId)
          // A stored rubric without steps still has an identity: saving must update it, not create a second one.
          remoteRubricId=persistedRubricId(remoteRubric)
          if(active&&hasStepsOrMethods(remoteRubric)) {
            loadedRubric=remoteRubric
            loadedFromDb=true
            sessionStorage.setItem(getRubricCacheKey(assignmentId, questionId, questionContent), JSON.stringify(remoteRubric))
          }
          if(forceReload&&!remoteRubric) {
            if(active) message.error('Không tìm thấy Barem máy chủ. Bản chỉnh sửa được giữ lại.')
            return
          }
        } catch(err: unknown) {
          logger.error('rubric_fetch_failed', { error: err })
          message.error('Lỗi khi tải dữ liệu Barem từ máy chủ. Vui lòng kiểm tra kết nối!')
          if(forceReload) return
        }
      }

      // Fallback to sessionStorage cache if no rubric found
      if(!hasStepsOrMethods(loadedRubric)&&typeof window!=='undefined') {
        try {
          const cacheKey=getRubricCacheKey(assignmentId, questionId, questionContent)
          const cachedStr=sessionStorage.getItem(cacheKey)
          if(cachedStr) {
            loadedRubric=normalizeRubricPayload(JSON.parse(cachedStr) as unknown)
          }
        } catch {
          // Ignore parse error
        }
      }

      if(!active) return
      if(forceReload&&loadedFromDb) {
        dirtyRef.current=false
        setHasBackendConflict(false)
        setConflictSnapshot(null)
      }

      const rawObj=loadedRubric
      const steps=rawObj?.steps||[]
      const methodsList=rawObj?.methods

      if(loadedFromDb) persistedTargetRef.current=persistedRubricId(loadedRubric)
      else if(initialRubric&&!ownRubricsRef.current.has(initialRubric)) {
        persistedTargetRef.current=isPersisted? persistedRubricId(initialRubric):null
      }
      if(!persistedTargetRef.current&&remoteRubricId) persistedTargetRef.current=remoteRubricId
      setIsOfficial(persistedTargetRef.current? (rawObj?.isOfficial??false):false)
      setRubricId(persistedTargetRef.current||rawObj?.rubricId||'')
      setCoreConcept(rawObj?.coreConcept??'')
      setSolutionMethodName(rawObj?.solutionMethodName??'')
      setStrategySteps(rawObj?.strategySteps??[])
      setCommonPitfalls(rawObj?.commonPitfalls??[])
      setReviewWarnings(rawObj?.reviewWarnings??[])
      setFinalAnswer(rawObj?.finalAnswer??'')
      setFinalAnswerSource(rawObj?.finalAnswerSource??(rawObj?.finalAnswer? 'AI':'TEACHER'))

      if(methodsList?.length) {
        const normMethods=methodsList.map((m: RubricMethod) => ({
          ...m,
          methodName: cleanMethodName(m.methodName),
          steps: normalizeSteps(m.steps, maxScore),
        }))
        setMethods(normMethods)
        const primaryIdx=normMethods.findIndex((m: RubricMethod) => m.isPrimary)
        setActiveMethodIndex(primaryIdx>=0? primaryIdx:0)
      } else if(steps?.length) {
        setMethods([
          {
            methodName: cleanMethodName(rawObj?.solutionMethodName),
            isPrimary: true,
            steps: normalizeSteps(steps, maxScore),
          },
        ])
        setActiveMethodIndex(0)
      } else {
        setMethods([])
        setActiveMethodIndex(0)
        if(isQuestionChanged) {
          setIsOfficial(false)
          setRubricId('')
          setCoreConcept('')
          setSolutionMethodName('')
          setStrategySteps([])
          setCommonPitfalls([])
          setFinalAnswer(initialRubric?.finalAnswer??'')
          setFinalAnswerSource('TEACHER')
        }
      }
    }

    void loadRubric()

    return () => {
      active=false
    }
  }, [assignmentId, questionId, questionContent, initialRubric, maxScore, syncVersion])

  // Prevent page refresh / close while AI is generating rubric
  useEffect(() => {
    if(!isGenerating) return

    const handleBeforeUnload=(e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue='Hệ thống đang sinh Barem bằng AI (2-4s), việc tải lại trang có thể làm gián đoạn...'
      return e.returnValue
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [isGenerating])

  const currentTotal=currentSteps.reduce((sum, s) => sum+(s.maxScore||0), 0)

  const handleFinalAnswerEdit=(newAnswer: string) => {
    dirtyRef.current=true
    editVersionRef.current+=1
    setFinalAnswer(newAnswer)
    setFinalAnswerSource('TEACHER')
    onFinalAnswerChange?.(newAnswer)
    const primary=methods.find(method => method.isPrimary)||methods[0]
    publishRubric(withRubricSource({
      rubricId: persistedTargetRef.current||rubricId,
      assignmentId, questionId, isOfficial,
      sessionInfo: sessionInfo??initialRubric?.sessionInfo??null,
      steps: primary?.steps??[], methods,
      finalAnswer: newAnswer, finalAnswerSource: 'TEACHER',
      coreConcept, solutionMethodName, strategySteps, commonPitfalls, reviewWarnings,
      totalScore: primary?.steps.reduce((total, step) => total+step.maxScore, 0)??0,
      updatedAt: new Date().toISOString(),
    }, persistedTargetRef.current? 'persisted':'local'))
  }

  const handleAnswerWithAttachmentsEdit = (value: string) => {
    setReferenceContent(answerFiles(value))
    handleFinalAnswerEdit(answerText(value))
  }

  const handleUpdateMethodName=(index: number, newName: string) => {
    const updated=methods.map((m, idx) =>
      idx===index? { ...m, methodName: newName }:m
    )
    updateMethodsAndTriggerChange(updated)
  }

  const handleSetPrimaryMethod=(targetIdx: number) => {
    const updated=methods.map((m, idx) => ({
      ...m,
      isPrimary: idx===targetIdx,
    }))
    updateMethodsAndTriggerChange(updated)
  }

  const handleAddMethod=() => {
    const newMethod: RubricMethod={
      methodName: '',
      isPrimary: false,
      steps: normalizeSteps([], maxScore),
    }
    const updated=[...methods, newMethod]
    updateMethodsAndTriggerChange(updated)
    setActiveMethodIndex(updated.length-1)
  }

  const handleDeleteMethod=(idxToDelete: number) => {
    // Deleting the only method deletes all its steps, i.e. clears the whole barem.
    if(methods.length<=1) {
      handleClearRubric()
      return
    }
    const updated=methods.filter((_, i) => i!==idxToDelete)
    const nextMethods=methods[idxToDelete].isPrimary&&updated.length>0
      ? updated.map((method, i) => i===0? { ...method, isPrimary: true }:method)
      :updated
    updateMethodsAndTriggerChange(nextMethods)
    setActiveMethodIndex(Math.max(0, idxToDelete-1))
  }

  const handleClearRubric=() => {
    onStartEdit?.()
    updateMethodsAndTriggerChange([])
    setActiveMethodIndex(0)
  }

  const handleAddStep=() => {
    onStartEdit?.()
    if(methods.length===0) {
      const initialMethod: RubricMethod={
        methodName: '',
        isPrimary: true,
        steps: [
          {
            stepNumber: 1,
            description: '',
            maxScore: maxScore,
            criteria: '',
          },
        ],
      }
      updateMethodsAndTriggerChange([initialMethod])
      setActiveMethodIndex(0)
      return
    }

    const currentMethod=methods[activeMethodIndex]
    const nextNum=currentMethod.steps.length+1
    const newStep: RubricStep={
      stepNumber: nextNum,
      description: '',
      maxScore: 0,
      criteria: '',
    }
    const rawSteps=[...currentMethod.steps, newStep]
    // First step of an empty method (e.g. a freshly added alternative method) carries the full score.
    if(rawSteps.length===1) newStep.maxScore=maxScore
    if(maxScore>0&&rawSteps.length>1) {
      let allocated=0
      for(let i=0;i<rawSteps.length-1;i++) {
        allocated+=Number(rawSteps[i].maxScore)||0
      }
      const remainder=Math.round(Math.max(0, maxScore-allocated)*100)/100
      rawSteps[rawSteps.length-1].maxScore=remainder
    }

    const updatedMethods=methods.map((m, idx) =>
      idx===activeMethodIndex? { ...m, steps: rawSteps }:m
    )
    updateMethodsAndTriggerChange(updatedMethods)
  }

  const handleUpdateStep=(index: number, patch: Partial<RubricStep>) => {
    const currentMethod=methods[activeMethodIndex]
    let updatedSteps=currentMethod.steps.map((step, idx) =>
      idx===index? { ...step, ...patch, stepNumber: idx+1 }:step
    )

    // Auto-balance last step when Teacher directly edits step scores
    if(patch.maxScore!==undefined&&maxScore>0&&updatedSteps.length>1) {
      const targetLastIdx=index===updatedSteps.length-1? updatedSteps.length-2:updatedSteps.length-1
      let allocated=0
      updatedSteps.forEach((s, idx) => {
        if(idx!==targetLastIdx) {
          allocated+=Number(s.maxScore)||0
        }
      })
      const remainder=Math.round((maxScore-allocated)*100)/100
      const balancedVal=Math.max(0, remainder)
      updatedSteps=updatedSteps.map((s, idx) =>
        idx===targetLastIdx? { ...s, maxScore: balancedVal }:s
      )
    }

    const updatedMethods=methods.map((m, idx) =>
      idx===activeMethodIndex? { ...m, steps: updatedSteps }:m
    )
    updateMethodsAndTriggerChange(updatedMethods)
  }

  const handleDeleteStep=(index: number) => {
    const currentMethod=methods[activeMethodIndex]
    const filtered=currentMethod.steps.filter((_, idx) => idx!==index)
    // Removing a method's last step removes the method itself (and the whole barem if it was the only one).
    if(filtered.length===0) {
      if(methods.length<=1) handleClearRubric()
      else handleDeleteMethod(activeMethodIndex)
      return
    }
    const reindexed=filtered.map((step, idx) => ({ ...step, stepNumber: idx+1 }))

    let updatedSteps=reindexed
    if(updatedSteps.length>0&&maxScore>0) {
      const lastIdx=updatedSteps.length-1
      let allocated=0
      updatedSteps.forEach((s, idx) => {
        if(idx!==lastIdx) allocated+=Number(s.maxScore)||0
      })
      const remainder=Math.round(Math.max(0, maxScore-allocated)*100)/100
      updatedSteps[lastIdx].maxScore=remainder
    }

    const updatedMethods=methods.map((m, idx) =>
      idx===activeMethodIndex? { ...m, steps: updatedSteps }:m
    )
    updateMethodsAndTriggerChange(updatedMethods)
  }

  const handleTriggerAiGeneration=async (feedbackText?: string) => {
    if(generatingRef.current||savingRef.current) return
    const requestEpoch=scopeRef.current.epoch
    if(!questionContent?.trim()) {
      message.warning('Vui lòng nhập nội dung câu hỏi trước khi nhờ AI gợi ý Barem.')
      return
    }
    generatingRef.current=true
    setIsGenerating(true)
    onGenerationStateChange?.(true)
    // Generated drafts are persisted right away so a paid AI result is not lost on close/reload.
    // An official rubric is never silently downgraded: that still goes through the explicit save + regrade flow.
    const canAutosaveDraft=isPersisted&&!isOfficial
    let draftToAutosave: Rubric|null=null
    try {
      const generationContext=prepareTeacherReferenceContext ? await prepareTeacherReferenceContext() : teacherReferenceContext ??
        (isValidPersistedUuid(assignmentId) && isValidPersistedUuid(questionId) ? { assignmentId, questionId } : undefined)
      if(!isCurrent(requestEpoch)) return
      const prepared=await prepareRubricTeacherReference({ context: generationContext, answer: [answerText(finalAnswer), referenceContent ?? answerFiles(finalAnswer)].filter(Boolean).join('\n\n'), feedback: feedbackText,
        retainExistingAttachments: referenceContent === null,
        isActive: () => isCurrent(requestEpoch) })
      if(!isCurrent(requestEpoch)) return
      if (prepared.attachmentContent !== undefined) setReferenceContent([answerText(referenceContent ?? ''), prepared.attachmentContent].filter(Boolean).join('\n\n'))
      const primaryMethod=methods.find((m) => m.isPrimary)||methods[0]
      const currentRubricPayload: Rubric|null=currentSteps.length>0? {
        rubricId: rubricId||`rubric-${Date.now()}`,
        assignmentId,
        questionId,
        isOfficial,
        sessionInfo: sessionInfo||initialRubric?.sessionInfo? { ...(sessionInfo??initialRubric?.sessionInfo) }:null,
        steps: primaryMethod?.steps??currentSteps,
        methods,
        finalAnswer: answerText(finalAnswer),
        finalAnswerSource,
        coreConcept,
        solutionMethodName,
        commonPitfalls,
        totalScore: currentTotal,
        updatedAt: new Date().toISOString(),
      }:null

      const generated=await requests.generateRubric({
        questionContent,
        maxScore,
        assignmentId: generationContext?.assignmentId ?? (isValidPersistedUuid(assignmentId)? assignmentId:undefined),
        questionId: generationContext?.questionId ?? (questionId||undefined),
        sessionInfo: sessionInfo||initialRubric?.sessionInfo? { ...(sessionInfo??initialRubric?.sessionInfo) }:null,
        currentRubric: currentRubricPayload,
        teacherFeedback: prepared.feedback?.trim()||undefined,
        rawSolution: prepared.rawSolution,
      })

      if(!isCurrent(requestEpoch)) return
      const rawGen=normalizeRubricPayload(generated)
      const generatedSteps=rawGen.steps||[]
      const generatedMethods=(rawGen?.methods||[]) as RubricMethod[]

      if(generatedSteps?.length||generatedMethods?.length) {
        dirtyRef.current=true
        editVersionRef.current+=1
        setIsOfficial(false)
        // Preserve known persisted target rubricId separately from generated response ID
        if(!persistedTargetRef.current) {
          setRubricId(rawGen.rubricId||'')
        }

        // Extract metadata if returned from AI
        const extractedFinalAnswer=
          (rawGen.finalAnswer as string)||
          (generatedSteps.length>0&&(generatedSteps[generatedSteps.length-1]?.solutionKey||generatedSteps[generatedSteps.length-1]?.description))||
          ''

        const extractedCoreConcept=rawGen.coreConcept||''
        const extractedMethodName=cleanMethodName(
          (rawGen.solutionMethodName as string)||
          ''
        )
        const extractedStrategySteps=rawGen.strategySteps||[]
        const extractedPitfalls=rawGen.commonPitfalls||[]
        const extractedWarnings=rawGen.reviewWarnings||[]

        // Extract Multi-Methods
        let newMethods: RubricMethod[]=[]
        if(generatedMethods.length>0) {
          newMethods=generatedMethods.map((m) => ({
            ...m,
            methodName: cleanMethodName(m.methodName),
            steps: normalizeSteps(m.steps, maxScore),
          }))
        } else if(generatedSteps?.length) {
          newMethods=[
            {
              methodName: extractedMethodName,
              isPrimary: true,
              steps: normalizeSteps(generatedSteps, maxScore),
            },
          ]
        }

        let newSource: 'AI'|'TEACHER'='AI'
        let nextFinalAnswer=extractedFinalAnswer
        if(finalAnswerSource==='TEACHER'&&finalAnswer&&!feedbackText&&!referenceContent&&!answerFiles(finalAnswer)&&!prepared.hasSources) {
          nextFinalAnswer=answerText(prepared.answer)
          newSource='TEACHER'
        }

        setFinalAnswer(nextFinalAnswer)
        setFinalAnswerSource(newSource)
        setCoreConcept(extractedCoreConcept)
        setSolutionMethodName(extractedMethodName)
        setStrategySteps(extractedStrategySteps)
        setCommonPitfalls(extractedPitfalls)
        setReviewWarnings(extractedWarnings)

        setMethods(newMethods)
        setActiveMethodIndex(0)

        // The parent ignores edits while a generation is flagged as running, so release that lock before
        // publishing: otherwise the freshly generated rubric/answer never reaches the question draft.
        onGenerationStateChange?.(false)
        if(nextFinalAnswer) {
          onFinalAnswerChange?.(nextFinalAnswer)
        }

        const activePrimary=newMethods.find((m) => m.isPrimary)||newMethods[0]
        const generatedRubricObj: Rubric={
          rubricId: persistedTargetRef.current||rawGen.rubricId||'',
          assignmentId,
          questionId,
          isOfficial: false,
          sessionInfo: sessionInfo??initialRubric?.sessionInfo??null,
          steps: activePrimary?.steps??[],
          methods: newMethods,
          finalAnswer: nextFinalAnswer,
          finalAnswerSource: newSource,
          coreConcept: extractedCoreConcept,
          solutionMethodName: extractedMethodName,
          strategySteps: extractedStrategySteps,
          commonPitfalls: extractedPitfalls,
          reviewWarnings: extractedWarnings,
          totalScore: activePrimary?.steps?.reduce((sum: number, s: RubricStep) => sum+(s.maxScore||0), 0)??0,
          updatedAt: new Date().toISOString(),
        }

        // Save to sessionStorage cache for quick recovery
        if(typeof window!=='undefined') {
          try {
            const cacheKey=getRubricCacheKey(assignmentId, questionId, questionContent)
            sessionStorage.setItem(cacheKey, JSON.stringify(generatedRubricObj))
          } catch {
            // Ignore quota errors
          }
        }

        publishRubric(withRubricSource(generatedRubricObj, persistedTargetRef.current? 'persisted':'generated'))
        // A paid AI result is saved right away, even while the parent otherwise waits for "Xong".
        onAiRubricApplied?.()
        if(canAutosaveDraft) draftToAutosave=generatedRubricObj

        setTeacherFeedback('')

        if(!canAutosaveDraft) {
          message.success(feedbackText?.trim()? 'Đã cập nhật Barem theo phản hồi!':'Tạo gợi ý Barem thành công!')
        }
      } else {
        message.warning('Không tìm thấy gợi ý Barem phù hợp.')
      }
    } catch(err: unknown) {
      if(!isCurrent(requestEpoch)) return
      logger.error('rubric_ai_generate_failed', { error: err })
      message.error(getApiErrorMessage(err, 'Lỗi khi lấy Barem từ AI.'))
    } finally {
      if(isCurrent(requestEpoch)) { generatingRef.current=false; setIsGenerating(false); onGenerationStateChange?.(false) }
    }
    if(draftToAutosave&&isCurrent(requestEpoch)) {
      const problem=findRubricProblem(draftToAutosave.methods??[])
      if(problem) {
        message.warning(`Barem AI chưa được tự lưu. ${problem.message}`)
        return
      }
      await executeSave(draftToAutosave, false, feedbackText?.trim()? 'Đã cập nhật và lưu Barem nháp theo phản hồi!':'Đã tạo và lưu Barem nháp.')
    }
  }

  /** Same rules the server enforces on save, shared by manual save and the AI draft autosave. */
  const findRubricProblem=(list: RubricMethod[]): { index: number; message: string }|null => {
    for(let i=0;i<list.length;i++) {
      const label=list[i].methodName?.trim()||`Phương pháp ${i+1}`
      const steps=list[i].steps
      if(steps.length===0) return { index: i, message: `${label}: cần ít nhất 1 bước chấm hoặc hãy xóa phương pháp này.` }
      if(steps.some(step => !step.description?.trim())) return { index: i, message: `${label}: mỗi bước chấm cần có mô tả.` }
      const total=steps.reduce((sum, s) => sum+(Number(s.maxScore)||0), 0)
      // Scores are kept to 2 decimals, so compare in hundredths instead of with a float epsilon.
      if(maxScore>0&&Math.round(total*100)!==Math.round(maxScore*100)) {
        return { index: i, message: `${label}: tổng điểm các bước (${Math.round(total*100)/100}) phải bằng điểm câu hỏi (${maxScore}).` }
      }
    }
    return null
  }

  const handleSaveRubric=(lockOfficial=false) => {
    if(savingRef.current||generatingRef.current) return
    confirmRetryRef.current=null
    if(methods.length===0||currentSteps.length===0) {
      message.warning('Vui lòng thêm ít nhất 1 bước chấm.')
      return
    }

    // Every method is persisted, so every method must be valid, not only the one being viewed.
    const problem=findRubricProblem(methods)
    if(problem) {
      message.warning(problem.message)
      setActiveMethodIndex(problem.index)
      return
    }

    const numberedMethods=methods.map(method => ({ ...method, steps: method.steps.map((step, i) => ({ ...step, stepNumber: i+1 })) }))
    const primaryMethod=numberedMethods.find((m) => m.isPrimary)||numberedMethods[0]
    const effectiveRubricId=rubricId&&!rubricId.startsWith('rubric-')? rubricId:''
    const rubricObj: Rubric={
      rubricId: effectiveRubricId||(initialRubric?.rubricId&&!initialRubric.rubricId.startsWith('rubric-')? initialRubric.rubricId:''),
      assignmentId,
      questionId,
      isOfficial: lockOfficial,
      sessionInfo: sessionInfo??initialRubric?.sessionInfo??null,
      steps: primaryMethod.steps,
      methods: numberedMethods,
      finalAnswer,
      finalAnswerSource,
      coreConcept,
      solutionMethodName,
      strategySteps,
      commonPitfalls,
      reviewWarnings,
      totalScore: primaryMethod.steps.reduce((sum, s) => sum+(s.maxScore||0), 0),
      updatedAt: new Date().toISOString(),
    }

    if(isPersisted&&isOfficial) {
      setPendingRubricToSave(rubricObj)
      setIsRegradeModalOpen(true)
      return
    }

    executeSave(rubricObj, false)
  }

  const executeSave=async (rubricObj: Rubric, applyRegrade: boolean, draftSavedMessage?: string) => {
    if(savingRef.current||generatingRef.current) return
    if(!isPersisted) {
      dirtyRef.current=false
      setIsOfficial(false)
      publishRubric(withRubricSource({ ...rubricObj, isOfficial: false }, 'local'))
      message.success('Đã lưu Barem nháp. Lưu bài tập trước khi chốt chính thức.')
      setIsRegradeModalOpen(false)
      return
    }

    const epoch=scopeRef.current.epoch
    const editVersion=editVersionRef.current
    savingRef.current=true
    setIsSaving(true)
    let savedRubric: Rubric|null=null
    const retry=confirmRetryRef.current
    const confirmationRequested=rubricObj.isOfficial||retry?.rubric===rubricObj
    const regradeChoice=retry?.rubric===rubricObj? retry.applyRegrade:applyRegrade
    try {
      if(retry?.rubric===rubricObj) {
        savedRubric=retry.rubric
        if(retry.reconcileFirst) {
          const [remote, grading]=await Promise.all([requests.getRubric(assignmentId, questionId), requests.getGrading(assignmentId)])
          if(!isCurrent(epoch)) return
          queryClient?.setQueryData(teacherGradingQueryKeys.assignment(assignmentId), grading)
          if(!remote || persistedRubricId(remote)!==persistedRubricId(savedRubric)) throw new Error('Chưa đối soát được Barem đã lưu.')
          if(remote.isOfficial) {
            confirmRetryRef.current=null
            setIsOfficial(!dirtyRef.current)
            if(!dirtyRef.current) publishRubric(remote)
            setPendingRubricToSave(null)
            setIsRegradeModalOpen(false)
            if(regradeChoice) setRegradeState('unknown')
            message.warning('Barem đã chính thức. Kết quả đã được tải lại; yêu cầu chốt không được gửi lại.')
            return
          }
          retry.reconcileFirst=false
        }
      } else {
        const filesSaved=await persistReferenceFiles(epoch)
        if(!isCurrent(epoch)) return
        // Never store browser-only file markers: abort so the teacher can retry once the upload works.
        if(!filesSaved) throw new Error('Chưa tải được tệp đính kèm lên máy chủ nên chưa lưu Barem. Hãy kiểm tra kết nối rồi lưu lại.')
        const uploadedMethods=withUploadedLinks(rubricObj.methods??[])
        if(hasLocalLinks(uploadedMethods)) throw new Error('Tệp đính kèm vừa thêm chưa được tải lên máy chủ nên chưa lưu Barem. Hãy lưu lại sau vài giây.')
        const uploadedPrimary=uploadedMethods.find((m) => m.isPrimary)||uploadedMethods[0]
        savedRubric=await requests.saveRubric({
          rubricId: persistedTargetRef.current,
          assignmentId,
          questionId,
          isOfficial: false,
          sessionInfo: rubricObj.sessionInfo? { ...rubricObj.sessionInfo }:null,
          steps: uploadedPrimary?.steps??rubricObj.steps,
          methods: uploadedMethods,
          finalAnswer: rubricObj.finalAnswer,
          finalAnswerSource: rubricObj.finalAnswerSource,
          solutionMethodName: rubricObj.solutionMethodName,
          coreConcept: rubricObj.coreConcept,
          strategySteps: rubricObj.strategySteps,
          commonPitfalls: rubricObj.commonPitfalls,
          reviewWarnings: rubricObj.reviewWarnings??[],
        })
        if(!isCurrent(epoch)) return
        const canonicalId=persistedRubricId(savedRubric)
        if(!canonicalId) throw new Error('Máy chủ không trả về Rubric ID sau khi lưu.')
        persistedTargetRef.current=canonicalId
        setRubricId(canonicalId)
        savedRubric=withRubricSource({ ...rubricObj, ...savedRubric, rubricId: canonicalId, isOfficial: false }, 'persisted')
        dirtyRef.current=editVersionRef.current!==editVersion
        setHasBackendConflict(false)
        setConflictSnapshot(null)
        setIsOfficial(false)
        if(!dirtyRef.current) publishRubric(savedRubric)
      }
      if(!isCurrent(epoch)) return
      if(confirmationRequested) {
        const savedSnapshot=savedRubric
        confirmRetryRef.current={ rubric: savedSnapshot, applyRegrade: regradeChoice }
        setPendingRubricToSave(savedSnapshot)
        const confirmed=await requests.confirmRubric(savedSnapshot.rubricId, regradeChoice)
        if(!isCurrent(epoch)) return
        if(!confirmed.isOfficial) throw new Error('Máy chủ chưa xác nhận Barem chính thức.')
        confirmRetryRef.current=null
        setIsOfficial(!dirtyRef.current)
        if(!dirtyRef.current) publishRubric(withRubricSource({ ...savedSnapshot, isOfficial: true }, 'persisted'))
        if(confirmed.regradeTriggered&&confirmed.batchJobId) beginRegradePolling(confirmed.batchJobId, epoch)
        // Confirmed, but the class regrade could not start (another batch running, credits…): say why.
        if(regradeChoice&&!confirmed.regradeTriggered) message.warning(confirmed.message)
        else message.success('Đã chốt Barem chính thức!')
        try {
          const refetched=await requests.getRubric(assignmentId, questionId)
          if(isCurrent(epoch)&&refetched) {
            if(dirtyRef.current) setHasBackendConflict(true)
            else { setIsOfficial(refetched.isOfficial); publishRubric(refetched) }
          }
        } catch {
          if(isCurrent(epoch)) message.warning('Đã chốt nhưng chưa đồng bộ được Barem. Vui lòng tải lại dữ liệu.')
        }
      } else {
        message.success(draftSavedMessage??'Đã lưu Barem nháp.')
      }
      if(isCurrent(epoch)) {
        setPendingRubricToSave(null)
        setIsRegradeModalOpen(false)
      }
    } catch(err: unknown) {
      if(!isCurrent(epoch)) return
      logger.error('rubric_save_failed', { error: err })
      if(savedRubric&&confirmationRequested&&persistedRubricId(savedRubric)) {
        confirmRetryRef.current={ rubric: savedRubric, applyRegrade: regradeChoice, reconcileFirst: true }
        setPendingRubricToSave(savedRubric)
        setIsRegradeModalOpen(true)
        message.error('Đã lưu Barem nhưng chốt thất bại. Thử lại sẽ giữ nguyên lựa chọn chấm lại.')
      } else {
        const status=(err as { response?: { status?: number } })?.response?.status
        if(status===409 || status===404) {
          try {
            const remote=await requests.getRubric(assignmentId, questionId)
            if(!isCurrent(epoch)) return
            // The server no longer has the rubric this editor points at: forget that id so the next save creates it
            // again instead of failing with 404 forever.
            if(status===404&&!persistedRubricId(remote)) persistedTargetRef.current=null
            // No rubric on the server means there is nothing to conflict with: just allow the next save to recreate it.
            if(remote) {
              setConflictSnapshot(remote)
              setHasBackendConflict(true)
            }
          } catch {
            if(isCurrent(epoch)) message.warning('Chưa tải được Barem hiện tại. Giữ bản chỉnh sửa và thử tải lại.')
          }
        }
        message.error(getApiErrorMessage(err, 'Lưu Barem thất bại. Vui lòng thử lại!'))
      }
    } finally {
      if(isCurrent(epoch)) { savingRef.current=false; setIsSaving(false) }
    }
  }

  const hasExistingSteps=currentSteps.length>0||methods.length>0


  return { conflictSnapshot, keepLocalConflict: () => {
    if(!conflictSnapshot) return
    persistedTargetRef.current=persistedRubricId(conflictSnapshot)
    setRubricId(conflictSnapshot.rubricId)
    confirmRetryRef.current=null
    setPendingRubricToSave(null)
    setIsRegradeModalOpen(false)
    setHasBackendConflict(false)
    setConflictSnapshot(null)
  }, referenceContent, setReferenceContent, handleAnswerWithAttachmentsEdit, maxScore, sessionInfo, finalAnswerLabel, isEditing, setIsEditing, startEditingMode, methods, activeMethodIndex, setActiveMethodIndex, isOfficial, dirtyRef, hasBackendConflict, setHasBackendConflict, setSyncVersion, confirmRetryRef, isGenerating, isSaving, isRegradeModalOpen, setIsRegradeModalOpen, pendingRubricToSave, commonPitfalls, reviewWarnings, finalAnswer: answerText(finalAnswer), finalAnswerSource, isFeedbackModalOpen, setIsFeedbackModalOpen, teacherFeedback, setTeacherFeedback, savingRef, regradeState, regradeOperationRef, isCurrent, beginRegradePolling, currentSteps, currentTotal, handleFinalAnswerEdit, handleUpdateMethodName, handleSetPrimaryMethod, handleAddMethod, handleDeleteMethod, handleClearRubric, handleAddStep, handleUpdateStep, handleDeleteStep, handleTriggerAiGeneration, handleSaveRubric, executeSave, hasExistingSteps }
}
