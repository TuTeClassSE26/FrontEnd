import { useMemo, useState } from 'react'
import { CheckCircleFilled, DeleteOutlined, PlusOutlined, SwapOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { Alert, App, Button, Checkbox, Empty, Input, Modal, Popconfirm, Segmented, Select, Skeleton, Tabs, Tag, Tooltip } from 'antd'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useActivityBank, useActivityQuestions } from '../../hooks/useLearningPathQueries'
import type { BankQuestionPick, CognitiveLevelName, LearningActivity, QuizQuestionView } from '../../types/learningPathApi.types'
import { levelLabel } from '../../utils/learningPathPresentation'
import { LearningPathRichText } from '../shared/LearningPathRichText'

const LEVELS: CognitiveLevelName[] = ['Recognize', 'Understand', 'Apply', 'ApplyHigh']

interface Props {
  pathId: string
  /** Editing a template of the library instead of a path. */
  templateId?: string
  /** The activity as it is in the latest path detail (refreshed after every change). */
  activity: LearningActivity | null
  onClose: () => void
}

/** Pure, exported for tests: hides what the teacher filtered out, keeps the order the API sends (best picks first). */
export function filterBank(
  questions: BankQuestionPick[],
  filter: { level: CognitiveLevelName | 'ALL'; knowledgeId: string | null; hideUsed: boolean; hideSeen: boolean },
): BankQuestionPick[] {
  return questions.filter(
    (q) =>
      !q.inActivity &&
      (filter.level === 'ALL' || q.level === filter.level) &&
      (!filter.knowledgeId || q.knowledgeNodeId === filter.knowledgeId) &&
      (!filter.hideUsed || !q.usedElsewhereInPath) &&
      (!filter.hideSeen || !q.seenByStudent),
  )
}

/** Only single-answer MCQs appear in the quiz matching game ("Nối câu"), so only they get a short answer. */
export function canMatch(q: QuizQuestionView): boolean {
  return q.type.toUpperCase() === 'MCQ' && q.options.filter((o) => o.isCorrect).length === 1
}

const MAX_MATCH_TEXT = 200

/** "Đáp án ngắn để nối": what the right column of the matching game shows instead of the full correct option. */
function MatchTextField({
  question,
  disabled,
  onSave,
}: {
  question: QuizQuestionView
  disabled: boolean
  onSave: (text: string | null) => Promise<unknown>
}) {
  const saved = question.matchText ?? ''
  const [value, setValue] = useState(saved)
  const changed = value.trim() !== saved
  const id = `lp-match-${question.id}`
  return (
    <div className="lp-qm-match">
      <label htmlFor={id} className="lp-live-muted">
        Đáp án ngắn để nối
      </label>
      <Input
        id={id}
        size="small"
        maxLength={MAX_MATCH_TEXT}
        value={value}
        placeholder="Để trống = dùng đáp án đúng đầy đủ"
        onChange={(e) => setValue(e.target.value)}
        onPressEnter={() => changed && void onSave(value.trim() || null)}
      />
      <Button size="small" disabled={disabled || !changed} onClick={() => void onSave(value.trim() || null)}>
        Lưu
      </Button>
    </div>
  )
}

/**
 * Questions of one test / quiz. How the bank works, in the teacher's words:
 * the system fills only the missing slots, level by level as the blueprint asks, never reusing a question already in
 * the path and preferring ones the student has not done; the teacher can then swap or remove any question, or pick
 * questions by hand from the same lesson's bank.
 */
