import { useState } from 'react'
import { CheckOutlined, DeleteOutlined, EditOutlined, MoreOutlined, PlusOutlined, RobotOutlined } from '@ant-design/icons'
import { Alert, App, Button, Checkbox, Dropdown, Empty, Input, Modal, Select, Skeleton, Tag, Tooltip } from 'antd'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { AssignmentRichTextEditor } from '@/shared/components/question-content/rich-editor/AssignmentRichTextEditor'
import { useKnowledgeCardEdit, useKnowledgeCards } from '../../hooks/useLearningPathQueries'
import type { KnowledgeCard, KnowledgeCardPayload } from '../../types/learningPathApi.types'
import { LearningPathRichText } from '../shared/LearningPathRichText'

export interface CardLessonOption {
  lessonNodeId: string
  name: string
}

interface Props {
  open: boolean
  /** Lessons the teacher can pick from (the lesson stages of the path). */
  lessons: CardLessonOption[]
  /** Rebuilds the path's untouched flashcard / matching tasks from the approved cards; absent = read-only path. */
  onApply?: () => Promise<boolean>
  applying?: boolean
  onClose: () => void
}

type CardForm = Omit<KnowledgeCardPayload, 'isApproved'> & { cardId?: string; isApproved: boolean; readOnly?: boolean }

const LIMITS = { term: 300, definition: 600, matchText: 200, blankKeyword: 100, note: 600, hint: 300 }

/**
 * Pure, exported for tests: client-side checks that mirror the API (LearningKnowledgeCardService.Apply).
 * Returns the first problem, or null.
 */
export function cardFormError(form: Pick<CardForm, 'term' | 'definition' | 'blankKeyword'>): string | null {
  const term = form.term.trim()
  const definition = form.definition.trim()
  if (!term) return 'Nhập thuật ngữ.'
  if (!definition) return 'Nhập định nghĩa.'
  const keyword = form.blankKeyword?.trim()
  if (keyword && (!definition.toLowerCase().includes(keyword.toLowerCase()) || keyword.length >= definition.length))
    return 'Từ khoá để điền phải nằm trong định nghĩa và ngắn hơn định nghĩa.'
  return null
}

const empty = (knowledgeNodeId: string): CardForm => ({
  knowledgeNodeId,
  term: '',
  definition: '',
  matchText: '',
  blankKeyword: '',
  example: '',
  commonMistake: '',
  hint: '',
  isApproved: true,
})

const fromCard = (c: KnowledgeCard, readOnly = false): CardForm => ({
  readOnly,
  cardId: c.cardId,
  knowledgeNodeId: c.knowledgeNodeId,
  term: c.term,
  definition: c.definition,
  matchText: c.matchText ?? '',
  blankKeyword: c.blankKeyword ?? '',
  example: c.example ?? '',
  commonMistake: c.commonMistake ?? '',
  hint: c.hint ?? '',
  isApproved: c.isApproved,
})

const orNull = (text: string | null | undefined) => (text?.trim() ? text.trim() : null)

/**
 * "Kho thẻ kiến thức": the teacher's cards per knowledge node of a lesson. One card feeds three games of every path:
 * flashcard (term ↔ definition), matching (term ↔ short text) and fill-in-the-blank (the keyword blanked out).
 * AI only drafts; drafts reach a path once approved.
 */
