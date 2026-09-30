import {
  BulbOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  ExclamationCircleOutlined,
  InfoCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
  StarOutlined,
} from '@ant-design/icons'
import { Alert, Button, Collapse, Empty, Input, InputNumber, Modal, Segmented, Space, Spin, Switch, Tag, message } from 'antd'
import { useEffect, useRef, useState } from 'react'
import { confirmAndRegradeApi, generateRubricApi, getRubricApi, saveRubricApi } from '../../api/essayGrading.api'
import { normalizeRubricPayload, normalizeSingleRubricStep } from '../../types/essayGrading.types'
import type { Rubric, RubricMethod, RubricStep, SessionInfo } from '../../types/essayGrading.types'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { AssignmentRichTextEditor } from '@/features/assignments/components/teacher/editor/AssignmentRichTextEditor'
import './rubric-editor.css'

interface RubricEditorProps {
  assignmentId?: string
  questionId?: string
  questionContent: string
  maxScore: number
  sessionInfo?: SessionInfo | null
  initialRubric?: Rubric | null
  onRubricChange?: (rubric: Rubric) => void
  onFinalAnswerChange?: (finalAnswer: string) => void
  onStartEdit?: () => void
  isReadOnly?: boolean
  finalAnswerLabel?: string
}

function isValidPersistedUuid(id?: string): boolean {
  if (!id) return false
  const trimmed = id.trim()
  if (!trimmed || trimmed === '00000000-0000-0000-0000-000000000000') return false
  if (trimmed.startsWith('temp-') || trimmed.startsWith('draft-')) return false
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)
}

export function getRubricCacheKey(assignmentId?: string, questionId?: string, questionContent?: string): string {
  const idPart = questionId || (questionContent ? `q_${questionContent.trim().slice(0, 30)}` : 'default')
  return `session_rubric_cache_${assignmentId || 'draft'}_${idPart}`
}

function cleanMethodName(rawName?: string): string {
  if (!rawName) return ''
  const trimmed = rawName.trim()
  const cleaned = trimmed.replace(/^(phương pháp|cách)\s*\d+[\s:\-–—]*/i, '').trim()
  return cleaned.length > 0 ? cleaned : trimmed
}

function normalizeSteps(rawSteps: RubricStep[] | undefined, maxScore: number): RubricStep[] {
  if (!rawSteps || rawSteps.length === 0) {
    return []
  }
  return rawSteps.map((step: any, idx) => {
    const norm = normalizeSingleRubricStep(step, idx)
    return {
      ...norm,
      maxScore: norm.maxScore > 0 ? norm.maxScore : Math.round((maxScore / rawSteps.length) * 10) / 10,
    }
  })
}

