import { useState } from 'react'
import type { CSSProperties } from 'react'
import type { Draft, Lesson, Topic, TopicGoal, TopicLevel } from '../types/learningPath.types'
import { MIN_SAMPLE, chapterTally, insightsFor, toneLabel, toneOf } from '../data/learningPathProfileInsights'
import { lessonLabel } from '../utils/lessonLabel'

interface Props {
  draft: Draft
  profile?: {
    strong: string
    attention: string
    source: string
    score: number
    completed: number
    hours: number
    mastery: number
  }
  update: (patch: Partial<Draft>) => void
  updateLesson: (id: number, patch: Partial<Lesson>) => void
  openProfile: () => void
}

const levels: TopicLevel[] = ['Nhận biết', 'Thông hiểu', 'Vận dụng', 'Vận dụng cao']

/** Defaults come from the student's profile; the teacher can override both the goal and the thinking level per topic. */
const goalOf = (topic: Topic): TopicGoal => topic.goal ?? (topic.insight === 'attention' ? 'Củng cố' : 'Nâng cao')
const levelOf = (topic: Topic): TopicLevel =>
  topic.level ?? (topic.insight === 'attention' ? 'Nhận biết' : topic.insight === 'strong' ? 'Vận dụng' : 'Thông hiểu')

function Check({
  label,
  checked,
  mixed,
  onChange,
}: {
  label: string
  checked: boolean
  mixed: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      aria-checked={mixed ? 'mixed' : checked}
      checked={checked}
      ref={element => {
        if (element) element.indeterminate = mixed
      }}
      onChange={event => onChange(event.target.checked)}
    />
  )
}

