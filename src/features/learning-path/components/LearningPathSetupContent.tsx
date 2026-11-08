import { useState } from 'react'
import type { Draft, Lesson } from '../types/learningPath.types'
import { lessonLabel } from '../utils/lessonLabel'

interface Props {
  draft: Draft
  update: (patch: Partial<Draft>) => void
  updateLesson: (id: number, patch: Partial<Lesson>) => void
}

function TreeCheck({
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

export function LearningPathSetupContent({ draft, update, updateLesson }: Props) {
  const chapters = [...new Set(draft.lessons.map(lesson => lesson.chapter))]
  const [openChapters, setOpenChapters] = useState<string[]>(chapters)
  const [openLessons, setOpenLessons] = useState<number[]>([draft.lessons[0]?.id ?? 1])
  const selectedLessons = draft.lessons.filter(lesson => lesson.topics?.some(topic => topic.selected))
  const selectedTopics = selectedLessons.reduce(
    (sum, lesson) => sum + (lesson.topics?.filter(topic => topic.selected).length ?? 0),
    0,
  )
  const selectedChapters = chapters.filter(chapter => selectedLessons.some(lesson => lesson.chapter === chapter))
  const fullChapters = chapters.filter(chapter =>
    draft.lessons
      .filter(lesson => lesson.chapter === chapter)
      .every(lesson => lesson.topics?.every(topic => topic.selected)),
  )
  const summary =
    selectedChapters.length === fullChapters.length && selectedChapters.length > 0
      ? `${selectedChapters.length} chương`
      : `${selectedChapters.length} chương · ${selectedLessons.length} bài · ${selectedTopics} topic`
  const toggleLesson = (lesson: Lesson, checked: boolean) =>
    updateLesson(lesson.id, {
      selected: checked,
      topics: lesson.topics?.map(topic => ({ ...topic, selected: checked })),
    })
  const toggleChapter = (chapter: string, checked: boolean) =>
    draft.lessons.filter(lesson => lesson.chapter === chapter).forEach(lesson => toggleLesson(lesson, checked))

  return (
    <section className="lp-card lp-setup-content">
      <div className="lp-section-title">
        <span className="lp-number">02</span>
        <div>
          <h2>Nội dung ôn tập</h2>
          <p>Chọn nguồn tạo hoạt động và phạm vi kiến thức cần ôn.</p>
        </div>
      </div>
      <div className="lp-setup-content-options">
        <strong>Nguồn tạo hoạt động</strong>
        <div className="lp-source-choices">
          <button
            type="button"
            className={draft.contentSource === 'bank' ? 'active' : ''}
            onClick={() => update({ contentSource: 'bank' })}
          >
            ▧ Từ kho đề
          </button>
          <button
            type="button"
            className={draft.contentSource === 'upload' ? 'active' : ''}
            onClick={() => update({ contentSource: 'upload' })}
          >
            ↑ Tải tài liệu
          </button>
        </div>
      </div>
      {draft.contentSource === 'upload' && (
        <label className="lp-upload-row">
          Tài liệu tham khảo{' '}
          <input
            type="file"
            accept=".pdf,.doc,.docx,.txt"
            onChange={event => update({ uploadFileName: event.target.files?.[0]?.name ?? '' })}
          />
          <span>{draft.uploadFileName || 'Chưa chọn tệp · bản demo chưa đọc nội dung file'}</span>
        </label>
      )}
      <div className="lp-knowledge-heading">
        <strong>Phạm vi kiến thức</strong>
        <span aria-live="polite">Đã chọn {summary}</span>
      </div>
      <div className="lp-knowledge-tree" role="tree" aria-label="Cây phạm vi kiến thức">
        {chapters.map(chapter => {
          const lessons = draft.lessons.filter(lesson => lesson.chapter === chapter)
          const chapterTopics = lessons.flatMap(lesson => lesson.topics ?? [])
          const checkedTopics = chapterTopics.filter(topic => topic.selected).length
          const chapterChecked = chapterTopics.length > 0 && checkedTopics === chapterTopics.length
          const chapterMixed = checkedTopics > 0 && checkedTopics < chapterTopics.length
          const chapterOpen = openChapters.includes(chapter)
          return (
            <div key={chapter} className="lp-knowledge-chapter" role="treeitem" aria-expanded={chapterOpen}>
              <div className="lp-knowledge-row lp-knowledge-row-chapter">
                <TreeCheck
                  label={`Chọn ${chapter}`}
                  checked={chapterChecked}
                  mixed={chapterMixed}
                  onChange={checked => toggleChapter(chapter, checked)}
                />
                <button
                  type="button"
                  onClick={() =>
                    setOpenChapters(current =>
                      chapterOpen ? current.filter(item => item !== chapter) : [...current, chapter],
                    )
                  }
                  aria-label={`${chapterOpen ? 'Thu gọn' : 'Mở'} ${chapter}`}
                >
                  <span aria-hidden="true">{chapterOpen ? '⌄' : '›'}</span>
                  <strong>{chapter}</strong>
                </button>
              </div>
              {chapterOpen && (
                <div role="group">
                  {lessons.map(lesson => {
                    const topics = lesson.topics ?? []
                    const checked = topics.filter(topic => topic.selected).length
                    const lessonChecked = topics.length > 0 && checked === topics.length
                    const lessonMixed = checked > 0 && checked < topics.length
                    const lessonOpen = openLessons.includes(lesson.id)
                    return (
                      <div key={lesson.id} className="lp-knowledge-lesson" role="treeitem" aria-expanded={lessonOpen}>
                        <div className="lp-knowledge-row lp-knowledge-row-lesson">
                          <TreeCheck
                            label={`Chọn bài ${lesson.title}`}
                            checked={lessonChecked}
                            mixed={lessonMixed}
                            onChange={value => toggleLesson(lesson, value)}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setOpenLessons(current =>
                                lessonOpen ? current.filter(id => id !== lesson.id) : [...current, lesson.id],
                              )
                            }
                            aria-label={`${lessonOpen ? 'Thu gọn' : 'Mở'} bài ${lesson.title}`}
                          >
                            <span aria-hidden="true">{lessonOpen ? '⌄' : '›'}</span>
                            {lessonLabel(draft.lessons, lesson)}
                          </button>
                        </div>
                        {lessonOpen && (
                          <div role="group" className="lp-knowledge-topics">
                            {topics.map(topic => (
                              <label key={topic.id} role="treeitem">
                                <input
                                  type="checkbox"
                                  checked={topic.selected}
                                  onChange={event => {
                                    const nextTopics = topics.map(item =>
                                      item.id === topic.id ? { ...item, selected: event.target.checked } : item,
                                    )
                                    updateLesson(lesson.id, {
                                      topics: nextTopics,
                                      selected: nextTopics.some(item => item.selected),
                                    })
                                  }}
                                />
                                {topic.title}
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