export function RubricEditor({
  assignmentId = '',
  questionId = '',
  questionContent,
  maxScore,
  sessionInfo,
  initialRubric,
  onRubricChange,
  onFinalAnswerChange,
  onStartEdit,
  isReadOnly = false,
  finalAnswerLabel = 'Đáp án chuẩn',
}: RubricEditorProps) {
  const isPersisted = isValidPersistedUuid(assignmentId)
  const [isEditing, setIsEditing] = useState(!isReadOnly)

  useEffect(() => {
    setIsEditing(!isReadOnly)
  }, [isReadOnly])

  const startEditingMode = () => {
    setIsEditing(true)
    onStartEdit?.()
  }

  // Multi-method State
  const [methods, setMethods] = useState<RubricMethod[]>(() => {
    const norm = initialRubric ? normalizeRubricPayload(initialRubric) : null
    if (norm?.methods?.length) {
      return norm.methods.map((m) => ({
        ...m,
        methodName: cleanMethodName(m.methodName),
        steps: normalizeSteps(m.steps, maxScore),
      }))
    }
    if (norm?.steps?.length) {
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

  const [activeMethodIndex, setActiveMethodIndex] = useState<number>(0)

  const [isOfficial, setIsOfficial] = useState(initialRubric?.isOfficial ?? false)
  const [rubricId, setRubricId] = useState(initialRubric?.rubricId ?? '')
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isRegradeModalOpen, setIsRegradeModalOpen] = useState(false)
  const [pendingRubricToSave, setPendingRubricToSave] = useState<Rubric | null>(null)

  // AI Metadata Insights
  const [coreConcept, setCoreConcept] = useState(initialRubric?.coreConcept ?? '')
  const [solutionMethodName, setSolutionMethodName] = useState(initialRubric?.solutionMethodName ?? '')
  const [strategySteps, setStrategySteps] = useState<string[]>(initialRubric?.strategySteps ?? [])
  const [commonPitfalls, setCommonPitfalls] = useState<string[]>(initialRubric?.commonPitfalls ?? [])
  const [finalAnswer, setFinalAnswer] = useState(initialRubric?.finalAnswer ?? '')
  const [finalAnswerSource, setFinalAnswerSource] = useState<'AI' | 'TEACHER'>(
    initialRubric?.finalAnswerSource ?? (initialRubric?.finalAnswer ? 'AI' : 'TEACHER')
  )

  // Feedback Modal state for Regeneration
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false)
  const [teacherFeedback, setTeacherFeedback] = useState('')

  const currentSteps = methods[activeMethodIndex]?.steps ?? []

  const updateMethodsAndTriggerChange = (newMethods: RubricMethod[]) => {
    setMethods(newMethods)
    const primaryMethod = newMethods.find((m) => m.isPrimary) || newMethods[0]
    const primarySteps = primaryMethod?.steps ?? []

    onRubricChange?.({
      rubricId: rubricId || `rubric-${Date.now()}`,
      assignmentId,
      questionId,
      isOfficial,
      sessionInfo: sessionInfo ?? null,
      steps: primarySteps,
      methods: newMethods,
      finalAnswer,
      finalAnswerSource,
      coreConcept,
      solutionMethodName: primaryMethod?.methodName || solutionMethodName,
      strategySteps,
      commonPitfalls,
      totalScore: primarySteps.reduce((sum, s) => sum + (s.maxScore || 0), 0),
      updatedAt: new Date().toISOString(),
    })
  }

  const prevQuestionIdRef = useRef(questionId)
  const prevInitialRubricRef = useRef(initialRubric)

  // Sync and fetch rubric for the specific question whenever questionId, maxScore or initialRubric changes
  useEffect(() => {
    let active = true
    const isQuestionChanged = prevQuestionIdRef.current !== questionId
    const isRubricUpdated =
      prevInitialRubricRef.current !== initialRubric &&
      (prevInitialRubricRef.current?.rubricId !== initialRubric?.rubricId ||
        prevInitialRubricRef.current?.finalAnswer !== initialRubric?.finalAnswer ||
        prevInitialRubricRef.current?.updatedAt !== initialRubric?.updatedAt ||
        (prevInitialRubricRef.current?.steps?.length ?? 0) !== (initialRubric?.steps?.length ?? 0) ||
        (prevInitialRubricRef.current?.methods?.length ?? 0) !== (initialRubric?.methods?.length ?? 0))
    prevQuestionIdRef.current = questionId
    prevInitialRubricRef.current = initialRubric

    if (!isQuestionChanged && !isRubricUpdated && methods.length > 0) {
      return
    }

    const loadRubric = async () => {
      let loadedRubric = initialRubric
      const hasStepsOrMethods = (r: any) => Boolean(r?.steps?.length || r?.methods?.length)

      if (!hasStepsOrMethods(loadedRubric) && isValidPersistedUuid(assignmentId) && questionId) {
        try {
          const remoteRubric = await getRubricApi(assignmentId, questionId)
          if (active && hasStepsOrMethods(remoteRubric)) {
            loadedRubric = remoteRubric
          }
        } catch {
          // No saved rubric found on server
        }
      }

      // Fallback to sessionStorage cache if no rubric found
      if (!hasStepsOrMethods(loadedRubric) && typeof window !== 'undefined') {
        try {
          const cacheKey = getRubricCacheKey(assignmentId, questionId, questionContent)
          const cachedStr = sessionStorage.getItem(cacheKey)
          if (cachedStr) {
            loadedRubric = JSON.parse(cachedStr)
          }
        } catch {
          // Ignore parse error
        }
      }

      if (!active) return

      const rawObj = (loadedRubric as any)?.data || (loadedRubric as any)?.result || loadedRubric
      const steps = rawObj?.steps || rawObj?.RubricSteps || []
      const methodsList = rawObj?.methods

      setIsOfficial(rawObj?.isOfficial ?? false)
      setRubricId(rawObj?.rubricId ?? '')
      setCoreConcept(rawObj?.coreConcept ?? '')
      setSolutionMethodName(rawObj?.solutionMethodName ?? '')
      setStrategySteps(rawObj?.strategySteps ?? rawObj?.strategy_steps ?? [])
      setCommonPitfalls(rawObj?.commonPitfalls ?? [])
      setFinalAnswer(rawObj?.finalAnswer ?? '')
      setFinalAnswerSource(rawObj?.finalAnswerSource ?? (rawObj?.finalAnswer ? 'AI' : 'TEACHER'))

      if (methodsList?.length) {
        const normMethods = methodsList.map((m: any) => ({
          ...m,
          methodName: cleanMethodName(m.methodName),
          steps: normalizeSteps(m.steps, maxScore),
        }))
        setMethods(normMethods)
        const primaryIdx = normMethods.findIndex((m: any) => m.isPrimary)
        setActiveMethodIndex(primaryIdx >= 0 ? primaryIdx : 0)
      } else if (steps?.length) {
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
        if (isQuestionChanged) {
          setIsOfficial(false)
          setRubricId('')
          setCoreConcept('')
          setSolutionMethodName('')
          setStrategySteps([])
          setCommonPitfalls([])
          setFinalAnswer(initialRubric?.finalAnswer ?? '')
          setFinalAnswerSource('TEACHER')
        }
      }
    }

    void loadRubric()

    return () => {
      active = false
    }
  }, [assignmentId, questionId, questionContent, initialRubric, maxScore, methods.length])

  // Prevent page refresh / close while AI is generating rubric
  useEffect(() => {
    if (!isGenerating) return

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = 'Hệ thống đang sinh Barem bằng AI (2-4s), việc tải lại trang có thể làm gián đoạn...'
      return e.returnValue
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [isGenerating])

  const currentTotal = currentSteps.reduce((sum, s) => sum + (s.maxScore || 0), 0)

  const handleFinalAnswerEdit = (newAnswer: string) => {
    setFinalAnswer(newAnswer)
    setFinalAnswerSource('TEACHER')
    onFinalAnswerChange?.(newAnswer)
  }

  const handleUpdateMethodName = (index: number, newName: string) => {
    const updated = methods.map((m, idx) =>
      idx === index ? { ...m, methodName: newName } : m
    )
    updateMethodsAndTriggerChange(updated)
  }

  const handleSetPrimaryMethod = (targetIdx: number) => {
    const updated = methods.map((m, idx) => ({
      ...m,
      isPrimary: idx === targetIdx,
    }))
    updateMethodsAndTriggerChange(updated)
  }

  const handleAddMethod = () => {
    const newMethod: RubricMethod = {
      methodName: '',
      isPrimary: false,
      steps: normalizeSteps([], maxScore),
    }
    const updated = [...methods, newMethod]
    updateMethodsAndTriggerChange(updated)
    setActiveMethodIndex(updated.length - 1)
  }

  const handleDeleteMethod = (idxToDelete: number) => {
    if (methods.length <= 1) {
      message.warning('Phải giữ lại ít nhất 1 phương pháp giải!')
      return
    }
    const updated = methods.filter((_, i) => i !== idxToDelete)
    if (methods[idxToDelete].isPrimary && updated.length > 0) {
      updated[0].isPrimary = true
    }
    updateMethodsAndTriggerChange(updated)
    setActiveMethodIndex(Math.max(0, idxToDelete - 1))
  }

  const handleAddStep = () => {
    onStartEdit?.()
    if (methods.length === 0) {
      const initialMethod: RubricMethod = {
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

    const currentMethod = methods[activeMethodIndex]
    const nextNum = currentMethod.steps.length + 1
    const newStep: RubricStep = {
      stepNumber: nextNum,
      description: '',
      maxScore: 0,
      criteria: '',
    }
    const rawSteps = [...currentMethod.steps, newStep]
    if (maxScore > 0 && rawSteps.length > 1) {
      let allocated = 0
      for (let i = 0; i < rawSteps.length - 1; i++) {
        allocated += Number(rawSteps[i].maxScore) || 0
      }
      const remainder = Math.round(Math.max(0, maxScore - allocated) * 100) / 100
      rawSteps[rawSteps.length - 1].maxScore = remainder
    }

    const updatedMethods = methods.map((m, idx) =>
      idx === activeMethodIndex ? { ...m, steps: rawSteps } : m
    )
    updateMethodsAndTriggerChange(updatedMethods)
  }

  const handleUpdateStep = (index: number, patch: Partial<RubricStep>) => {
    const currentMethod = methods[activeMethodIndex]
    let updatedSteps = currentMethod.steps.map((step, idx) =>
      idx === index ? { ...step, ...patch, stepNumber: idx + 1 } : step
    )

    // Auto-balance last step when Teacher directly edits step scores
    if (patch.maxScore !== undefined && maxScore > 0 && updatedSteps.length > 1) {
      const targetLastIdx = index === updatedSteps.length - 1 ? updatedSteps.length - 2 : updatedSteps.length - 1
      let allocated = 0
      updatedSteps.forEach((s, idx) => {
        if (idx !== targetLastIdx) {
          allocated += Number(s.maxScore) || 0
        }
      })
      const remainder = Math.round((maxScore - allocated) * 100) / 100
      const balancedVal = Math.max(0, remainder)
      updatedSteps = updatedSteps.map((s, idx) =>
        idx === targetLastIdx ? { ...s, maxScore: balancedVal } : s
      )
    }

    const updatedMethods = methods.map((m, idx) =>
      idx === activeMethodIndex ? { ...m, steps: updatedSteps } : m
    )
    updateMethodsAndTriggerChange(updatedMethods)
  }

  const handleDeleteStep = (index: number) => {
    const currentMethod = methods[activeMethodIndex]
    const filtered = currentMethod.steps.filter((_, idx) => idx !== index)
    const reindexed = filtered.map((step, idx) => ({ ...step, stepNumber: idx + 1 }))

    let updatedSteps = reindexed
    if (updatedSteps.length > 0 && maxScore > 0) {
      const lastIdx = updatedSteps.length - 1
      let allocated = 0
      updatedSteps.forEach((s, idx) => {
        if (idx !== lastIdx) allocated += Number(s.maxScore) || 0
      })
      const remainder = Math.round(Math.max(0, maxScore - allocated) * 100) / 100
      updatedSteps[lastIdx].maxScore = remainder
    }

    const updatedMethods = methods.map((m, idx) =>
      idx === activeMethodIndex ? { ...m, steps: updatedSteps } : m
    )
    updateMethodsAndTriggerChange(updatedMethods)
  }

  const handleTriggerAiGeneration = async (feedbackText?: string) => {
    onStartEdit?.()
    if (!questionContent?.trim()) {
      message.warning('Vui lòng nhập nội dung câu hỏi trước khi nhờ AI gợi ý Barem.')
      return
    }
    setIsGenerating(true)
    try {
      const primaryMethod = methods.find((m) => m.isPrimary) || methods[0]
      const currentRubricPayload: Rubric | null = currentSteps.length > 0 ? {
        rubricId: rubricId || `rubric-${Date.now()}`,
        assignmentId,
        questionId,
        isOfficial,
        sessionInfo: sessionInfo ? { ...sessionInfo } : null,
        steps: primaryMethod?.steps ?? currentSteps,
        methods,
        finalAnswer,
        finalAnswerSource,
        coreConcept,
        solutionMethodName,
        commonPitfalls,
        totalScore: currentTotal,
        updatedAt: new Date().toISOString(),
      } : null

      const generated = await generateRubricApi({
        questionContent,
        maxScore,
        assignmentId: isValidPersistedUuid(assignmentId) ? assignmentId : undefined,
        questionId: questionId || undefined,
        sessionInfo: sessionInfo ? { ...sessionInfo } : null,
        currentRubric: currentRubricPayload,
        teacherFeedback: feedbackText?.trim() || undefined,
      })

      const rawGen = (generated as any)?.data || (generated as any)?.result || generated
      const generatedSteps = (rawGen?.steps || rawGen?.RubricSteps || rawGen?.stepsList || []) as RubricStep[]
      const generatedMethods = (rawGen?.methods || []) as RubricMethod[]

      if (generatedSteps?.length || generatedMethods?.length) {
        setIsOfficial(Boolean(rawGen.isOfficial))
        setRubricId(rawGen.rubricId || '')

        // Extract metadata if returned from AI
        const extractedFinalAnswer =
          (rawGen.finalAnswer as string) ||
          (rawGen.final_answer as string) ||
          (rawGen.solutionSummary as string) ||
          (generatedSteps.length > 0 && (generatedSteps[generatedSteps.length - 1]?.solutionKey || generatedSteps[generatedSteps.length - 1]?.description)) ||
          ''

        const extractedCoreConcept = (rawGen.coreConcept as string) || (rawGen.core_concept as string) || ''
        const rawMethod = rawGen.solutionMethod as { methodName?: string } | undefined
        const extractedMethodName = cleanMethodName(
          (rawGen.solutionMethodName as string) ||
          rawMethod?.methodName ||
          ''
        )
        const extractedStrategySteps = (rawGen.strategySteps as string[]) || (rawGen.strategy_steps as string[]) || []
        const extractedPitfalls = (rawGen.commonPitfalls as string[]) || (rawGen.common_pitfalls as string[]) || []

        // Extract Multi-Methods
        let newMethods: RubricMethod[] = []
        if (generatedMethods.length > 0) {
          newMethods = generatedMethods.map((m) => ({
            ...m,
            methodName: cleanMethodName(m.methodName),
            steps: normalizeSteps(m.steps, maxScore),
          }))
        } else if (generatedSteps?.length) {
          newMethods = [
            {
              methodName: extractedMethodName,
              isPrimary: true,
              steps: normalizeSteps(generatedSteps, maxScore),
            },
          ]
        }

        let newSource: 'AI' | 'TEACHER' = 'AI'
        let nextFinalAnswer = extractedFinalAnswer
        if (finalAnswerSource === 'TEACHER' && finalAnswer && !feedbackText) {
          nextFinalAnswer = finalAnswer
          newSource = 'TEACHER'
        }

        setFinalAnswer(nextFinalAnswer)
        setFinalAnswerSource(newSource)
        setCoreConcept(extractedCoreConcept)
        setSolutionMethodName(extractedMethodName)
        setStrategySteps(extractedStrategySteps)
        setCommonPitfalls(extractedPitfalls)

        setMethods(newMethods)
        setActiveMethodIndex(0)

        if (nextFinalAnswer) {
          onFinalAnswerChange?.(nextFinalAnswer)
        }

        const activePrimary = newMethods.find((m) => m.isPrimary) || newMethods[0]
        const generatedRubricObj: Rubric = {
          rubricId: rawGen.rubricId || `rubric-${Date.now()}`,
          assignmentId,
          questionId,
          isOfficial: Boolean(rawGen.isOfficial),
          sessionInfo: sessionInfo ?? null,
          steps: activePrimary?.steps ?? [],
          methods: newMethods,
          finalAnswer: nextFinalAnswer,
          finalAnswerSource: newSource,
          coreConcept: extractedCoreConcept,
          solutionMethodName: extractedMethodName,
          strategySteps: extractedStrategySteps,
          commonPitfalls: extractedPitfalls,
          totalScore: activePrimary?.steps?.reduce((sum: number, s: RubricStep) => sum + (s.maxScore || 0), 0) ?? 0,
          updatedAt: new Date().toISOString(),
        }

        // Save to sessionStorage cache for quick recovery
        if (typeof window !== 'undefined') {
          try {
            const cacheKey = getRubricCacheKey(assignmentId, questionId, questionContent)
            sessionStorage.setItem(cacheKey, JSON.stringify(generatedRubricObj))
          } catch {
            // Ignore quota errors
          }
        }

        onRubricChange?.(generatedRubricObj)

        setTeacherFeedback('')

        if (feedbackText?.trim()) {
          message.success('Đã cập nhật Barem theo phản hồi!')
        } else {
          message.success('Tạo gợi ý Barem thành công!')
        }
      } else {
        message.warning('Không tìm thấy gợi ý Barem phù hợp.')
      }
    } catch (err: unknown) {
      console.error('Error generating rubric from AI:', err)
      message.error('Lỗi khi lấy Barem từ AI.')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSaveRubric = (lockOfficial = false) => {
    if (methods.length === 0 || currentSteps.length === 0) {
      message.warning('Vui lòng thêm ít nhất 1 bước chấm.')
      return
    }

    const primaryMethod = methods.find((m) => m.isPrimary) || methods[0]
    const rubricObj: Rubric = {
      rubricId: rubricId || `rubric-${Date.now()}`,
      assignmentId,
      questionId,
      isOfficial: lockOfficial,
      sessionInfo: sessionInfo ?? null,
      steps: primaryMethod.steps,
      methods,
      finalAnswer,
      finalAnswerSource,
      coreConcept,
      solutionMethodName,
      strategySteps,
      commonPitfalls,
      totalScore: primaryMethod.steps.reduce((sum, s) => sum + (s.maxScore || 0), 0),
      updatedAt: new Date().toISOString(),
    }

    if (isPersisted && initialRubric?.isOfficial) {
      setPendingRubricToSave(rubricObj)
      setIsRegradeModalOpen(true)
      return
    }

    executeSave(rubricObj, false)
  }

  const executeSave = async (rubricObj: Rubric, applyRegrade: boolean) => {
    // Scenario 1: New Assignment Draft (embedded mode - not yet saved in DB)
    if (!isPersisted) {
      setIsOfficial(rubricObj.isOfficial)
      setRubricId(rubricObj.rubricId)
      onRubricChange?.(rubricObj)
      message.success(
        rubricObj.isOfficial
          ? 'Đã chốt Barem chính thức!'
          : 'Đã lưu Barem nháp.',
      )
      setIsRegradeModalOpen(false)
      return
    }

    // Scenario 2: Persisted Assignment in PostgreSQL (direct DB update)
    setIsSaving(true)
    try {
      await saveRubricApi({
        rubricId: rubricObj.rubricId,
        assignmentId,
        questionId,
        isOfficial: rubricObj.isOfficial,
        sessionInfo: sessionInfo ? { ...sessionInfo } : null,
        steps: rubricObj.steps,
        methods: rubricObj.methods,
        finalAnswer: rubricObj.finalAnswer,
        finalAnswerSource: rubricObj.finalAnswerSource,
        solutionMethodName: rubricObj.solutionMethodName,
        coreConcept: rubricObj.coreConcept,
        commonPitfalls: rubricObj.commonPitfalls,
      })
      if (rubricObj.isOfficial) {
        await confirmAndRegradeApi(rubricObj.rubricId, applyRegrade)
      }
      setIsOfficial(rubricObj.isOfficial)
      setRubricId(rubricObj.rubricId)
      onRubricChange?.(rubricObj)
      message.success(rubricObj.isOfficial ? 'Đã chốt Barem chính thức!' : 'Đã lưu Barem nháp.')
    } catch (err: unknown) {
      console.warn('Failed to save rubric directly via API, updating draft state:', err)
      setIsOfficial(rubricObj.isOfficial)
      setRubricId(rubricObj.rubricId)
      onRubricChange?.(rubricObj)
      message.success('Đã lưu Barem nháp.')
    } finally {
      setIsSaving(false)
      setIsRegradeModalOpen(false)
    }
  }

  const hasExistingSteps = currentSteps.length > 0 || methods.length > 0

  return (
    <Spin spinning={isGenerating} tip="AI đang tạo Barem..." size="large">
      <div className="rubric-editor-container">
        <Collapse
          defaultActiveKey={['rubric-main']}
          className="rubric-main-collapse"
          items={[
            {
              key: 'rubric-main',
              forceRender: true,
              label: (
              <div className="rubric-editor-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h4 style={{ margin: 0 }}>
                    <BulbOutlined style={{ color: '#6366f1' }} />
                    Đáp án &amp; Barem
                  </h4>
                  {sessionInfo?.lessonTitle && (
                    <Tag color="blue" className="rubric-session-tag">
                      {sessionInfo.gradeLevel ? `${sessionInfo.gradeLevel} · ` : ''}
                      {sessionInfo.chapterTitle ? `${sessionInfo.chapterTitle} · ` : ''}
                      {sessionInfo.lessonTitle}
                    </Tag>
                  )}
                  {hasExistingSteps && (
                    isOfficial ? (
                      <Tag color="green" icon={<CheckCircleOutlined />}>
                        Chính thức
                      </Tag>
                    ) : (
                      <Tag color="orange">
                        Bản nháp
                      </Tag>
                    )
                  )}
                </div>

                <Space wrap onClick={(e) => e.stopPropagation()}>
                  {!isEditing ? (
                    <Button
                      type="primary"
                      ghost
                      icon={<EditOutlined />}
                      onClick={startEditingMode}
                    >
                      {hasExistingSteps ? 'Sửa Barem' : 'Tạo Barem'}
                    </Button>
                  ) : (
                    hasExistingSteps && (
                      <>
                        <Button
                          type="primary"
                          icon={<StarOutlined />}
                          loading={isGenerating}
                          onClick={() => setIsFeedbackModalOpen(true)}
                          className="btn-ai-suggest-primary"
                        >
                          Tạo lại bằng AI
                        </Button>
                        <Button
                          type="primary"
                          icon={<CheckCircleOutlined />}
                          loading={isSaving}
                          onClick={() => handleSaveRubric(true)}
                          className="btn-lock-rubric"
                        >
                          Chốt
                        </Button>
                      </>
                    )
                  )}
                </Space>
              </div>
            ),
            children: (
              <div className="rubric-main-body">
                {/* Top Unified Section: Đáp án chuẩn & Insights */}
                <div className="rubric-top-section">
                  <div className="rubric-final-answer-header">
                    <span className="insights-label">
                      <strong>Đáp án chuẩn</strong>
                    </span>
                    {finalAnswerSource === 'TEACHER' ? (
                      <Tag color="purple" icon={<EditOutlined />}>
                        Giáo viên sửa
                      </Tag>
                    ) : (
                      <Tag color="blue" icon={<StarOutlined />}>
                        AI gợi ý
                      </Tag>
                    )}
                  </div>

                  {isEditing ? (
                    <AssignmentRichTextEditor
                      label={finalAnswerLabel}
                      value={finalAnswer}
                      onChange={(val) => handleFinalAnswerEdit(val)}
                      enableAttachments={true}
                      compact
                    />
                  ) : (
                    <div
                      className="rubric-view-editor-wrapper"
                      onClick={startEditingMode}
                      style={{ cursor: 'pointer', position: 'relative' }}
                      title="Nhấp vào đây để nhập đáp án chuẩn"
                    >
                      <AssignmentRichTextEditor
                        label={finalAnswerLabel}
                        value={finalAnswer?.trim() ? finalAnswer : 'Nhập đáp án tại đây'}
                        onChange={() => {}}
                        enableAttachments={true}
                        compact
                      />
                      <div
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          right: 0,
                          bottom: 0,
                          zIndex: 10,
                          cursor: 'pointer',
                        }}
                      />
                    </div>
                  )}

                  {commonPitfalls.length > 0 && (
                    <div className="rubric-ai-insights-inline" style={{ marginTop: 4 }}>
                      <Collapse
                        ghost
                        size="small"
                        items={[
                          {
                            key: 'pitfalls',
                            label: (
                              <span style={{ fontSize: 12.5, fontWeight: 600, color: '#d97706' }}>
                                <ExclamationCircleOutlined style={{ marginRight: 6 }} />
                                Lỗi sai phổ biến của học sinh ({commonPitfalls.length})
                              </span>
                            ),
                            children: (
                              <ul style={{ margin: '0 0 4px 0', paddingLeft: 18, fontSize: 12.5, color: '#92400e' }}>
                                {commonPitfalls.map((pitfall, pIdx) => (
                                  <li key={pIdx} style={{ marginBottom: 4 }}>
                                    <AssignmentRichContent content={pitfall} />
                                  </li>
                                ))}
                              </ul>
                            ),
                          },
                        ]}
                      />
                    </div>
                  )}
                </div>

                {/* Unified Method Selector & Description Header */}
                {methods.length > 0 && (
                  <div className="rubric-method-header-card">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, paddingBottom: 10, borderBottom: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <span className="insights-label" style={{ fontSize: 13.5 }}>
                          <strong>Phương pháp giải:</strong>
                        </span>
                        <Segmented
                          size="small"
                          value={activeMethodIndex}
                          onChange={(val) => setActiveMethodIndex(Number(val))}
                          options={methods.map((m, idx) => ({
                            label: (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', fontWeight: idx === activeMethodIndex ? 700 : 500 }}>
                                Cách {idx + 1}
                                {m.isPrimary && (
                                  <Tag color="blue" style={{ marginLeft: 2, marginRight: 0, padding: '0 4px', fontSize: 10, lineHeight: '16px', fontWeight: 600 }}>
                                    Chính
                                  </Tag>
                                )}
                              </span>
                            ),
                            value: idx,
                          }))}
                        />
                        {isEditing && (
                          <Space size={4}>
                            <Button
                              size="small"
                              type="text"
                              icon={<PlusOutlined />}
                              onClick={handleAddMethod}
                              title="Thêm cách giải mới"
                            />
                            {methods.length > 1 && (
                              <Button
                                size="small"
                                type="text"
                                danger
                                icon={<DeleteOutlined />}
                                onClick={() => handleDeleteMethod(activeMethodIndex)}
                                title="Xóa cách giải này"
                              />
                            )}
                          </Space>
                        )}
                      </div>

                      {isEditing ? (
                        <Space size={6} style={{ fontSize: 12.5, color: '#334155', fontWeight: 500 }}>
                          <span>Đặt làm cách chính</span>
                          <Switch
                            size="small"
                            checked={methods[activeMethodIndex]?.isPrimary ?? false}
                            onChange={() => handleSetPrimaryMethod(activeMethodIndex)}
                          />
                        </Space>
                      ) : methods[activeMethodIndex]?.isPrimary ? (
                        <Tag color="blue" style={{ fontWeight: 600 }}>Cách chính</Tag>
                      ) : null}
                    </div>

                    {/* Active Method Content / Description directly underneath */}
                    <div style={{ marginTop: 12 }}>
                      {isEditing ? (
                        <div>
                          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                            Nội dung phương pháp:
                          </label>
                          <AssignmentRichTextEditor
                            label="Mô tả phương pháp giải"
                            value={methods[activeMethodIndex]?.methodName ?? ''}
                            onChange={(val) => handleUpdateMethodName(activeMethodIndex, val)}
                            enableAttachments={false}
                            compact
                          />
                        </div>
                      ) : (
                        methods[activeMethodIndex]?.methodName ? (
                          <div className="rubric-view-content" aria-label="Nội dung phương pháp giải">
                            <AssignmentRichContent content={methods[activeMethodIndex].methodName} />
                          </div>
                        ) : null
                      )}
                    </div>
                  </div>
                )}

                {/* Bảng Barem chi tiết */}
                <div className="rubric-steps-list">
                  {!hasExistingSteps ? (
                    <div style={{ padding: '20px 16px', background: '#fafafa', borderRadius: 12, border: '1px dashed #cbd5e1', textAlign: 'center', margin: '12px 0' }}>
                      <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description={
                          <div>
                            <strong style={{ color: '#334155', fontSize: 14, display: 'block', marginBottom: 4 }}>
                              Chưa tạo Barem chi tiết cho câu hỏi này
                            </strong>
                            <span style={{ color: '#64748b', fontSize: 12.5 }}>
                              Bạn có thể tự động tạo Barem bằng AI hoặc tự định nghĩa từng bước chấm thủ công.
                            </span>
                          </div>
                        }
                      >
                        <Space size="middle" style={{ marginTop: 12 }}>
                          <Button
                            type="primary"
                            icon={<StarOutlined />}
                            loading={isGenerating}
                            onClick={() => {
                              if (!isEditing) setIsEditing(true)
                              void handleTriggerAiGeneration()
                            }}
                            className="btn-ai-suggest-primary"
                          >
                            Gợi ý bằng AI
                          </Button>
                          <Button
                            icon={<PlusOutlined />}
                            onClick={() => {
                              if (!isEditing) setIsEditing(true)
                              handleAddStep()
                            }}
                          >
                            Thêm bước thủ công
                          </Button>
                        </Space>
                      </Empty>
                    </div>
                  ) : (
                    currentSteps.map((step, idx) => {
                      const stepNum = idx + 1
                      return (
                        <div key={stepNum} className="rubric-step-row-item">
                          <div className="rubric-step-badge">Bước {stepNum}</div>
                          <div className="rubric-step-body">
                            <div className="rubric-step-row">
                              <div className="rubric-step-desc">
                                <label>Bước giải:</label>
                                {isEditing ? (
                                  <AssignmentRichTextEditor
                                    label={`Bước giải ${stepNum}`}
                                    value={step.description}
                                    onChange={(val) => handleUpdateStep(idx, { description: val })}
                                    enableAttachments={false}
                                    compact
                                  />
                                ) : (
                                  <div className="rubric-view-content" aria-label="Nội dung bước giải">
                                    <AssignmentRichContent content={step.description || 'Chưa có mô tả bước giải'} />
                                  </div>
                                )}
                              </div>
                              <div className="rubric-step-score">
                                <label>Điểm:</label>
                                {isEditing ? (
                                  <InputNumber
                                    min={0.01}
                                    max={maxScore}
                                    step={0.01}
                                    value={step.maxScore}
                                    onChange={(val) => handleUpdateStep(idx, { maxScore: val === null ? 0 : Number(val) })}
                                    style={{ width: 85 }}
                                  />
                                ) : (
                                  <Tag color="blue" style={{ fontWeight: 600, margin: 0, padding: '4px 8px', fontSize: 13 }}>
                                    {step.maxScore} điểm
                                  </Tag>
                                )}
                              </div>
                              {isEditing && (
                                <Button
                                  danger
                                  type="text"
                                  icon={<DeleteOutlined />}
                                  onClick={() => handleDeleteStep(idx)}
                                  title="Xóa bước"
                                  style={{ marginTop: 20 }}
                                />
                              )}
                            </div>

                            <div className="rubric-step-extra">
                              <label>Cách làm:</label>
                              {isEditing ? (
                                <AssignmentRichTextEditor
                                  label={`Cách làm bước ${stepNum}`}
                                  value={step.solutionKey || ''}
                                  onChange={(val) => handleUpdateStep(idx, { solutionKey: val })}
                                  enableAttachments={false}
                                  compact
                                />
                              ) : step.solutionKey?.trim() ? (
                                <div className="rubric-view-content" aria-label="Đáp án mẫu / công thức chuẩn">
                                  <AssignmentRichContent content={step.solutionKey} />
                                </div>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>

      {/* 4. Footer & Score Summary */}
      {hasExistingSteps && (
        <div className="rubric-editor-footer">
          {isEditing ? (
            <Button icon={<PlusOutlined />} onClick={handleAddStep}>
              Thêm bước chấm
            </Button>
          ) : <div />}
          <div className="rubric-score-summary">
            Tổng điểm: <strong>{currentTotal.toFixed(2)}</strong> / {maxScore} điểm
            {Math.abs(currentTotal - maxScore) > 0.05 && (
              <span className="score-mismatch-warning">⚠️ Lệch điểm</span>
            )}
          </div>
        </div>
      )}
              </div>
            ),
          },
        ]}
      />

      {/* Modal: Giáo viên gửi Feedback/Gợi ý chỉnh sửa để AI tạo lại Barem */}
      <Modal
        open={isFeedbackModalOpen}
        centered
        closable={!isGenerating}
        maskClosable={!isGenerating}
        title={
          <div style={{ textAlign: 'center', width: '100%', fontSize: 16, fontWeight: 700, color: '#073d7b' }}>
            <Space align="center" style={{ justifyContent: 'center' }}>
              <ReloadOutlined style={{ color: '#0284c7' }} />
              <span>Yêu cầu AI chỉnh Barem</span>
            </Space>
          </div>
        }
        onCancel={() => !isGenerating && setIsFeedbackModalOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setIsFeedbackModalOpen(false)} disabled={isGenerating}>
            Hủy bỏ
          </Button>,
          <Button
            key="submit"
            type="primary"
            icon={<StarOutlined />}
            loading={isGenerating}
            onClick={() => {
              const currentFeedback = teacherFeedback
              setIsFeedbackModalOpen(false)
              handleTriggerAiGeneration(currentFeedback)
            }}
          >
            Tạo lại Barem
          </Button>,
        ]}
      >
        <div style={{ marginTop: 12, marginBottom: 8, fontWeight: 600, color: '#334155', fontSize: 13.5 }}>
          Gợi ý điều chỉnh:
        </div>
        <AssignmentRichTextEditor
          label="Gợi ý điều chỉnh"
          value={teacherFeedback}
          onChange={(val) => setTeacherFeedback(val)}
          enableAttachments={true}
          compact
        />
      </Modal>

      {/* Modal: Xác nhận Regrade khi sửa barem đã chốt */}
      <Modal
        open={isRegradeModalOpen}
        title="Cập nhật Barem &amp; Chấm lại"
        onCancel={() => setIsRegradeModalOpen(false)}
        footer={[
          <Button
            key="no"
            onClick={() => {
              if (pendingRubricToSave) executeSave(pendingRubricToSave, false)
            }}
          >
            Chỉ áp dụng bài sau
          </Button>,
          <Button
            key="yes"
            type="primary"
            onClick={() => {
              if (pendingRubricToSave) executeSave(pendingRubricToSave, true)
            }}
          >
            Chấm lại cả lớp
          </Button>,
        ]}
      >
        <Alert
          type="info"
          showIcon
          message="Barem chính thức đã thay đổi"
          description="Bạn có muốn hệ thống tự động chấm lại toàn bộ bài nộp theo Barem mới không?"
        />
      </Modal>
    </div>
    </Spin>
  )
}
