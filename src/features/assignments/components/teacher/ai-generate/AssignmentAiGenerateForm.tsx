import { Alert, Button, Input, Select, Spin, Splitter, Tree } from 'antd'
import { ArrowLeftOutlined, RobotOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import type { Key } from 'react'
import type { ClassSettingsDetail, TeacherOwnedClass } from '@/features/classes'
import { curriculumApi } from '@/features/curriculum/curriculum.api'
import type { ScheduleSessionDto } from '@/features/schedules'
import { AiCreditEstimate, useAiCreditEstimate } from '@/features/subscriptions'
import type { CreateAssignmentAiGenerateInput } from '../../../types/assignmentImport.types'
import {
  AssignmentMatrixTable,
  EMPTY_MATRIX_COUNTS,
  matrixLevelTotal,
  matrixRowIsUnbalanced,
  matrixTypeTotal,
  type AssignmentMatrixCounts,
} from './AssignmentMatrixTable'
import { allocateLessons, assignedQuestionLevel, requirementLevelMatches, spreadLessonCounts, type AllocationRatios } from './allocateLessonMatrix'
import { ShareSlider, TripleShareSlider } from './TripleShareSlider'
import '../assignment-workflow.css'

const DEFAULT_TOTAL_SCORE = 10
const MAX_QUESTIONS = 50

export interface AssignmentAiGenerateFormProps {
  classes: TeacherOwnedClass[]
  selectedClassId: string | null
  classDetail?: ClassSettingsDetail
  gradeLevelLabel: string
  sessions: ScheduleSessionDto[]
  initialSessionId: string | null
  sessionErrorMessage: string | null
  isLoadingClasses: boolean
  isLoadingClassDetail: boolean
  isLoadingGradeLevels: boolean
  isLoadingSessions: boolean
  isSubmitting: boolean
  errorMessage: string | null
  gradeLevelError: string | null
  onClassChange: (classId: string) => void
  onSubmit: (input: CreateAssignmentAiGenerateInput) => Promise<void>
  onBack: () => void
}

function useNarrowLayout() {
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 920px)').matches)
  useEffect(() => {
    const query = window.matchMedia('(max-width: 920px)')
    const apply = () => setNarrow(query.matches)
    apply()
    query.addEventListener('change', apply)
    return () => query.removeEventListener('change', apply)
  }, [])
  return narrow
}

function requirementText(lessonName: string, item: { name: string; requirement: string | null }) {
  const requirement = item.requirement?.trim()
  if (requirement) return requirement
  const name = item.name.trim()
  if (!name || name === lessonName.trim()) return null
  return name
}

function joinedRequirement(lines: Array<string | null>) {
  const text = lines.map((line) => line?.trim() ?? '').filter(Boolean)
  return text.length > 0 ? text.join('\n') : null
}

function selectionSignature(lessons: Array<{ lessonId: string; knowledgeNodeIds: string[] }>) {
  return lessons.map((lesson) => `${lesson.lessonId}:${lesson.knowledgeNodeIds.join(',')}`).join('|')
}

function checkedKeysOf(keys: Key[] | { checked: Key[]; halfChecked: Key[] }) {
  const list = Array.isArray(keys) ? keys : keys.checked
  return list.map(String)
}

interface CurriculumTreeNode {
  key: string
  title: string
  children?: CurriculumTreeNode[]
}

function filterCurriculumTree(nodes: CurriculumTreeNode[], query: string) {
  const normalized = query.trim().toLocaleLowerCase('vi')
  if (!normalized) return { nodes, expandedKeys: [] as string[] }
  const expandedKeys: string[] = []
  const visit = (items: CurriculumTreeNode[]): CurriculumTreeNode[] => {
    const next: CurriculumTreeNode[] = []
    for (const node of items) {
      const children = node.children ? visit(node.children) : []
      const selfMatch = node.title.toLocaleLowerCase('vi').includes(normalized)
      if (!selfMatch && children.length === 0) continue
      if (!selfMatch && children.length > 0) expandedKeys.push(node.key)
      next.push(selfMatch ? node : { ...node, children })
    }
    return next
  }
  return { nodes: visit(nodes), expandedKeys }
}

