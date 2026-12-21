import { useState } from 'react'
import { App, Input, InputNumber, Modal } from 'antd'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useActivityEdit } from '../../hooks/useLearningPathQueries'
import type { LearningActivity, LearningPathDetail, UpdateActivityPayload } from '../../types/learningPathApi.types'
import { allActivities } from '../../utils/learningPathPresentation'
import { TeacherActivityItems } from './TeacherActivityItems'
import { TeacherActivityQuestions } from './TeacherActivityQuestions'

interface Props {
  detail: LearningPathDetail
  pathId: string
  /** Editing a template of the library instead of a path. */
  templateId?: string
  /** Activity whose name / guide / threshold is being edited. */
  editing: LearningActivity | null
  onCloseEdit: () => void
  /** Activity whose questions (or cards / pairs) are managed. */
  managedId: string | null
  onCloseManaged: () => void
}

/**
 * The edit dialogs of a task: "Sửa tên, hướng dẫn, ngưỡng qua" and "Quản lý câu hỏi" (questions, cards or pairs).
 * Shared by the detail of a path and the detail of a template of the library.
 */
export function TeacherActivityEditors({ detail, pathId, templateId, editing, onCloseEdit, managedId, onCloseManaged }: Props) {
  const { message } = App.useApp()
  const { update } = useActivityEdit(pathId, templateId)
  const [draft, setDraft] = useState<UpdateActivityPayload>({})
  const managed = managedId ? (allActivities(detail).find((a) => a.activityId === managedId) ?? null) : null
  // Flashcard and matching tasks have cards / pairs instead of questions: they open their own editor.
  const itemsActivity = managed && (managed.kind === 'FLASHCARD' || managed.kind === 'MATCHING') ? managed : null
  const questionsActivity = itemsActivity ? null : managed
  const itemsLessonId = itemsActivity
    ? (detail.stages.find((s) => s.sessions.some((se) => se.activities.some((a) => a.activityId === itemsActivity.activityId)))
        ?.curriculumNodeId ?? null)
    : null

  async function saveEdit() {
    if (!editing) return
    try {
      await update.mutateAsync({ activityId: editing.activityId, payload: draft })
      void message.success('Đã lưu hoạt động.')
      setDraft({})
      onCloseEdit()
    } catch (error) {
      void message.error(getApiErrorMessage(error, 'Không lưu được hoạt động.'))
    }
  }

  return (
    <>
      <TeacherActivityQuestions pathId={pathId} templateId={templateId} activity={questionsActivity} onClose={onCloseManaged} />
      <TeacherActivityItems pathId={pathId} templateId={templateId} activity={itemsActivity} lessonNodeId={itemsLessonId} onClose={onCloseManaged} />

      <Modal
        open={Boolean(editing)}
        rootClassName="lp-modal"
        zIndex={1500}
        title={editing ? `Sửa: ${editing.title}` : ''}
        okText="Lưu"
        cancelText="Huỷ"
        confirmLoading={update.isPending}
        onOk={() => void saveEdit()}
        onCancel={() => {
          setDraft({})
          onCloseEdit()
        }}
        destroyOnClose
      >
        {editing && (
          <div className="lp-live-form-section">
            <label className="lp-live-field" htmlFor="lp-edit-title">
              <span>Tên hoạt động</span>
              <Input id="lp-edit-title" defaultValue={editing.title} maxLength={300} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} />
            </label>
            <label className="lp-live-field" htmlFor="lp-edit-instructions">
              <span>Hướng dẫn</span>
              <Input.TextArea id="lp-edit-instructions" defaultValue={editing.instructions ?? ''} rows={3} onChange={(e) => setDraft((d) => ({ ...d, instructions: e.target.value }))} />
            </label>
            <div className="lp-live-grid">
              {editing.kind === 'CHECKPOINT' && (
                <label className="lp-live-field" htmlFor="lp-edit-threshold">
                  <span>Ngưỡng qua (%)</span>
                  <InputNumber id="lp-edit-threshold" min={1} max={100} defaultValue={editing.passThresholdPercent} onChange={(v) => setDraft((d) => ({ ...d, passThresholdPercent: v }))} />
                </label>
              )}
              {editing.kind !== 'PRE_TEST' && editing.kind !== 'FINAL_TEST' && (
                <label className="lp-live-field" htmlFor="lp-edit-attempts">
                  <span>Số lần làm</span>
                  <InputNumber id="lp-edit-attempts" min={1} max={10} defaultValue={editing.maxAttempts} onChange={(v) => setDraft((d) => ({ ...d, maxAttempts: v }))} />
                </label>
              )}
              {editing.kind === 'QUIZ' && (
                <label className="lp-live-field" htmlFor="lp-edit-hints">
                  <span>Số gợi ý</span>
                  <InputNumber id="lp-edit-hints" min={0} max={5} defaultValue={editing.hintsAllowed} onChange={(v) => setDraft((d) => ({ ...d, hintsAllowed: v }))} />
                </label>
              )}
              <label className="lp-live-field" htmlFor="lp-edit-minutes">
                <span>Thời lượng (phút)</span>
                <InputNumber id="lp-edit-minutes" min={1} max={180} defaultValue={editing.estimatedMinutes} onChange={(v) => setDraft((d) => ({ ...d, estimatedMinutes: v }))} />
              </label>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}
