import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowDownOutlined,
  ArrowRightOutlined,
  ArrowUpOutlined,
  CloseOutlined,
  DownOutlined,
  UpOutlined,
} from '@ant-design/icons'
import type { Lesson } from '../types/learningPath.types'
import {
  HIGH_FROM,
  LOW_BELOW,
  MIN_SAMPLE,
  RECENT_ATTEMPTS,
  TREND_DELTA,
  chapterTally,
  insightsFor,
  pctOf,
  toneLabel,
  toneOf,
  trendOf,
} from '../data/learningPathProfileInsights'
import { lessonLabel } from '../utils/lessonLabel'
import { LearningPathScoreTrend } from './LearningPathScoreTrend'
import type { Trend } from '../data/learningPathProfileInsights'

interface Profile {
  strong: string
  attention: string
  source: string
  score: number
  completed: number
  hours: number
  mastery: number
}

interface Props {
  student: string
  className: string
  subject: string
  profile?: Profile
  lessons: Lesson[]
  onClose: () => void
}

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map(part => part[0])
    .join('')
    .toLocaleUpperCase('vi')
const levelOf = (score: number) => (score >= 8 ? 'Giỏi' : score >= 6.5 ? 'Khá' : score >= 5 ? 'Trung bình' : 'Yếu')
const trendIcon: Record<Trend, { icon: ReactNode; label: string }> = {
  up: { icon: <ArrowUpOutlined />, label: 'Đang tăng' },
  down: { icon: <ArrowDownOutlined />, label: 'Đang giảm' },
  flat: { icon: <ArrowRightOutlined />, label: 'Ổn định' },
}

