import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { CheckCircleFilled, WarningFilled } from '@ant-design/icons'
import { Alert, Button, Collapse, Modal, Space, Spin, Tag, message } from 'antd'
import { useEffect, useRef, useState } from 'react'
import { confirmAndRegradeApi, getRubricApi, saveRubricApi } from '../../api/essayGrading.api'
import type { Rubric } from '../../types/essayGrading.types'
import { RubricEditor } from '../rubric/RubricEditor'

export interface ReviewQuestion {
  questionId: string
  label: string
  content: string
  score: number
}

interface BatchRubricReviewModalProps {
  open: boolean
  assignmentId: string
  questions: ReviewQuestion[]
  /** Called after every rubric is saved and locked. `startGrading` is true for the one-click path. */
  onConfirmed: (startGrading: boolean) => void
  onClose: () => void
}

const SCORE_EPSILON = 0.01
const EMPTY_GUID = /^0{8}-0{4}-0{4}-0{4}-0{12}$/

const sumSteps = (rubric: Rubric | null | undefined) =>
  (rubric?.steps ?? []).reduce((total, step) => total + (Number(step.maxScore) || 0), 0)

/**
 * One place to review the rubrics AI just drafted: every question is a collapsed row, opening it
 * reuses the regular rubric editor, and a single button locks all of them (optionally starting grading).
 */