export function AssignmentAiGenerateForm(props: AssignmentAiGenerateFormProps) {
  const [examName, setExamName] = useState('')
  const [sessionId, setSessionId] = useState<string | null>(props.initialSessionId)
  const [textbookSeriesId, setTextbookSeriesId] = useState<string | null>(null)
  const [nameQuery, setNameQuery] = useState('')
  const [expandedKeys, setExpandedKeys] = useState<string[]>([])
  const [checkedKeys, setCheckedKeys] = useState<string[]>([])
  const [lessonCounts, setLessonCounts] = useState<Record<string, AssignmentMatrixCounts>>({})
  const [requirementEdits, setRequirementEdits] = useState<Record<string, string>>({})
  const [allocatedLessons, setAllocatedLessons] = useState<Array<{ lessonId: string; knowledgeNodeIds: string[] }> | null>(null)
  const [skippedLessonCount, setSkippedLessonCount] = useState(0)
  const [questionQuota, setQuestionQuota] = useState(10)
  const [ratios, setRatios] = useState<AllocationRatios>({
    recognize: 40,
    understand: 30,
    apply: 20,
    applyHigh: 10,
    mcq: 50,
    trueFalse: 30,
    essay: 20,
  })
  const narrow = useNarrowLayout()

  const subjectId = props.classDetail?.subject.subjectId
  const gradeId = props.classDetail?.gradeLevel

  useEffect(() => {
    setSessionId(props.initialSessionId)
  }, [props.initialSessionId, props.selectedClassId])

  useEffect(() => {
    setTextbookSeriesId(null)
    setNameQuery('')
    setExpandedKeys([])
    setCheckedKeys([])
    setLessonCounts({})
    setRequirementEdits({})
    setAllocatedLessons(null)
    setSkippedLessonCount(0)
  }, [props.selectedClassId, subjectId, gradeId])

  const seriesQuery = useQuery({
    queryKey: ['curriculum-series', subjectId, gradeId],
    queryFn: () => curriculumApi.listSeries(subjectId!, gradeId!),
    enabled: Boolean(subjectId && gradeId),
  })

  useEffect(() => {
    const series = seriesQuery.data ?? []
    if (series.length === 0) {
      setTextbookSeriesId(null)
      return
    }
    setTextbookSeriesId((current) => current && series.some((item) => item.textbookSeriesId === current)
      ? current
      : series[0].textbookSeriesId)
  }, [seriesQuery.data])

  const treeQuery = useQuery({
    queryKey: ['curriculum-tree', subjectId, gradeId, textbookSeriesId],
    queryFn: () => curriculumApi.getTree(subjectId!, gradeId!, textbookSeriesId!),
    enabled: Boolean(subjectId && gradeId && textbookSeriesId),
  })

  const catalogLessons = useMemo(() => {
    const lessons = []
    for (const chapter of treeQuery.data?.chapters ?? []) {
      for (const lesson of chapter.lessons) {
        lessons.push({
          lessonId: lesson.nodeId,
          name: lesson.name,
          knowledge: lesson.knowledge.map((item) => ({
            nodeId: item.nodeId,
            requirement: requirementText(lesson.name, item),
            level: item.requirementLevel ?? null,
          })),
        })
      }
    }
    return lessons
  }, [treeQuery.data])

  const selectedLessons = useMemo(() => {
    const selected = new Set(checkedKeys)
    return catalogLessons.flatMap((lesson) => {
      const knowledge = lesson.knowledge.filter((item) => selected.has(item.nodeId))
      if (knowledge.length === 0) return []
      return [{
        lessonId: lesson.lessonId,
        name: lesson.name,
        knowledgeNodeIds: knowledge.map((item) => item.nodeId),
        requirement: joinedRequirement(knowledge.map((item) => item.requirement)),
      }]
    })
  }, [catalogLessons, checkedKeys])

  const allocationStale = allocatedLessons !== null
    && selectionSignature(allocatedLessons) !== selectionSignature(selectedLessons)

  const matrixRows = useMemo(() => {
    const byId = new Map(catalogLessons.map((lesson) => [lesson.lessonId, lesson]))
    return (allocatedLessons ?? []).flatMap((allocated) => {
      const lesson = byId.get(allocated.lessonId)
      const counts = lessonCounts[allocated.lessonId]
      if (!lesson || !counts) return []
      const selectedIds = new Set(allocated.knowledgeNodeIds)
      const knowledge = lesson.knowledge.filter((item) => selectedIds.has(item.nodeId))
      const coveredIds = new Set(
        spreadLessonCounts(
          knowledge.map((item) => item.nodeId),
          counts,
          knowledge.map((item) => item.level),
        )
          .filter((node) => matrixTypeTotal(node.counts) > 0)
          .map((node) => node.knowledgeNodeId),
      )
      const covered = knowledge.filter((item) => coveredIds.has(item.nodeId))
      const shown = covered.length > 0 ? covered : knowledge
      return [{
        nodeId: lesson.lessonId,
        name: lesson.name,
        requirement: requirementEdits[lesson.lessonId] ?? joinedRequirement(shown.map((item) => item.requirement)),
        requirementLines: shown
          .filter((item) => item.requirement)
          .map((item) => ({ text: item.requirement as string, level: item.level })),
        counts,
      }]
    })
  }, [allocatedLessons, catalogLessons, lessonCounts, requirementEdits])

  const treeData = useMemo(() => (treeQuery.data?.chapters ?? []).map((chapter) => ({
    key: chapter.nodeId,
    title: chapter.name,
    children: chapter.lessons.map((lesson) => ({
      key: lesson.nodeId,
      title: lesson.name,
      children: lesson.knowledge.map((item) => ({
        key: item.nodeId,
        title: item.requirement ? `${item.name} — ${item.requirement}` : item.name,
      })),
    })),
  })), [treeQuery.data])
  const visibleTree = useMemo(() => filterCurriculumTree(treeData, nameQuery), [nameQuery, treeData])
  const shownExpandedKeys = nameQuery.trim()
    ? [...new Set([...visibleTree.expandedKeys, ...expandedKeys])]
    : expandedKeys

  const questionTotal = matrixRows.reduce((sum, row) => sum + matrixTypeTotal(row.counts), 0)
  const hasUnbalancedRow = matrixRows.some((row) => matrixRowIsUnbalanced(row.counts))
  const creditEstimate = useAiCreditEstimate('AssignmentGenerate', questionTotal)
  const hasFilledRow = matrixRows.some((row) => matrixTypeTotal(row.counts) > 0 && matrixLevelTotal(row.counts) === matrixTypeTotal(row.counts))
  const canSubmit = Boolean(
    examName.trim()
    && textbookSeriesId
    && props.selectedClassId
    && props.classDetail
    && sessionId
    && hasFilledRow
    && !hasUnbalancedRow
    && !allocationStale
    && questionTotal >= 1
    && questionTotal <= MAX_QUESTIONS
    && !props.isSubmitting,
  )

  const canAllocate = questionQuota >= 1
    && questionQuota <= MAX_QUESTIONS
    && selectedLessons.length > 0

  const allocate = () => {
    if (!canAllocate) return
    const levelByNode = new Map(catalogLessons.flatMap((lesson) => lesson.knowledge.map((item) => [item.nodeId, item.level])))
    const result = allocateLessons(
      selectedLessons.map((lesson) => ({
        lessonId: lesson.lessonId,
        knowledgeNodeIds: lesson.knowledgeNodeIds,
        requirementLevels: lesson.knowledgeNodeIds.map((id) => levelByNode.get(id) ?? null),
      })),
      questionQuota,
      ratios,
    )
    const nextCounts: Record<string, AssignmentMatrixCounts> = {}
    let skipped = 0
    for (const lesson of result) {
      if (lesson.quota === 0) {
        skipped += 1
        continue
      }
      nextCounts[lesson.lessonId] = lesson.counts
    }
    setLessonCounts(nextCounts)
    setSkippedLessonCount(skipped)
    setAllocatedLessons(selectedLessons.map((lesson) => ({
      lessonId: lesson.lessonId,
      knowledgeNodeIds: lesson.knowledgeNodeIds,
    })))
  }

  const setCount = (lessonId: string, key: keyof AssignmentMatrixCounts, value: number) => {
    setLessonCounts((current) => ({
      ...current,
      [lessonId]: { ...(current[lessonId] ?? EMPTY_MATRIX_COUNTS), [key]: value },
    }))
  }

  const editRequirement = (lessonId: string, value: string) => {
    const allocated = allocatedLessons?.find((lesson) => lesson.lessonId === lessonId)
    const lesson = catalogLessons.find((item) => item.lessonId === lessonId)
    const selectedIds = new Set(allocated?.knowledgeNodeIds ?? [])
    const catalog = joinedRequirement(
      (lesson?.knowledge ?? []).filter((item) => selectedIds.has(item.nodeId)).map((item) => item.requirement),
    )?.trim() ?? ''
    setRequirementEdits((current) => {
      const next = { ...current }
      if (!value || value === catalog) delete next[lessonId]
      else next[lessonId] = value
      return next
    })
  }

  const removeRow = (lessonId: string) => {
    const lesson = catalogLessons.find((item) => item.lessonId === lessonId)
    const drop = new Set<string>([lessonId, ...(lesson?.knowledge.map((item) => item.nodeId) ?? [])])
    for (const chapter of treeQuery.data?.chapters ?? []) {
      if (chapter.lessons.some((item) => item.nodeId === lessonId)) drop.add(chapter.nodeId)
    }
    setCheckedKeys((keys) => keys.filter((key) => !drop.has(key)))
    setLessonCounts((current) => {
      const next = { ...current }
      delete next[lessonId]
      return next
    })
    setAllocatedLessons((current) => current?.filter((lesson) => lesson.lessonId !== lessonId) ?? null)
  }

  const submit = async () => {
    if (!canSubmit || !props.selectedClassId || !props.classDetail || !sessionId || !textbookSeriesId) return
    const byId = new Map((allocatedLessons ?? []).map((lesson) => [lesson.lessonId, lesson]))
    const matrix = matrixRows.flatMap((row) => {
      if (matrixTypeTotal(row.counts) === 0 || matrixRowIsUnbalanced(row.counts)) return []
      const lesson = byId.get(row.nodeId)
      if (!lesson) return []
      const edited = requirementEdits[lesson.lessonId]?.trim()
      const catalogLesson = catalogLessons.find((item) => item.lessonId === lesson.lessonId)
      const knowledgeById = new Map((catalogLesson?.knowledge ?? []).map((item) => [item.nodeId, item]))
      return spreadLessonCounts(
        lesson.knowledgeNodeIds,
        row.counts,
        lesson.knowledgeNodeIds.map((id) => knowledgeById.get(id)?.level ?? null),
      )
        .filter((node) => matrixTypeTotal(node.counts) > 0)
        .map((node) => {
          const source = knowledgeById.get(node.knowledgeNodeId)
          const matched = requirementLevelMatches(source?.level, assignedQuestionLevel(node.counts))
          const topic = matched ? edited : (catalogLesson?.name || row.name)
          return {
            knowledgeNodeId: node.knowledgeNodeId,
            ...node.counts,
            ...(topic ? { requirementText: topic } : {}),
          }
        })
    })
    await props.onSubmit({
      examName: examName.trim(),
      classId: props.selectedClassId,
      subjectId: props.classDetail.subject.subjectId,
      gradeId: props.classDetail.gradeLevel,
      sessionId,
      textbookSeriesId,
      matrix,
      totalScore: DEFAULT_TOTAL_SCORE,
    })
  }

  const curriculumNote = seriesQuery.isSuccess && (seriesQuery.data?.length ?? 0) === 0
    ? 'Chưa có cây kiến thức cho môn và khối của lớp này.'
    : null

  return (
    <main className="teacher-exam-import teacher-exam-import--ai">
      <header className="teacher-exam-import__page-head">
        <button type="button" onClick={props.onBack} aria-label="Quay lại"><ArrowLeftOutlined /></button>
        <span>TẠO ĐỀ BẰNG AI</span>
      </header>
      <Splitter
        className="teacher-exam-import__splitter teacher-exam-import__ai-split"
        orientation={narrow ? 'vertical' : 'horizontal'}
      >
        <Splitter.Panel defaultSize={narrow ? '42%' : 320} min={narrow ? 180 : 240} max={narrow ? '70%' : '48%'}>
        <aside className="teacher-exam-import__ai-side">
          <section className="teacher-exam-import__curriculum-side">
            <label>Bộ sách
              <Select
                classNames={{ popup: { root: 'teacher-exam-import__curriculum-select-popup' } }}
                popupMatchSelectWidth
                loading={seriesQuery.isLoading}
                value={textbookSeriesId ?? undefined}
                placeholder={subjectId ? 'Chọn bộ sách' : 'Chọn lớp trước'}
                disabled={!subjectId || seriesQuery.isLoading || (seriesQuery.data?.length ?? 0) === 0}
                options={(seriesQuery.data ?? []).map((item) => ({ value: item.textbookSeriesId, label: item.name, title: item.name }))}
                onChange={(value) => {
                  setTextbookSeriesId(value)
                  setNameQuery('')
                  setExpandedKeys([])
                  setCheckedKeys([])
                  setLessonCounts({})
                  setRequirementEdits({})
                  setAllocatedLessons(null)
                  setSkippedLessonCount(0)
                }}
              />
            </label>
            <div className="teacher-exam-import__curriculum-tree">
              {treeQuery.isLoading && <Spin size="small" />}
              {!treeQuery.isLoading && visibleTree.nodes.length > 0 && (
                <Tree
                  key={textbookSeriesId ?? 'curriculum'}
                  checkable
                  selectable={false}
                  treeData={visibleTree.nodes}
                  checkedKeys={checkedKeys}
                  expandedKeys={shownExpandedKeys}
                  onExpand={(keys) => setExpandedKeys(keys.map(String))}
                  onCheck={(keys) => setCheckedKeys(checkedKeysOf(keys))}
                />
              )}
              {!treeQuery.isLoading && treeData.length === 0 && (
                <small className="teacher-exam-import__field-note">{curriculumNote ?? 'Chọn bộ sách để xem chương và kiến thức.'}</small>
              )}
              {!treeQuery.isLoading && treeData.length > 0 && visibleTree.nodes.length === 0 && (
                <small className="teacher-exam-import__field-note">Không có nội dung khớp.</small>
              )}
            </div>
            <div className="teacher-exam-import__curriculum-search">
              <Input
                allowClear
                placeholder="Lọc theo tên"
                value={nameQuery}
                onChange={(event) => setNameQuery(event.target.value)}
              />
            </div>
          </section>
        </aside>
        </Splitter.Panel>
        <Splitter.Panel min={narrow ? 280 : 520}>
        <div className="teacher-exam-import__ai-main">
        <section className="teacher-exam-import__upload-card">
          <header><span>1</span><div><h2>Nội dung đề</h2><p>Chọn bài ở sidebar, nhập tổng số câu và tỷ lệ. Bấm Phân bổ, rồi sửa những ô chưa hợp lý.</p></div></header>
          <div className="teacher-exam-import__allocation">
            <label>Tổng số câu
              <input
                className="teacher-exam-import__ratio-input"
                inputMode="numeric"
                value={questionQuota || ''}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, '')
                  setQuestionQuota(digits === '' ? 0 : Math.min(MAX_QUESTIONS, Number(digits)))
                }}
              />
            </label>
            <ShareSlider
              title="Mức độ nhận thức"
              labels={['Nhận biết', 'Thông hiểu', 'Vận dụng', 'Vận dụng cao']}
              totalQuestions={questionQuota}
              weights={[ratios.recognize, ratios.understand, ratios.apply, ratios.applyHigh ?? 0]}
              onChange={([recognize, understand, apply, applyHigh]) =>
                setRatios((current) => ({ ...current, recognize, understand, apply, applyHigh }))}
            />
            <TripleShareSlider
              title="Dạng câu"
              labels={['TN', 'DS', 'TL']}
              totalQuestions={questionQuota}
              weights={[ratios.mcq, ratios.trueFalse, ratios.essay]}
              onChange={([mcq, trueFalse, essay]) => setRatios((current) => ({ ...current, mcq, trueFalse, essay }))}
            />
            <Button type="primary" disabled={!canAllocate} onClick={allocate}>Phân bổ</Button>
          </div>
          {matrixRows.length === 0 && textbookSeriesId && treeData.length > 0 && (
            <small className="teacher-exam-import__field-note">Chọn bài ở sidebar rồi bấm Phân bổ.</small>
          )}
          {skippedLessonCount > 0 && (
            <small className="teacher-exam-import__field-note">{skippedLessonCount} bài không nhận câu vì tổng câu nhỏ hơn số bài.</small>
          )}
          {allocationStale && (
            <small className="teacher-exam-import__matrix-error">Lựa chọn bài hoặc yêu cầu đã đổi. Bấm Phân bổ lại trước khi tạo đề.</small>
          )}
          {matrixRows.length > 0 && (
            <AssignmentMatrixTable
              rows={matrixRows}
              onCountChange={setCount}
              onRequirementEdit={editRequirement}
              onRemove={removeRow}
            />
          )}
          {hasUnbalancedRow && (
            <small className="teacher-exam-import__matrix-error">Mỗi dòng phải có tổng mức độ bằng tổng dạng câu.</small>
          )}
          {!hasUnbalancedRow && questionTotal > MAX_QUESTIONS && (
            <small className="teacher-exam-import__matrix-error">Tổng số câu không được quá {MAX_QUESTIONS}.</small>
          )}
        </section>
        <section className="teacher-exam-import__settings-card">
          <header><span>2</span><div><h2>Thông tin bài tập</h2><p>Thông tin môn và khối được lấy theo lớp đã chọn.</p></div></header>
          <label>Tên bài tập
            <Input value={examName} maxLength={255} placeholder="Ví dụ: Kiểm tra chương 1" onChange={(event) => setExamName(event.target.value)} />
          </label>
          <label>Lớp áp dụng
            <Select
              loading={props.isLoadingClasses}
              value={props.selectedClassId ?? undefined}
              placeholder="Chọn lớp học"
              options={props.classes.map((item) => ({ value: item.classId, label: item.className }))}
              onChange={props.onClassChange}
            />
          </label>
          <label>Buổi học
            <Select
              loading={props.isLoadingSessions}
              value={sessionId ?? undefined}
              placeholder={props.selectedClassId ? 'Chọn buổi học tương lai' : 'Chọn lớp trước'}
              disabled={!props.selectedClassId || props.isLoadingSessions}
              options={props.sessions.map((session) => ({
                value: session.sessionId,
                label: `${new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(session.startDateTime))} · ${session.subjectName ?? session.className}`,
              }))}
              onChange={setSessionId}
            />
          </label>
          {props.sessionErrorMessage && <small className="teacher-exam-import__field-error">{props.sessionErrorMessage}</small>}
          {props.selectedClassId && !props.isLoadingSessions && props.sessions.length === 0 && (
            <small className="teacher-exam-import__field-note">Lớp này chưa có buổi học tương lai để tạo đề.</small>
          )}
          <div className="teacher-exam-import__readonly-grid">
            <label>Môn học
              <Input value={props.classDetail?.subject.subjectName ?? ''} readOnly placeholder={props.isLoadingClassDetail ? 'Đang tải...' : 'Chọn lớp trước'} />
            </label>
            <label>Khối
              <Input
                value={props.gradeLevelLabel}
                readOnly
                status={props.gradeLevelError ? 'error' : undefined}
                placeholder={props.isLoadingClassDetail || props.isLoadingGradeLevels
                  ? 'Đang tải...'
                  : props.selectedClassId
                    ? 'Không xác định khối lớp'
                    : 'Chọn lớp trước'}
              />
              {props.gradeLevelError && <small className="teacher-exam-import__field-error">{props.gradeLevelError}</small>}
            </label>
          </div>
          {props.errorMessage && (
            <Alert type="error" showIcon message="Không thể tạo đề bằng AI" description={props.errorMessage} />
          )}
          <AiCreditEstimate estimate={creditEstimate.estimate} />
          <Button
            type="primary"
            size="large"
            icon={props.isSubmitting ? <Spin size="small" /> : <RobotOutlined />}
            disabled={!canSubmit || creditEstimate.insufficient}
            onClick={() => void submit()}
          >
            {props.isSubmitting ? 'Đang gửi yêu cầu...' : 'Tạo đề bằng AI'}
          </Button>
        </section>
        </div>
        </Splitter.Panel>
      </Splitter>
    </main>
  )
}