export function LearningPathSetupPersonal({ draft, profile, update, updateLesson, openProfile }: Props) {
  const [selectedOnly, setSelectedOnly] = useState(false)
  const [targetScore, setTargetScore] = useState<number | null>(null)
  const chapters = [...new Set(draft.lessons.map(lesson => lesson.chapter))]
  const rows = draft.lessons.flatMap(lesson => lesson.topics ?? [])
  const selectedTopics = rows.filter(topic => topic.selected)
  const selectedCount = selectedTopics.length
  const reinforceCount = selectedTopics.filter(topic => goalOf(topic) === 'Củng cố').length
  const advanceCount = selectedCount - reinforceCount
  const insights = profile
    ? insightsFor(
        draft.student,
        profile,
        rows.map(topic => topic.title),
      )
    : undefined

  const currentScore = profile?.score ?? 0
  const minTarget = Math.max(0.5, Math.ceil(currentScore * 2) / 2)
  const activeTarget = Math.max(currentScore, targetScore ?? (profile ? Math.min(10, Math.ceil(profile.score + 1)) : 8))
  const pointsToGain = Math.max(0, activeTarget - currentScore)
  const fill = minTarget >= 10 ? 100 : ((activeTarget - minTarget) / (10 - minTarget)) * 100

  const setTopics = (lesson: Lesson, topics: Topic[]) => {
    updateLesson(lesson.id, { topics, selected: topics.some(topic => topic.selected) })
    update({ selectionMode: 'custom' })
  }
  const toggleTopic = (lesson: Lesson, topicId: string, checked: boolean) =>
    setTopics(
      lesson,
      (lesson.topics ?? []).map(topic => (topic.id === topicId ? { ...topic, selected: checked } : topic)),
    )
  const patchTopic = (lesson: Lesson, topicId: string, patch: Partial<Topic>) =>
    updateLesson(lesson.id, {
      topics: (lesson.topics ?? []).map(topic => (topic.id === topicId ? { ...topic, ...patch } : topic)),
    })
  const toggleLesson = (lesson: Lesson, checked: boolean) =>
    setTopics(
      lesson,
      (lesson.topics ?? []).map(topic => ({ ...topic, selected: checked })),
    )

  return (
    <section className="lp-card lp-personal-focus">
      <div className="lp-section-title">
        <span className="lp-number">02</span>
        <div>
          <h2>Trọng tâm học tập</h2>
          <p>Xem hồ sơ nhanh và chọn các topic cần tập trung.</p>
        </div>
      </div>
      <div className="lp-personal-grid">
        <aside className="lp-personal-profile lp-qp">
          <div className="lp-qp-head">
            <span className="lp-qp-avatar" aria-hidden="true">
              {draft.student
                .split(' ')
                .slice(-2)
                .map(part => part[0])
                .join('')}
            </span>
            <div className="lp-qp-id">
              <b>{draft.student}</b>
              <small>
                {draft.className} · {draft.subject}
              </small>
            </div>
          </div>
          {profile && insights ? (
            <>
              <div className="lp-qp-goal">
                <div className="lp-qp-score">
                  <div>
                    <small>Hiện tại</small>
                    <b>
                      {profile.score}
                      <i>/10</i>
                    </b>
                  </div>
                  <span className="lp-qp-arrow" aria-hidden="true">
                    →
                  </span>
                  <div className="is-target">
                    <small>Mục tiêu</small>
                    <b>
                      {activeTarget.toFixed(1)}
                      <i>/10</i>
                    </b>
                  </div>
                </div>
                <div className="lp-qp-track">
                  <input
                    className="lp-qp-range"
                    aria-label="Điểm mục tiêu phấn đấu"
                    type="range"
                    min={minTarget}
                    max="10"
                    step="0.5"
                    value={activeTarget}
                    style={{ '--lp-fill': `${fill}%` } as CSSProperties}
                    onChange={event => setTargetScore(Number(event.target.value))}
                  />
                  <span className="lp-qp-start" aria-hidden="true" />
                </div>
                <p className="lp-qp-gain" role="status">
                  Cần tăng <b>{pointsToGain.toFixed(1)} điểm</b>
                </p>
              </div>

              <div className="lp-qp-block">
                <div className="lp-qp-label">
                  <span>Nắm vững theo chương</span>
                  <span>Đã chọn</span>
                </div>
                <ul className="lp-qp-chapters">
                  {chapters.map(chapter => {
                    const topics = draft.lessons
                      .filter(lesson => lesson.chapter === chapter)
                      .flatMap(lesson => lesson.topics ?? [])
                    const tone = toneOf(
                      chapterTally(
                        topics.map(topic => topic.title),
                        insights,
                      ),
                    )
                    return (
                      <li key={chapter}>
                        <span>{chapter}</span>
                        <em className={`is-${tone}`}>{toneLabel[tone]}</em>
                        <b>
                          {topics.filter(topic => topic.selected).length}/{topics.length}
                        </b>
                      </li>
                    )
                  })}
                </ul>
                <p className="lp-qp-note">
                  Căn cứ: câu đúng ÷ câu đã làm trong {insights.practiced} bài luyện gần nhất; cần từ {MIN_SAMPLE} câu
                  mới đánh giá.
                </p>
              </div>

              <div className="lp-qp-block">
                <div className="lp-qp-label">
                  <span>Lỗi hay gặp</span>
                </div>
                <div className="lp-qp-errors">
                  {insights.errors.map(error => (
                    <span key={error.title}>{error.short}</span>
                  ))}
                </div>
              </div>

              <div className="lp-qp-block">
                <div className="lp-qp-label">
                  <span>Đang chọn</span>
                </div>
                <div
                  className="lp-qp-split"
                  role="img"
                  aria-label={`${reinforceCount} topic củng cố, ${advanceCount} topic nâng cao`}
                >
                  {reinforceCount > 0 && <span className="is-reinforce" style={{ flexGrow: reinforceCount }} />}
                  {advanceCount > 0 && <span className="is-advance" style={{ flexGrow: advanceCount }} />}
                </div>
                <div className="lp-qp-split-legend">
                  <span>
                    <i className="is-reinforce" />
                    {reinforceCount} Củng cố
                  </span>
                  <span>
                    <i className="is-advance" />
                    {advanceCount} Nâng cao
                  </span>
                </div>
              </div>
            </>
          ) : (
            <p className="lp-qp-empty">Chưa có dữ liệu năng lực mẫu. Giáo viên có thể chọn nội dung thủ công.</p>
          )}
          <button type="button" className="lp-qp-detail" onClick={openProfile}>
            Xem hồ sơ năng lực học sinh <span aria-hidden="true">→</span>
          </button>
        </aside>

        <div className="lp-personal-priorities">
          <div className="lp-personal-priorities-head">
            <div>
              <h3>Topic đề xuất</h3>
              <small>
                {selectedCount}/{rows.length} topic đã chọn
              </small>
            </div>
            <div className="lp-personal-view" role="group" aria-label="Hiển thị topic">
              <button
                type="button"
                className={!selectedOnly ? 'active' : ''}
                aria-pressed={!selectedOnly}
                onClick={() => setSelectedOnly(false)}
              >
                Tất cả
              </button>
              <button
                type="button"
                className={selectedOnly ? 'active' : ''}
                aria-pressed={selectedOnly}
                onClick={() => setSelectedOnly(true)}
              >
                Đã chọn
              </button>
            </div>
          </div>
          <div className="lp-personal-tree">
            {chapters.map(chapter => {
              const chapterLessons = draft.lessons.filter(lesson => lesson.chapter === chapter)
              const chapterTopics = chapterLessons.flatMap(lesson => lesson.topics ?? [])
              const lessons = chapterLessons
                .map(lesson => ({
                  lesson,
                  topics: (lesson.topics ?? []).filter(topic => !selectedOnly || topic.selected),
                }))
                .filter(({ topics }) => topics.length > 0)
              if (!lessons.length) return null
              return (
                <section className="lp-personal-chapter" key={chapter}>
                  <h4>
                    <span>{chapter}</span>
                    <small>
                      {chapterTopics.filter(topic => topic.selected).length}/{chapterTopics.length} topic
                    </small>
                  </h4>
                  <div className="lp-personal-chapter-body">
                    {lessons.map(({ lesson, topics }) => {
                      const all = lesson.topics ?? []
                      const checked = all.filter(topic => topic.selected).length
                      return (
                        <div className="lp-personal-lesson" key={lesson.id}>
                          <label className="lp-personal-lesson-row">
                            <Check
                              label={`Chọn bài ${lesson.title}`}
                              checked={all.length > 0 && checked === all.length}
                              mixed={checked > 0 && checked < all.length}
                              onChange={value => toggleLesson(lesson, value)}
                            />
                            <span>{lessonLabel(draft.lessons, lesson)}</span>
                          </label>
                          <div className="lp-personal-topic-list">
                            {topics.map(topic => {
                              const goal = goalOf(topic)
                              return (
                                <div
                                  className={`lp-personal-topic ${topic.selected ? 'is-selected' : 'is-off'} ${goal === 'Nâng cao' ? 'is-advance' : 'is-reinforce'}`}
                                  key={topic.id}
                                >
                                  <label className="lp-personal-topic-main">
                                    <input
                                      type="checkbox"
                                      checked={topic.selected}
                                      onChange={event => toggleTopic(lesson, topic.id, event.target.checked)}
                                    />
                                    <span className="lp-personal-topic-name">{topic.title}</span>
                                  </label>
                                  <button
                                    type="button"
                                    className="lp-personal-tag lp-personal-tag--goal"
                                    title="Bấm để đổi giữa Củng cố và Nâng cao"
                                    aria-label={`${topic.title}: ${goal}. Bấm để đổi mục tiêu`}
                                    onClick={() =>
                                      patchTopic(lesson, topic.id, {
                                        goal: goal === 'Củng cố' ? 'Nâng cao' : 'Củng cố',
                                      })
                                    }
                                  >
                                    {goal}
                                  </button>
                                  <select
                                    className="lp-personal-level"
                                    aria-label={`Mức độ tư duy: ${topic.title}`}
                                    value={levelOf(topic)}
                                    onChange={event =>
                                      patchTopic(lesson, topic.id, { level: event.target.value as TopicLevel })
                                    }
                                  >
                                    {levels.map(level => (
                                      <option key={level}>{level}</option>
                                    ))}
                                  </select>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </section>
              )
            })}
            {selectedOnly && selectedCount === 0 && (
              <p className="lp-personal-empty">Chưa có topic nào được chọn. Chọn “Tất cả” để xem cây nội dung.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
