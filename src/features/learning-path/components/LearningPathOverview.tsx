import { FlagFilled } from '@ant-design/icons'
import type { Draft, Lesson, Topic } from '../types/learningPath.types'
import { requiredQuestions, taskMinutes } from '../utils/planMetrics'

interface Props {
  draft: Draft
}

/** Below this many questions a topic that needs reinforcing is flagged. */
const MIN_REINFORCE_QUESTIONS = 3

const masteryOf = (topic?: Topic): keyof typeof masteryLabel =>
  topic?.insight === 'attention' ? 'weak' : topic?.insight === 'suggested' ? 'mid' : topic?.insight === 'strong' ? 'strong' : 'none'
const masteryLabel = { weak: 'Cần củng cố', mid: 'Trung bình', strong: 'Vững', none: 'Chưa đủ dữ liệu' }

type Row = { key: string; kind: 'chapter' | 'lesson' | 'topic'; label: string; counts: number[]; mastery?: keyof typeof masteryLabel }

/** Tasks of a lesson that belong to a topic chosen in step 2; other topics are not part of this table. */
const chosenTasks = (lesson: Lesson) => {
  const titles = new Set((lesson.topics ?? []).filter(topic => topic.selected).map(topic => topic.title))
  return lesson.tasks.filter(task => titles.has(task.topic))
}

/** Question counts of the chosen topics grouped chapter → lesson → topic, one column per week. */
function buildRows(draft: Draft): Row[] {
  const weeks = Array.from({ length: draft.weeks }, (_, index) => index + 1)
  const lessons = draft.lessons.filter(item => item.selected)
  const chapters = [...new Set(lessons.map(item => item.chapter))]
  const add = (rows: Row[]) => weeks.map((_, index) => rows.reduce((sum, row) => sum + row.counts[index], 0))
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
            counts: weeks.map(week =>
              lesson.week === week
                ? lesson.tasks.filter(task => task.topic === topic.title).reduce((sum, task) => sum + requiredQuestions(task), 0)
                : 0,
            ),
            mastery: masteryOf(topic),
          })),
      }))
      .filter(item => item.topics.length > 0)
    if (lessonRows.length === 0) return []
    return [
      { key: chapter, kind: 'chapter' as const, label: chapter, counts: add(lessonRows.flatMap(item => item.topics)) },
      ...lessonRows.flatMap(({ lesson, topics }) => [
        {
          key: `lesson-${lesson.id}`,
          kind: 'lesson' as const,
          label: `Bài ${lessons.indexOf(lesson) + 1} · ${lesson.title}`,
          counts: [],
        },
        ...topics,
      ]),
    ]
  })
}

export function LearningPathOverview({ draft }: Props) {
  const weeks = Array.from({ length: draft.weeks }, (_, index) => index + 1)
  const rows = buildRows(draft)
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
  const chosenOfWeek = (week: number) =>
    draft.lessons.filter(item => item.selected && item.week === week).flatMap(chosenTasks)
  const weekQuestions = weeks.map(week => sum(chosenOfWeek(week).map(requiredQuestions)))
  const weekMinutes = weeks.map(week => sum(chosenOfWeek(week).map(taskMinutes)))
  const cell = (value: number) => (value > 0 ? value : <span className="lp-bp-tbl-dash">–</span>)

  return (
    <div className="lp-bp-overview">
      <section className="lp-bp-card" aria-labelledby="lp-bp-tbl-title">
        <h2 id="lp-bp-tbl-title">Số câu theo topic và tuần</h2>
        <div className="lp-bp-tbl-wrap">
          <table className="lp-bp-tbl">
            <thead>
              <tr>
                <th scope="col">Topic</th>
                <th scope="col" aria-label="Mức nắm vững" />
                {weeks.map(week => (
                  <th scope="col" key={week}>
                    Tuần {week}
                  </th>
                ))}
                <th scope="col">Tổng</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => {
                const total = sum(row.counts)
                const flagged = row.mastery === 'weak' && total < MIN_REINFORCE_QUESTIONS
                return (
                  <tr key={row.key} className={`is-${row.kind}`}>
                    <th scope="row" colSpan={row.kind === 'lesson' ? weeks.length + 3 : 1}>
                      {row.label}
                    </th>
                    {row.kind !== 'lesson' && (
                      <>
                        <td className="lp-bp-tbl-mastery">
                          {row.mastery && (
                            <>
                              <i className={`is-${row.mastery}`} title={masteryLabel[row.mastery]} />
                              <span className="lp-bp-sr">{masteryLabel[row.mastery]}</span>
                              {flagged && <FlagFilled aria-label="Cần củng cố nhưng dưới 3 câu" />}
                            </>
                          )}
                        </td>
                        {row.counts.map((value, index) => (
                          <td key={index}>{cell(value)}</td>
                        ))}
                        <td className="lp-bp-tbl-total">{total}</td>
                      </>
                    )}
                  </tr>
                )
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={weeks.length + 3} className="lp-bp-tbl-empty">
                    Chưa có bài học nào được chọn.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan={2}>
                  Tổng số câu
                </th>
                {weekQuestions.map((value, index) => (
                  <td key={index}>{value}</td>
                ))}
                <td>{sum(weekQuestions)}</td>
              </tr>
              <tr>
                <th scope="row" colSpan={2}>
                  Tổng thời lượng (phút)
                </th>
                {weekMinutes.map((value, index) => (
                  <td key={index}>{value}</td>
                ))}
                <td>{sum(weekMinutes)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <ul className="lp-bp-legend" aria-label="Chú thích màu">
          {(['weak', 'mid', 'strong', 'none'] as const).map(key => (
            <li key={key}>
              <i className={`is-${key}`} aria-hidden="true" />
              {masteryLabel[key]}
            </li>
          ))}
          <li>
            <FlagFilled aria-hidden="true" />
            Cần củng cố nhưng dưới {MIN_REINFORCE_QUESTIONS} câu
          </li>
        </ul>
      </section>

    </div>
  )
}
