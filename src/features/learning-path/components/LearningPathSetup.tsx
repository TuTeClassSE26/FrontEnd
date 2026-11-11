import type { Draft, Lesson } from '../types/learningPath.types'
import { classOptions } from '../data/learningPathSampleData'
import { LearningPathSetupContent } from './LearningPathSetupContent'
import { LearningPathSetupPersonal } from './LearningPathSetupPersonal'
import { LearningPathSearchSelect } from './LearningPathSearchSelect'
import { useState } from 'react'
import { planEndDate } from '../utils/planMetrics'
import { Modal } from 'antd'
import { ArrowLeftOutlined, MinusOutlined, PlusOutlined, ThunderboltFilled } from '@ant-design/icons'
import { LearningPathGoalPicker } from './LearningPathGoalPicker'

const MIN_WEEKS = 1
const MAX_WEEKS = 4

export function tomorrowISO() {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

interface Props {
  draft: Draft
  students: readonly string[]
  profile?: {
    strong: string
    attention: string
    source: string
    score: number
    completed: number
    hours: number
    mastery: number
  }
  canGenerate: boolean
  loading: boolean
  update: (patch: Partial<Draft>) => void
  updateLesson: (id: number, patch: Partial<Lesson>) => void
  chooseClass: (value: string) => void
  openDrawer: (drawer: 'group' | 'profile') => void
  generate: () => void
  onBack: () => void
}

export function LearningPathSetup({
  draft,
  students,
  profile,
  canGenerate,
  loading,
  update,
  updateLesson,
  chooseClass,
  openDrawer,
  generate,
  onBack,
}: Props) {
  const personal = draft.purpose === 'personal'
  const [confirmOpen, setConfirmOpen] = useState(false)
  const minStart = tomorrowISO()
  const selectedLessons = draft.lessons.filter(lesson => lesson.topics?.some(topic => topic.selected))
  const selectedLessonCount = selectedLessons.length
  const selectedChapterCount = new Set(selectedLessons.map(lesson => lesson.chapter)).size
  const selectedTopicCount = selectedLessons.reduce(
    (sum, lesson) => sum + (lesson.topics?.filter(topic => topic.selected).length ?? 0),
    0,
  )
  const startInvalid = !!draft.start && draft.start < minStart
  const endDate = planEndDate(draft.start, draft.weeks)
  const changeWeeks = (value: number) => {
    const weeks = Math.min(MAX_WEEKS, Math.max(MIN_WEEKS, value))
    update({ weeks, lessons: draft.lessons.map(lesson => ({ ...lesson, week: Math.min(lesson.week, weeks) })) })
  }

  return (
    <div className={`lp-setup-flow lp-setup-flow--${personal ? 'personal' : 'review'}`}>
      <div className="lp-setup-top-grid">
        <section className="lp-card lp-setup-audience">
          <div className="lp-section-title">
            <span className="lp-number">01</span>
            <div>
              <h2>Đối tượng học tập</h2>
              <p>
                {personal
                  ? 'Chọn lớp, học sinh và mục tiêu của lộ trình.'
                  : 'Chọn lớp, giai đoạn và phạm vi học sinh nhận lộ trình.'}
              </p>
            </div>
          </div>
          <div className="lp-setup-audience-fields">
            <LearningPathSearchSelect
              label="Lớp học"
              value={draft.className}
              options={Object.entries(classOptions).map(([name, option]) => ({
                value: name,
                label: `${name} · ${option.subject}`,
              }))}
              onChange={chooseClass}
              placeholder="Tìm lớp học..."
            />
            {personal && (
              <LearningPathSearchSelect
                label="Học sinh"
                value={draft.student}
                options={students.map(name => ({ value: name, label: name }))}
                onChange={student => update({ student, name: `Lộ trình cá nhân · ${student}` })}
                placeholder="Tìm học sinh..."
              />
            )}
            {personal && <LearningPathGoalPicker draft={draft} update={update} />}
            {!personal && (
              <>
                <label>
                  Giai đoạn ôn tập
                  <select value={draft.period} onChange={event => update({ period: event.target.value })}>
                    <option>Giữa học kỳ I</option>
                    <option>Cuối học kỳ I</option>
                    <option>Giữa học kỳ II</option>
                    <option>Cuối học kỳ II</option>
                    <option>Tự chọn</option>
                  </select>
                </label>
                <label>
                  Phạm vi học sinh
                  <select value={draft.audience} onChange={event => update({ audience: event.target.value })}>
                    <option>Cả lớp</option>
                    <option>Nhóm cần củng cố</option>
                    <option>Nhóm nâng cao</option>
                    <option>Nhóm theo kiến thức yếu</option>
                    <option>Tự chọn học sinh</option>
                  </select>
                </label>
              </>
            )}
          </div>
          {!personal && draft.audience !== 'Cả lớp' && (
            <button type="button" className="lp-inline-link" onClick={() => openDrawer('group')}>
              Chỉnh nhóm · {draft.groupMembers.length} học sinh →
            </button>
          )}
        </section>
      </div>
      {personal ? (
        <LearningPathSetupPersonal
          draft={draft}
          profile={profile}
          update={update}
          updateLesson={updateLesson}
          openProfile={() => openDrawer('profile')}
        />
      ) : (
        <LearningPathSetupContent draft={draft} update={update} updateLesson={updateLesson} />
      )}
      <section className="lp-card lp-setup-time">
        <div className="lp-section-title">
          <span className="lp-number">03</span>
          <div>
            <h2>Thời gian thực hiện</h2>
            <p>Ngày bắt đầu và số tuần ôn tập.</p>
          </div>
        </div>
        <div className="lp-time-fields">
          <label>
            Ngày bắt đầu
            <input
              type="date"
              min={minStart}
              value={draft.start}
              aria-invalid={startInvalid}
              onChange={event => update({ start: event.target.value })}
            />
            {startInvalid && <small className="lp-field-error">Chọn ngày sau hôm nay.</small>}
          </label>
          <div className="lp-time-field">
            <span id="lp-weeks-label">Số tuần</span>
            <div className="lp-weeks-stepper" role="group" aria-labelledby="lp-weeks-label">
              <button
                type="button"
                aria-label="Giảm số tuần"
                disabled={draft.weeks <= MIN_WEEKS}
                onClick={() => changeWeeks(draft.weeks - 1)}
              >
                <MinusOutlined aria-hidden="true" />
              </button>
              <output aria-live="polite">
                <b>{draft.weeks}</b> tuần
              </output>
              <button
                type="button"
                aria-label="Tăng số tuần"
                disabled={draft.weeks >= MAX_WEEKS}
                onClick={() => changeWeeks(draft.weeks + 1)}
              >
                <PlusOutlined aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="lp-time-field">
            <span>Kết thúc dự kiến</span>
            <div className="lp-time-end" aria-live="polite">
              {endDate ? (
                <>
                  <b>{endDate.date}</b>
                  <em>{endDate.weekday}</em>
                </>
              ) : (
                <em>Chọn ngày bắt đầu</em>
              )}
            </div>
          </div>
        </div>
      </section>
      {!canGenerate && (
        <div className="lp-setup-status" role="status">
          Chọn nội dung, người nhận và ngày bắt đầu để tiếp tục.
        </div>
      )}
      <Modal
        open={confirmOpen}
        className={`lp-generate-modal lp-generate-modal--${personal ? 'personal' : 'review'}`}
        width={460}
        centered
        closable
        footer={null}
        onCancel={() => setConfirmOpen(false)}
      >
        <div className="lp-gm">
          <div className="lp-gm-head">
            <span className="lp-gm-icon" aria-hidden="true">
              <ThunderboltFilled />
            </span>
            <div>
              <b>Xác nhận tạo lộ trình</b>
              <small>AI sẽ lập đề xuất theo thiết lập hiện tại</small>
            </div>
          </div>
          <dl className="lp-gm-list">
            <div>
              <dt>{personal ? 'Học sinh' : 'Đối tượng'}</dt>
              <dd>{personal ? draft.student : `${draft.audience} · ${draft.className}`}</dd>
            </div>
            <div>
              <dt>{personal ? 'Mục tiêu' : 'Giai đoạn'}</dt>
              <dd>{personal ? draft.goal : draft.period}</dd>
            </div>
            <div>
              <dt>Kiến thức</dt>
              <dd>
                {selectedChapterCount} chương · {selectedLessonCount} bài · {selectedTopicCount} topic
              </dd>
            </div>
            <div>
              <dt>Thời gian</dt>
              <dd>
                {draft.weeks} tuần{endDate ? ` · ${draft.start.slice(8, 10)}/${draft.start.slice(5, 7)} → ${endDate.date}` : ''}
              </dd>
            </div>
          </dl>
          <p className="lp-gm-note">Bạn có thể xem lại và chỉnh sửa kế hoạch trước khi giao cho học sinh.</p>
          <div className="lp-generate-modal-actions">
            <button type="button" onClick={() => setConfirmOpen(false)}>
              Kiểm tra lại
            </button>
            <button
              type="button"
              disabled={!canGenerate || loading}
              onClick={() => {
                setConfirmOpen(false)
                generate()
              }}
            >
              <ThunderboltFilled aria-hidden="true" />
              {loading ? 'Đang chuẩn bị…' : 'Tạo đề xuất'}
            </button>
          </div>
        </div>
      </Modal>
      <footer className="lp-setup-navigation">
        <button type="button" className="lp-setup-back" onClick={onBack}>
          <ArrowLeftOutlined aria-hidden="true" />
          <span>Quay lại</span>
        </button>
        <button
          type="button"
          className="lp-setup-back lp-setup-generate"
          disabled={!canGenerate || loading}
          onClick={() => setConfirmOpen(true)}
          title="Tạo đề xuất lộ trình bằng AI"
        >
          <ThunderboltFilled aria-hidden="true" />
          <span>{loading ? 'Đang chuẩn bị…' : 'Tạo đề xuất lộ trình'}</span>
        </button>
      </footer>
    </div>
  )
}