export function TeacherKnowledgeCards({ open, lessons, onApply, applying, onClose }: Props) {
  const { message, modal } = App.useApp()
  const [chosen, setChosen] = useState<string | null>(null)
  const lessonId = chosen ?? lessons[0]?.lessonNodeId ?? null
  const cards = useKnowledgeCards(open ? lessonId : null)
  const { save, remove, approve, draft } = useKnowledgeCardEdit(lessonId)
  const [form, setForm] = useState<CardForm | null>(null)

  const drafts = (cards.data?.knowledge ?? []).flatMap((k) => k.cards).filter((c) => !c.isApproved && !c.isShared)
  const busy = save.isPending || remove.isPending || approve.isPending || draft.isPending

  async function run<T>(action: () => Promise<T>, done: string | ((r: T) => string), fail: string) {
    try {
      const result = await action()
      message.success(typeof done === 'function' ? done(result) : done)
      return true
    } catch (error) {
      message.error(getApiErrorMessage(error, fail))
      return false
    }
  }

  async function submit() {
    if (!form) return
    const problem = cardFormError(form)
    if (problem) {
      message.warning(problem)
      return
    }
    const payload: KnowledgeCardPayload = {
      knowledgeNodeId: form.knowledgeNodeId,
      term: form.term.trim(),
      definition: form.definition.trim(),
      matchText: orNull(form.matchText),
      blankKeyword: orNull(form.blankKeyword),
      example: orNull(form.example),
      commonMistake: orNull(form.commonMistake),
      hint: orNull(form.hint),
      isApproved: form.isApproved,
    }
    if (await run(() => save.mutateAsync({ cardId: form.cardId, payload }), form.cardId ? 'Đã lưu thẻ.' : 'Đã thêm thẻ.', 'Không lưu được thẻ.'))
      setForm(null)
  }

  const field = (key: keyof CardForm, label: string, max: number, multiline = false, placeholder?: string, rich = false) => {
    const id = `lp-kc-${key}`
    const value = (form?.[key] as string | undefined) ?? ''
    const onChange = (v: string) => setForm((f) => (f ? { ...f, [key]: v } : f))
    // Same editor as the assignment import: type or compose a formula and see it rendered while editing.
    if (rich)
      return (
        <div className="lp-live-field lp-kc-rich">
          <span>{label}</span>
          <AssignmentRichTextEditor label={label} value={value} onChange={onChange} compact enableAttachments={false} readOnly={form?.readOnly} />
        </div>
      )
    return (
      <label className="lp-live-field" htmlFor={id}>
        <span>{label}</span>
        {multiline ? (
          <Input.TextArea id={id} rows={2} maxLength={max} value={value} readOnly={form?.readOnly} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
        ) : (
          <Input id={id} maxLength={max} value={value} readOnly={form?.readOnly} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
        )}
      </label>
    )
  }

  return (
    <Modal
      open={open}
      rootClassName="lp-modal lp-cards-modal lp-hero-modal"
      zIndex={1500}
      title={
        <span className="lp-detail-title">
          <img src="/assets/learning-path/roadmap-icon.svg" alt="" width={40} height={40} /> Kho thẻ kiến thức
        </span>
      }
      width={1100}
      onCancel={onClose}
      destroyOnHidden
      footer={
        <>
          <Button onClick={onClose}>Đóng</Button>
          {onApply && (
            <Tooltip title="Dựng lại các nhiệm vụ thẻ ghi nhớ / nối câu học sinh chưa làm từ các thẻ đã duyệt. Khi công bố hệ thống cũng tự làm bước này.">
              <Button type="primary" loading={applying} disabled={busy} onClick={() => void onApply()}>
                Áp dụng vào lộ trình
              </Button>
            </Tooltip>
          )}
        </>
      }
    >
      <div className="lp-kc lp-kc-body">
        <div className="lp-kc-head">
          {lessons.length > 1 ? (
            <Select
              aria-label="Chọn bài học"
              value={lessonId ?? undefined}
              onChange={setChosen}
              options={lessons.map((l) => ({ value: l.lessonNodeId, label: l.name }))}
              style={{ width: 460, maxWidth: '100%' }}
            />
          ) : (
            <b>{lessons[0]?.name}</b>
          )}
          <span className="lp-live-actions lp-live-actions--start">
            <Tooltip title="AI soạn thẻ theo yêu cầu cần đạt của từng kiến thức. Thẻ nháp cần bạn duyệt.">
              <Button
                icon={<RobotOutlined />}
                loading={draft.isPending}
                disabled={busy || !lessonId}
                onClick={() =>
                  void run(
                    () => draft.mutateAsync(),
                    (r) => (r.created > 0 ? `AI đã soạn ${r.created} thẻ. Kiểm tra rồi duyệt.` : 'AI không có thẻ mới (trùng với thẻ đã có).'),
                    'AI chưa soạn được thẻ.',
                  )
                }
              >
                AI soạn thẻ
              </Button>
            </Tooltip>
            {drafts.length > 0 && (
              <Button
                icon={<CheckOutlined />}
                loading={approve.isPending}
                disabled={busy}
                onClick={() => void run(() => approve.mutateAsync(drafts.map((c) => c.cardId)), (n) => `Đã duyệt ${n} thẻ.`, 'Không duyệt được thẻ.')}
              >
                Duyệt {drafts.length} thẻ chờ duyệt
              </Button>
            )}
          </span>
        </div>

        {lessons.length === 0 ? (
          <Empty description="Lộ trình chưa có bài học nào." />
        ) : cards.isLoading ? (
          <Skeleton active />
        ) : cards.isError ? (
          <Alert type="error" showIcon message={getApiErrorMessage(cards.error, 'Không tải được thẻ kiến thức.')} />
        ) : (cards.data?.knowledge.length ?? 0) === 0 ? (
          <Empty description="Bài này chưa có nút kiến thức nào trong chương trình." />
        ) : (
          cards.data!.knowledge.map((k) => (
            <section key={k.knowledgeNodeId} className="lp-kc-node" aria-label={k.name}>
              <div className="lp-kc-node-head">
                <span>
                  <b>{k.name}</b>
                  {k.requirement && <span className="lp-live-muted"> · {k.requirement}</span>}
                </span>
                <Button size="small" icon={<PlusOutlined />} disabled={busy} onClick={() => setForm(empty(k.knowledgeNodeId))}>
                  Thêm thẻ
                </Button>
              </div>
              {k.cards.length === 0 ? (
                <span className="lp-live-muted">Chưa có thẻ: lộ trình dùng yêu cầu cần đạt của chương trình cho kiến thức này.</span>
              ) : (
                <ul className="lp-kc-cards">
                  {k.cards.map((c, index) => (
                    <li
                      key={c.cardId}
                      className={`lp-kc-card${c.isApproved ? '' : ' is-draft'}`}
                      role="button"
                      tabIndex={0}
                      aria-label={`Xem thẻ ${c.term}`}
                      onClick={() => setForm(fromCard(c, c.isShared))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && e.target === e.currentTarget) setForm(fromCard(c, c.isShared))
                      }}
                    >
                      <span className="lp-kc-num">{index + 1}</span>
                      <div className="lp-kc-col">
                        <div className="lp-kc-box">
                          <LearningPathRichText text={c.term} className="lp-live-strong" />
                        </div>
                        <span className="lp-kc-label">Mặt trước</span>
                      </div>
                      <div className="lp-kc-col">
                        <div className="lp-kc-box">
                          <LearningPathRichText text={c.definition} />
                        </div>
                        <span className="lp-kc-label">
                          Mặt sau
                          {c.isShared && (
                            <Tooltip title="Thẻ của kho chung, dùng cho mọi giáo viên. Không sửa được; thêm thẻ riêng nếu cần cách diễn đạt khác.">
                              <Tag color="blue">Kho chung</Tag>
                            </Tooltip>
                          )}
                          {!c.isApproved && <Tag color="warning">Nháp</Tag>}
                          {c.source === 'AI' && <Tag color="purple">AI</Tag>}
                        </span>
                      </div>
                      {!c.isShared ? (
                        <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                        <Dropdown
                          trigger={['click']}
                          menu={{
                            items: [
                              ...(!c.isApproved ? [{ key: 'approve', icon: <CheckOutlined />, label: 'Duyệt' }] : []),
                              { key: 'edit', icon: <EditOutlined />, label: 'Sửa' },
                              { key: 'delete', icon: <DeleteOutlined />, danger: true, label: 'Xoá' },
                            ],
                            onClick: ({ key }) => {
                              if (key === 'approve') void run(() => approve.mutateAsync([c.cardId]), 'Đã duyệt thẻ.', 'Không duyệt được thẻ.')
                              else if (key === 'edit') setForm(fromCard(c))
                              else
                                modal.confirm({
                                  title: 'Xoá thẻ này?',
                                  okText: 'Xoá',
                                  okButtonProps: { danger: true },
                                  cancelText: 'Huỷ',
                                  zIndex: 1700,
                                  onOk: () => run(() => remove.mutateAsync(c.cardId), 'Đã xoá thẻ.', 'Không xoá được thẻ.'),
                                })
                            },
                          }}
                        >
                          <Button type="text" icon={<MoreOutlined />} disabled={busy} aria-label={`Thao tác với thẻ ${c.term}`} />
                        </Dropdown>
                        </span>
                      ) : (
                        <span />
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))
        )}
      </div>

      <Modal
        open={Boolean(form)}
        rootClassName="lp-modal"
        zIndex={1600}
        width={760}
        title={form?.readOnly ? 'Chi tiết thẻ' : form?.cardId ? 'Sửa thẻ' : 'Thêm thẻ'}
        okText="Lưu"
        okButtonProps={{ style: form?.readOnly ? { display: 'none' } : undefined }}
        cancelText="Huỷ"
        confirmLoading={save.isPending}
        onOk={() => void submit()}
        onCancel={() => setForm(null)}
        destroyOnHidden
      >
        {form && (
          <div className="lp-kc-form lp-kc-form--modal">
            {field('term', 'Mặt trước (thuật ngữ)', LIMITS.term, false, undefined, true)}
            {field('definition', 'Mặt sau (định nghĩa)', LIMITS.definition, true, undefined, true)}
            <div className="lp-live-grid">
              {field('matchText', 'Đáp án ngắn để nối (tuỳ chọn)', LIMITS.matchText, false, 'Để trống = dùng định nghĩa')}
              {field('blankKeyword', 'Từ khoá để điền (tuỳ chọn)', LIMITS.blankKeyword, false, 'Phải có trong định nghĩa')}
            </div>
            {field('example', 'Ví dụ (tuỳ chọn)', LIMITS.note, true)}
            {field('commonMistake', 'Lỗi hay gặp (tuỳ chọn)', LIMITS.note, true)}
            {field('hint', 'Gợi ý (tuỳ chọn)', LIMITS.hint)}
            <Checkbox disabled={form.readOnly} checked={form.isApproved} onChange={(e) => setForm((f) => (f ? { ...f, isApproved: e.target.checked } : f))}>
              Đã duyệt (đưa vào lộ trình)
            </Checkbox>
          </div>
        )}
      </Modal>
    </Modal>
  )
}
