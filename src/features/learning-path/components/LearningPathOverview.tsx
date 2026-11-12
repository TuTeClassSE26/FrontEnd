import { useState } from 'react'
import { DownOutlined, RightOutlined } from '@ant-design/icons'
import type { Draft, Lesson } from '../types/learningPath.types'
import { requiredQuestions, weekSpanLabel } from '../utils/planMetrics'

interface Props {
  draft: Draft
}

type Row = {
  key: string
  kind: 'chapter' | 'lesson' | 'topic'
  label: string
  counts: number[]
  /** Key of the chapter the row sits under; a collapsed chapter hides its lessons and topics. */
  chapter: string
  /** Key of the lesson a topic sits under; a collapsed lesson hides its topics. */
  lesson?: string
}

/** Tasks of a lesson that belong to a topic chosen in step 2; other topics are not part of this table. */
const chosenTasks = (lesson: Lesson) => {
  const titles = new Set((lesson.topics ?? []).filter(topic => topic.selected).map(topic => topic.title))
  return lesson.tasks.filter(task => titles.has(task.topic))
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
const dayMonth = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : iso)

/** Question counts of the chosen topics grouped chapter → lesson → topic, one column per week. */
function buildRows(draft: Draft): Row[] {
  const weeks = Array.from({ length: draft.weeks }, (_, index) => index + 1)
  const lessons = draft.lessons.filter(item => item.selected)
  const chapters = [...new Set(lessons.map(item => item.chapter))]
  const add = (rows: { counts: number[] }[]) => weeks.map((_, index) => rows.reduce((total, row) => total + row.counts[index], 0))
  return chapters.flatMap(chapter => {
    const lessonRows = lessons
      .filter(item => item.chapter === chapter)
      .map(lesson => ({
        lesson,
        topics: (lesson.topics ?? [])
          .filter(topic => topic.selected)
          .map(topic => ({
            key: `${lesson.id}-${topic.id}`,
            kind: 'topic' as const,
            label: topic.title,
            chapter,
            lesson: `lesson-${lesson.id}`,
            counts: weeks.map(week =>
              lesson.week === week
                ? lesson.tasks.filter(task => task.topic === topic.title).reduce((total, task) => total + requiredQuestions(task), 0)
                : 0,
            ),
          })),
      }))
      .filter(item => item.topics.length > 0)
    if (lessonRows.length === 0) return []
    return [
      { key: chapter, kind: 'chapter' as const, label: chapter, chapter, counts: add(lessonRows.flatMap(item => item.topics)) },
      ...lessonRows.flatMap(({ lesson, topics }) => [
        {
          key: `lesson-${lesson.id}`,
          kind: 'lesson' as const,
          label: `Bài ${lessons.indexOf(lesson) + 1} · ${lesson.title}`,
          chapter,
          counts: add(topics),
        },
        ...topics,
      ]),
    ]
  })
}

export function LearningPathOverview({ draft }: Props) {
  const rows = buildRows(draft)
  // The first chapter and its first lesson start open so the tree shows how it unfolds; the rest are collapsed.
  const [open, setOpen] = useState<string[]>(() => {
    const chapter = rows.find(row => row.kind === 'chapter')
    const lesson = rows.find(row => row.kind === 'lesson' && row.chapter === chapter?.key)
    return [chapter?.key, lesson?.key].filter((key): key is string => Boolean(key))
  })
  const weeks = Array.from({ length: draft.weeks }, (_, index) => index + 1)
  const weekQuestions = weeks.map(week =>
    sum(draft.lessons.filter(item => item.selected && item.week === week).flatMap(chosenTasks).map(requiredQuestions)),
  )
  const total = sum(weekQuestions)
  const cell = (value: number) => (value > 0 ? value : null)
  const toggle = (key: string) => setOpen(current => (current.includes(key) ? current.filter(item => item !== key) : [...current, key]))
  const visible = rows.filter(row =>
    row.kind === 'chapter' ? true : open.includes(row.chapter) && (row.kind === 'lesson' || (row.lesson && open.includes(row.lesson))),
  )

  return (
    <section className="lp-alloc" aria-labelledby="lp-alloc-title">
      <div className="lp-alloc-head">
        <div>
          <h2 id="lp-alloc-title">Phân bổ nội dung</h2>
          <p>Số câu hỏi theo từng tuần. Mở rộng một nhánh để xem số ở topic, thu gọn thì số được cộng dồn lên nhánh đó.</p>
        </div>
        <span className="lp-alloc-meta">
          Bắt đầu {dayMonth(draft.start)} · {draft.weeks} tuần · {total} câu
        </span>
      </div>
      <div className="lp-alloc-wrap">
        <table className="lp-alloc-tbl">
          <thead>
            <tr>
              <th scope="col">Cây kiến thức</th>
              {weeks.map(week => (
                <th scope="col" key={week}>
                  Tuần {week}
                  <small>{weekSpanLabel(draft.start, week)}</small>
                </th>
              ))}
              <th scope="col">Tổng</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(row => {
              const expanded = open.includes(row.key)
              const showCounts = row.kind === 'topic' || !expanded
              return (
                <tr key={row.key} className={`is-${row.kind}`}>
                  <th scope="row">
                    {row.kind === 'topic' ? (
                      <span className="lp-alloc-leaf">{row.label}</span>
                    ) : (
                      <button type="button" className="lp-alloc-toggle" aria-expanded={expanded} onClick={() => toggle(row.key)}>
                        {expanded ? <DownOutlined aria-hidden="true" /> : <RightOutlined aria-hidden="true" />}
                        <span>{row.label}</span>
                      </button>
                    )}
                  </th>
                  {row.counts.map((value, index) => (
                    <td key={index}>{showCounts ? cell(value) : null}</td>
                  ))}
                  <td className="lp-alloc-total">{showCounts ? sum(row.counts) : null}</td>
                </tr>
              )
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={weeks.length + 2} className="lp-alloc-empty">
                  Chưa có bài học nào được chọn.
                </td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Tổng số câu</th>
              {weekQuestions.map((value, index) => (
                <td key={index}>{value}</td>
              ))}
              <td className="lp-alloc-total">{total}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  )
}