export function TeacherActivityQuestions({ pathId, templateId, activity, onClose }: Props) {
  const { message } = App.useApp()
  const activityId = activity?.activityId ?? null
  const bank = useActivityBank(activityId, templateId)
  const { add, fill, swap, resize, matchText } = useActivityQuestions(pathId, activityId, templateId)
  const [tab, setTab] = useState<'current' | 'bank'>('current')
  const [level, setLevel] = useState<CognitiveLevelName | 'ALL'>('ALL')
  const [knowledgeId, setKnowledgeId] = useState<string | null>(null)
  const [hideUsed, setHideUsed] = useState(true)
  const [hideSeen, setHideSeen] = useState(false)
  const [picked, setPicked] = useState<string[]>([])

  const questions = activity?.content.questions ?? []
  const have = questions.length
  const missing = activity?.missingItemCount ?? 0
  const knowledgeOptions = useMemo(() => {
    const map = new Map<string, string>()
    for (const q of bank.data?.questions ?? []) map.set(q.knowledgeNodeId, q.knowledgeName ?? 'Kiến thức')
    return [...map.entries()].map(([value, label]) => ({ value, label }))
  }, [bank.data])
  const shown = useMemo(
    () => filterBank(bank.data?.questions ?? [], { level, knowledgeId, hideUsed, hideSeen }),
    [bank.data, level, knowledgeId, hideUsed, hideSeen],
  )
  const busy = add.isPending || fill.isPending || swap.isPending || resize.isPending || matchText.isPending

  async function run<T>(action: () => Promise<T>, done: string | ((result: T) => string), fail: string) {
    try {
      const result = await action()
      message.success(typeof done === 'function' ? done(result) : done)
      return result
    } catch (error) {
      message.error(getApiErrorMessage(error, fail))
      return undefined
    }
  }

  const levelLine = LEVELS.filter((l) => (bank.data?.wanted[l] ?? 0) > 0 || (bank.data?.current[l] ?? 0) > 0).map((l) => {
    const want = bank.data?.wanted[l] ?? 0
    const now = bank.data?.current[l] ?? 0
    return (
      <Tag key={l} color={now >= want ? 'success' : 'warning'}>
        {levelLabel[l]} {now}/{want}
      </Tag>
    )
  })

  return (
    <Modal
      open={Boolean(activity)}
      rootClassName="lp-modal"
      zIndex={1500}
      title={activity ? `Câu hỏi: ${activity.title}` : ''}
      width={980}
      footer={null}
      destroyOnHidden
      onCancel={() => {
        setPicked([])
        onClose()
      }}
    >
      {activity && (
        <div className="lp-qm">
          <div className="lp-qm-summary">
            <div className="lp-qm-count">
              <b>
                {have}/{activity.requestedItemCount} câu
              </b>
              {missing > 0 ? <Tag color="warning">Thiếu {missing}</Tag> : <Tag color="success">Đủ câu</Tag>}
              {levelLine}
            </div>
            <div className="lp-live-actions lp-live-actions--start">
              {missing > 0 && (
                <Tooltip title="Chỉ điền vào chỗ còn thiếu, đúng mức độ theo ma trận, không lấy câu đã có trong lộ trình, ưu tiên câu học sinh chưa làm.">
                  <Button
                    type="primary"
                    icon={<ThunderboltOutlined />}
                    loading={fill.isPending}
                    disabled={busy}
                    onClick={() =>
                      void run(
                        () => fill.mutateAsync(),
                        (r) =>
                          r.itemsAdded === 0
                            ? 'Kho không còn câu phù hợp. Chọn tay ở tab Thêm từ kho hoặc giảm số câu.'
                            : `Đã điền ${r.itemsAdded} câu${r.stillMissing > 0 ? `, còn thiếu ${r.stillMissing}` : ''}.`,
                        'Không điền được từ kho.',
                      )
                    }
                  >
                    Tự điền {missing} câu thiếu từ kho
                  </Button>
                </Tooltip>
              )}
              {missing > 0 && have > 0 && (
                <Popconfirm
                  title={`Giữ nhiệm vụ ở ${have} câu?`}
                  description="Nhiệm vụ sẽ không còn bị tính là thiếu câu."
                  okText="Giữ"
                  cancelText="Huỷ"
                  onConfirm={() => void run(() => resize.mutateAsync(have), `Nhiệm vụ còn ${have} câu.`, 'Không đổi được số câu.')}
                >
                  <Button disabled={busy}>Giữ {have} câu hiện có</Button>
                </Popconfirm>
              )}
            </div>
          </div>

          <Tabs
            activeKey={tab}
            onChange={(key) => setTab(key as 'current' | 'bank')}
            items={[
              {
                key: 'current',
                label: `Câu đang dùng (${have})`,
                children:
                  have === 0 ? (
                    <Empty description="Chưa có câu nào. Bấm Tự điền hoặc chọn ở tab Thêm từ kho." />
                  ) : (
                    <ol className="lp-qm-list">
                      {questions.map((q, i) => (
                        <li key={q.id} className="lp-qm-item">
                          <div className="lp-qm-item-head">
                            <span className="lp-live-tags">
                              <b>Câu {i + 1}</b>
                              <Tag>{levelLabel[q.level] ?? q.level}</Tag>
                              {q.source === 'AI' && <Tag color="purple">AI tạo</Tag>}
                              {q.source === 'BANK' && <Tag color="blue">Kho đề</Tag>}
                            </span>
                            <span className="lp-live-activity-tools">
                              <Tooltip title="Đổi sang câu khác cùng mức độ trong kho">
                                <Button
                                  size="small"
                                  icon={<SwapOutlined />}
                                  disabled={busy}
                                  onClick={() =>
                                    void run(
                                      () => swap.mutateAsync({ questionIds: [q.id], refill: true }),
                                      'Đã đổi câu.',
                                      'Không đổi được câu.',
                                    )
                                  }
                                >
                                  Đổi
                                </Button>
                              </Tooltip>
                              <Popconfirm
                                title="Bỏ câu này?"
                                description="Nhiệm vụ sẽ thiếu 1 câu cho tới khi bạn điền thêm."
                                okText="Bỏ"
                                cancelText="Huỷ"
                                onConfirm={() =>
                                  void run(() => swap.mutateAsync({ questionIds: [q.id], refill: false }), 'Đã bỏ câu.', 'Không bỏ được câu.')
                                }
                              >
                                <Button size="small" danger icon={<DeleteOutlined />} disabled={busy}>
                                  Bỏ
                                </Button>
                              </Popconfirm>
                            </span>
                          </div>
                          <LearningPathRichText text={q.content} />
                          <ul className="lp-live-options">
                            {q.options.map((o) => (
                              <li key={o.id} className={o.isCorrect ? 'is-correct' : undefined}>
                                {o.isCorrect && <CheckCircleFilled aria-label="Đáp án đúng" />}
                                <LearningPathRichText text={o.content} />
                              </li>
                            ))}
                          </ul>
                          {activity.kind === 'QUIZ' && canMatch(q) && (
                            <MatchTextField
                              key={`${q.id}:${q.matchText ?? ''}`}
                              question={q}
                              disabled={busy}
                              onSave={(text) =>
                                run(
                                  () => matchText.mutateAsync({ questionId: q.id, text }),
                                  text ? 'Đã lưu đáp án ngắn cho trò nối.' : 'Trò nối dùng lại đáp án đầy đủ.',
                                  'Không lưu được đáp án ngắn.',
                                )
                              }
                            />
                          )}
                        </li>
                      ))}
                    </ol>
                  ),
              },
              {
                key: 'bank',
                label: `Thêm từ kho${bank.data ? ` (${filterBank(bank.data.questions, { level: 'ALL', knowledgeId: null, hideUsed: false, hideSeen: false }).length})` : ''}`,
                children: bank.isLoading ? (
                  <Skeleton active />
                ) : bank.isError ? (
                  <Alert type="error" showIcon message={getApiErrorMessage(bank.error, 'Không tải được kho đề.')} />
                ) : (
                  <div className="lp-qm-bank">
                    <p className="lp-live-muted">
                      Kho gồm các câu trắc nghiệm trong đề bạn đã giao, đã gắn kiến thức thuộc bài này. Câu tốt nhất (chưa dùng, học sinh chưa làm)
                      xếp trước.
                    </p>
                    <div className="lp-qm-filters">
                      <Segmented<CognitiveLevelName | 'ALL'>
                        value={level}
                        onChange={setLevel}
                        options={[{ label: 'Tất cả', value: 'ALL' }, ...LEVELS.map((l) => ({ label: levelLabel[l], value: l }))]}
                      />
                      <Select
                        allowClear
                        placeholder="Mọi kiến thức"
                        aria-label="Lọc theo kiến thức"
                        className="lp-qm-knowledge"
                        value={knowledgeId ?? undefined}
                        onChange={(v) => setKnowledgeId(v ?? null)}
                        options={knowledgeOptions}
                      />
                      <Checkbox checked={hideUsed} onChange={(e) => setHideUsed(e.target.checked)}>
                        Ẩn câu đã dùng trong lộ trình
                      </Checkbox>
                      <Checkbox checked={hideSeen} onChange={(e) => setHideSeen(e.target.checked)}>
                        Ẩn câu học sinh đã làm
                      </Checkbox>
                    </div>
                    {shown.length === 0 ? (
                      <Empty description="Không có câu phù hợp với bộ lọc. Gắn kiến thức cho câu trong đề cũ để kho có thêm câu." />
                    ) : (
                      <ul className="lp-qm-list">
                        {shown.map((q) => {
                          const on = picked.includes(q.bankQuestionId)
                          const toggle = () =>
                            setPicked((p) => (on ? p.filter((id) => id !== q.bankQuestionId) : [...p, q.bankQuestionId]))
                          return (
                            <li
                              key={q.bankQuestionId}
                              className={`lp-qm-item is-pickable${on ? ' is-picked' : ''}`}
                              onClick={toggle}
                            >
                              <div className="lp-qm-item-head">
                                <span className="lp-live-tags">
                                  <Checkbox
                                    checked={on}
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={toggle}
                                    aria-label={`Chọn câu: ${q.content.slice(0, 60)}`}
                                  />
                                  <Tag>{levelLabel[q.level] ?? q.level}</Tag>
                                  {q.knowledgeName && <span className="lp-live-muted">{q.knowledgeName}</span>}
                                </span>
                                <span className="lp-live-tags">
                                  {q.isShared && <Tag color="blue">Kho chung</Tag>}
                                  {q.usedElsewhereInPath && <Tag color="orange">Đã dùng ở nhiệm vụ khác</Tag>}
                                  {q.seenByStudent && <Tag color="gold">Học sinh đã làm</Tag>}
                                </span>
                              </div>
                              <LearningPathRichText text={q.content} />
                              <ul className="lp-live-options">
                                {q.options.map((o) => (
                                  <li key={o.id} className={o.isCorrect ? 'is-correct' : undefined}>
                                    {o.isCorrect && <CheckCircleFilled aria-label="Đáp án đúng" />}
                                    <LearningPathRichText text={o.content} />
                                  </li>
                                ))}
                              </ul>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                    <div className="lp-qm-footer">
                      <span className="lp-live-muted">
                        Đã chọn {picked.length} câu
                        {picked.length > missing && missing >= 0 ? ` · nhiệm vụ sẽ tăng lên ${have + picked.length} câu` : ''}
                      </span>
                      <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        disabled={picked.length === 0 || busy}
                        loading={add.isPending}
                        onClick={async () => {
                          const ok = await run(() => add.mutateAsync(picked), `Đã thêm ${picked.length} câu.`, 'Không thêm được câu.')
                          if (ok) {
                            setPicked([])
                            setTab('current')
                          }
                        }}
                      >
                        Thêm {picked.length || ''} câu đã chọn
                      </Button>
                    </div>
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}
    </Modal>
  )
}