export function LearningPathProfilePanel({ student, className, subject, profile, lessons, onClose }: Props) {
  const chapters = [...new Set(lessons.map(lesson => lesson.chapter))]
  const [open, setOpen] = useState<string[]>(() => chapters.slice(0, 2))
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const titles = lessons.flatMap(lesson => (lesson.topics ?? []).map(topic => topic.title))
  const insights = profile ? insightsFor(student, profile, titles) : undefined

  return (
    <>
      <div className="lp-pp-backdrop" onMouseDown={onClose} aria-hidden="true" />
      <aside className="lp-pp" role="dialog" aria-label="Hồ sơ năng lực">
        <header className="lp-pp-head">
          <div>
            <h2>Hồ sơ năng lực</h2>
            <small>Tổng hợp từ kết quả học tập gần đây</small>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng">
            <CloseOutlined aria-hidden="true" />
          </button>
        </header>
        <div className="lp-pp-body">
          <section className="lp-pp-id">
            <span className="lp-pp-avatar" aria-hidden="true">
              {initials(student)}
            </span>
            <div>
              <b>{student}</b>
              <small>
                Lớp {className} · {subject}
              </small>
            </div>
            {profile && <span className="lp-pp-level">{levelOf(profile.score)}</span>}
          </section>

          {profile && insights ? (
            <>
              <section className="lp-pp-section">
                <LearningPathScoreTrend points={insights.trend} />
              </section>

              <section className="lp-pp-section">
                <div className="lp-pp-label">
                  <span>Cây năng lực</span>
                  <em>Xu hướng {RECENT_ATTEMPTS} bài gần nhất</em>
                </div>
                <div className="lp-pp-tree">
                  {chapters.map(chapter => {
                    const chapterLessons = lessons.filter(lesson => lesson.chapter === chapter)
                    const tally = chapterTally(
                      chapterLessons.flatMap(lesson => (lesson.topics ?? []).map(topic => topic.title)),
                      insights,
                    )
                    const chapterTone = toneOf(tally)
                    const expanded = open.includes(chapter)
                    return (
                      <div className="lp-pp-chapter" key={chapter}>
                        <button
                          type="button"
                          className="lp-pp-chapter-head"
                          aria-expanded={expanded}
                          onClick={() =>
                            setOpen(current =>
                              expanded ? current.filter(item => item !== chapter) : [...current, chapter],
                            )
                          }
                        >
                          <span>{chapter}</span>
                          <small className="lp-pp-count">
                            {tally.total ? `${tally.correct}/${tally.total} câu` : ''}
                          </small>
                          <b className={`is-${chapterTone}`}>
                            {chapterTone === 'unknown' ? toneLabel.unknown : `${pctOf(tally)}%`}
                          </b>
                          {expanded ? <UpOutlined aria-hidden="true" /> : <DownOutlined aria-hidden="true" />}
                        </button>
                        {expanded && (
                          <div className="lp-pp-chapter-body">
                            {chapterLessons.map(lesson => (
                              <div key={lesson.id} className="lp-pp-lesson">
                                <h4>{lessonLabel(lessons, lesson)}</h4>
                                {(lesson.topics ?? []).map(topic => {
                                  const stat = insights.topics[topic.title]
                                  if (!stat) return null
                                  const tone = toneOf(stat)
                                  const pct = pctOf(stat)
                                  const trend = trendOf(stat)
                                  const trendMeta = trend ? trendIcon[trend] : null
                                  return (
                                    <div key={topic.id} className="lp-pp-topic">
                                      <p>
                                        <span>{topic.title}</span>
                                        {!topic.selected && <em className="lp-pp-off">Chưa chọn</em>}
                                        <small className="lp-pp-count">
                                          {stat.correct}/{stat.total}
                                        </small>
                                        <span
                                          className={`lp-pp-meter is-${tone}`}
                                          role="img"
                                          aria-label={tone === 'unknown' ? toneLabel.unknown : `${pct}%`}
                                        >
                                          <i style={{ width: tone === 'unknown' ? '0%' : `${pct}%` }} />
                                        </span>
                                        <b className={`is-${tone}`}>{tone === 'unknown' ? '—' : `${pct}%`}</b>
                                        <span
                                          className={`lp-pp-trend is-${trend ?? 'none'}`}
                                          role={trendMeta ? 'img' : undefined}
                                          aria-label={trendMeta?.label}
                                        >
                                          {trendMeta?.icon}
                                        </span>
                                      </p>
                                      {tone === 'low' && (
                                        <small>
                                          Đúng {stat.correct}/{stat.total} câu.{stat.note ? ` ${stat.note}` : ''}
                                        </small>
                                      )}
                                      {tone === 'unknown' && (
                                        <small>
                                          Mới làm {stat.total} câu, cần tối thiểu {MIN_SAMPLE} câu để đánh giá.
                                        </small>
                                      )}
                                    </div>
                                  )
                                })}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
                <ul className="lp-pp-legend">
                  <li>Phần trăm = số câu đúng ÷ số câu đã làm trong {insights.practiced} bài luyện gần nhất.</li>
                  <li>
                    Cần củng cố: dưới {LOW_BELOW}% · Trung bình: {LOW_BELOW}–{HIGH_FROM - 1}% · Vững: từ {HIGH_FROM}%.
                    Dưới {MIN_SAMPLE} câu thì chưa kết luận.
                  </li>
                  <li>
                    Mũi tên so {RECENT_ATTEMPTS} bài gần nhất với các bài trước; chỉ hiện khi chênh từ {TREND_DELTA}{' '}
                    điểm phần trăm.
                  </li>
                </ul>
              </section>

              <div className="lp-pp-duo">
                <section className="lp-pp-section">
                  <div className="lp-pp-label">
                    <span>Lỗi thường gặp</span>
                  </div>
                  <ul className="lp-pp-list">
                    {insights.errors.map(error => (
                      <li key={error.title}>
                        <p>
                          <span>{error.title}</span>
                          <em>
                            sai {error.wrong}/{error.total} bài
                          </em>
                        </p>
                        <small>{error.topics.join(', ')}</small>
                      </li>
                    ))}
                  </ul>
                </section>
                <section className="lp-pp-section">
                  <div className="lp-pp-label">
                    <span>Đã học trước đây</span>
                  </div>
                  <ul className="lp-pp-list">
                    {insights.history.map(item => (
                      <li key={item.title}>
                        <p>
                          <span>{item.title}</span>
                          <em>
                            hoàn thành {item.done}%, {item.delta} điểm
                          </em>
                        </p>
                        <small>{item.topics.join(', ')}</small>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              <p className="lp-pp-source">
                Dựa trên {insights.practiced} bài luyện, cập nhật {insights.updated}. Dữ liệu minh họa.
              </p>
            </>
          ) : (
            <p className="lp-pp-empty">
              Chưa có dữ liệu năng lực mẫu cho học sinh này. Giáo viên có thể chọn nội dung thủ công.
            </p>
          )}
        </div>
      </aside>
    </>
  )
}