export function BatchRubricReviewModal({ open, assignmentId, questions, onConfirmed, onClose }: BatchRubricReviewModalProps) {
  const [loading, setLoading] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [fetched, setFetched] = useState<Record<string, Rubric | null>>({})
  const latest = useRef<Record<string, Rubric>>({})
  const [edited, setEdited] = useState<Record<string, true>>({})
  const [, forceRender] = useState(0)
  const questionKey = questions.map((question) => question.questionId).join('|')

  useEffect(() => {
    if (!open || questions.length === 0) return
    let cancelled = false
    setLoading(true)
    setLoadError(null)
    latest.current = {}
    setEdited({})
    void Promise.all(questions.map(async (question) => [question.questionId, await getRubricApi(assignmentId, question.questionId)] as const))
      .then((entries) => {
        if (!cancelled) setFetched(Object.fromEntries(entries))
      })
      .catch((error) => {
        if (!cancelled) setLoadError(getApiErrorMessage(error, 'Không tải được barem vừa tạo.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
    // questionKey captures the question ids; questions itself is a new array every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, assignmentId, questionKey])

  const currentRubric = (questionId: string) => latest.current[questionId] ?? fetched[questionId] ?? null
  const mismatched = questions.filter((question) => {
    const rubric = currentRubric(question.questionId)
    return !rubric || Math.abs(sumSteps(rubric) - question.score) > SCORE_EPSILON
  })
  const missing = questions.filter((question) => !currentRubric(question.questionId))

  const confirmAll = async (startGrading: boolean) => {
    if (confirming) return
    setConfirming(true)
    const failures: string[] = []
    for (const question of questions) {
      const rubric = currentRubric(question.questionId)
      if (!rubric) {
        failures.push(question.label)
        continue
      }
      try {
        let rubricId = rubric.rubricId
        let official = rubric.isOfficial
        // A rubric stored with an empty id cannot be locked; saving it once gives it a real id.
        const needsId = !rubricId || EMPTY_GUID.test(rubricId) || rubricId.startsWith('rubric-')
        if (edited[question.questionId] || needsId) {
          const saved = await saveRubricApi({
            rubricId: needsId ? null : rubricId,
            assignmentId,
            questionId: question.questionId,
            isOfficial: false,
            sessionInfo: rubric.sessionInfo ? { ...rubric.sessionInfo } : null,
            steps: rubric.steps,
            methods: rubric.methods,
            finalAnswer: rubric.finalAnswer,
            finalAnswerSource: rubric.finalAnswerSource,
            solutionMethodName: rubric.solutionMethodName,
            coreConcept: rubric.coreConcept,
            strategySteps: rubric.strategySteps,
            commonPitfalls: rubric.commonPitfalls,
            reviewWarnings: rubric.reviewWarnings ?? [],
          })
          rubricId = saved.rubricId
          official = false
        }
        if (!official) {
          const result = await confirmAndRegradeApi(rubricId, false)
          if (!result.isOfficial) throw new Error('Máy chủ chưa xác nhận barem chính thức.')
        }
      } catch (error) {
        failures.push(`${question.label}: ${getApiErrorMessage(error, 'không chốt được')}`)
      }
    }
    setConfirming(false)

    if (failures.length > 0) {
      void message.error(`Chưa chốt được ${failures.length} câu — ${failures.join('; ')}`)
      return
    }
    void message.success(`Đã chốt barem ${questions.length} câu.`)
    onConfirmed(startGrading)
  }

  const items = questions.map((question) => {
    const rubric = currentRubric(question.questionId)
    const total = sumSteps(rubric)
    const balanced = Boolean(rubric) && Math.abs(total - question.score) <= SCORE_EPSILON
    return {
      key: question.questionId,
      label: (
        <Space wrap>
          <strong>{question.label}</strong>
          <span>{rubric ? `${rubric.steps.length} bước` : 'Chưa có barem'}</span>
          <Tag color={balanced ? 'green' : 'orange'} icon={balanced ? <CheckCircleFilled /> : <WarningFilled />}>
            {total.toLocaleString('vi-VN')}/{question.score.toLocaleString('vi-VN')} điểm
          </Tag>
          {edited[question.questionId] ? <Tag color="blue">Đã chỉnh sửa</Tag> : null}
        </Space>
      ),
      forceRender: false,
      children: (
        <RubricEditor
          assignmentId={assignmentId}
          questionId={question.questionId}
          questionContent={question.content}
          maxScore={question.score}
          initialRubric={fetched[question.questionId] ?? null}
          isReadOnly
          hideLockAction
          onStartEdit={() => setEdited((previous) => (previous[question.questionId] ? previous : { ...previous, [question.questionId]: true }))}
          onRubricChange={(next) => {
            latest.current[question.questionId] = next
            forceRender((version) => version + 1)
          }}
        />
      ),
    }
  })

  const blockedReason = missing.length > 0
    ? `${missing.map((question) => question.label).join(', ')} chưa có barem`
    : mismatched.length > 0
      ? `Tổng điểm các bước chưa khớp thang điểm: ${mismatched.map((question) => question.label).join(', ')}`
      : null

  return (
    <Modal
      open={open}
      onCancel={onClose}
      centered
      width={780}
      title={<span style={{ fontFamily: 'var(--tc-font-heading)', fontWeight: 800, color: '#073d7b' }}>{`Barem AI vừa tạo (${questions.length} câu)`}</span>}
      destroyOnHidden
      maskClosable={!confirming}
      styles={{
        container: { borderRadius: 20, background: '#fffdfb', border: '1px solid #efd8b6', boxShadow: '0 20px 50px rgba(7,61,123,.16)' },
        body: { maxHeight: '65vh', overflowY: 'auto' },
      }}
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {blockedReason ? <Alert type="warning" showIcon title={blockedReason} /> : null}
          <div style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 8 }}>
            <Button onClick={onClose} disabled={confirming} style={{ borderRadius: 10, fontWeight: 600 }}>Để sau</Button>
            <Button
              loading={confirming}
              disabled={loading || Boolean(blockedReason)}
              onClick={() => void confirmAll(false)}
              style={{ borderRadius: 10, fontWeight: 600, borderColor: '#073d7b', color: '#073d7b' }}
            >
              Chốt barem
            </Button>
            <Button
              type="primary"
              loading={confirming}
              disabled={loading || Boolean(blockedReason)}
              onClick={() => void confirmAll(true)}
              style={{ borderRadius: 10, fontWeight: 600, background: '#ea580c', borderColor: '#ea580c' }}
            >
              Chốt & chấm cả lớp
            </Button>
          </div>
        </div>
      }
    >
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 12 }}
        title="AI đề xuất rubric. Xem và chỉnh từng câu, rồi bấm Chốt để áp dụng cho cả lớp." />
      {loadError ? <Alert type="error" showIcon title={loadError} /> : null}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 32 }}><Spin /></div>
      ) : (
        <Collapse accordion items={items} defaultActiveKey={questions.length === 1 ? questions[0]?.questionId : undefined} />
      )}
    </Modal>
  )
}
