import { GAMIFICATION_ASSETS } from '@/shared/components/gamification'
import type { StudentLearningPathFlow } from '../../hooks/useStudentLearningPath'

interface StudentFlashcardLessonViewProps {
  flow: StudentLearningPathFlow
}

export function StudentFlashcardLessonView({ flow }: StudentFlashcardLessonViewProps) {
  const {
    flashcardDeck,
    currentFlashcard,
    activeFlashcardIndex,
    isFlashcardFlipped,
    isFlashcardFullscreen,
    showFlashcardGuide,
    flipFlashcard,
    selectFlashcard,
    prevFlashcard,
    nextFlashcard,
    toggleFlashcardFullscreen,
    toggleFlashcardGuide,
    backToStageDetail,
  } = flow

  const totalCards = flashcardDeck.cards.length
  const currentCardNumber = activeFlashcardIndex + 1
  const progressPercent =
    totalCards > 0 ? Math.round((currentCardNumber / totalCards) * 100) : 0

  return (
    <div
      className={[
        'slp-fc-wrapper',
        isFlashcardFullscreen ? 'slp-fc-wrapper--fullscreen' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="slp-fc-layout">
        {/* LEFT MAIN COLUMN */}
        <div className="slp-fc-main">
          {/* 1. Top Lesson Header Card */}
          <header className="slp-fc-header">
            <div className="slp-fc-header__left">
              <button
                type="button"
                className="slp-fc-back-btn"
                onClick={backToStageDetail}
                aria-label="Quay lại bản đồ tuần học"
                title="Quay lại bản đồ tuần học"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="19" y1="12" x2="5" y2="12" />
                  <polyline points="12 19 5 12 12 5" />
                </svg>
              </button>

              <div className="slp-fc-header__book" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                </svg>
              </div>

              <div className="slp-fc-header__titles">
                <div className="slp-fc-header__title-row">
                  <h1>{flashcardDeck.headerTitle}</h1>
                  <span className="slp-fc-header__badge">{flashcardDeck.badgeLabel}</span>
                </div>
                <p>{flashcardDeck.subtitle}</p>
              </div>
            </div>

            <div className="slp-fc-header__xp" aria-label={`Điểm thưởng ${flashcardDeck.xpReward}`}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="#f59e0b" aria-hidden="true">
                <path d="M18 4V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v1H3a1 1 0 0 0-1 1v2a5 5 0 0 0 4.3 4.95A6.01 6.01 0 0 0 11 15.9V19H8a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2h-3v-3.1a6.01 6.01 0 0 0 4.7-3.95A5 5 0 0 0 22 7V5a1 1 0 0 0-1-1h-3ZM4 7V6h2v3.8A3 3 0 0 1 4 7Zm16 0a3 3 0 0 1-2 2.8V6h2v1Z" />
              </svg>
              <strong>{flashcardDeck.xpReward}</strong>
            </div>
          </header>

          {/* 2. Lakeside Interactive Flashcard Stage */}
          <section className="slp-fc-stage" aria-label="Không gian học thẻ ghi nhớ">
            <img
              src={GAMIFICATION_ASSETS.flashcardLakeBg}
              alt=""
              className="slp-fc-stage__bg"
            />

            {/* Top Bar inside Lakeside Stage */}
            <div className="slp-fc-stage__topbar">
              <div className="slp-fc-progress-box">
                <div className="slp-fc-progress-box__icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                  </svg>
                </div>
                <div className="slp-fc-progress-box__body">
                  <span className="slp-fc-progress-box__label">Tiến độ học tập</span>
                  <div className="slp-fc-progress-box__bar" aria-hidden="true">
                    <div
                      className="slp-fc-progress-box__fill"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
                <strong className="slp-fc-progress-box__count">
                  {currentCardNumber} / {totalCards} thẻ
                </strong>
              </div>

              <div className="slp-fc-stage__actions">
                <button
                  type="button"
                  className="slp-fc-top-btn"
                  onClick={toggleFlashcardGuide}
                >
                  <span className="slp-fc-top-btn__info-dot" aria-hidden="true">
                    i
                  </span>
                  <span>Hướng dẫn</span>
                </button>

                <button
                  type="button"
                  className="slp-fc-top-btn"
                  onClick={toggleFlashcardFullscreen}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="15 3 21 3 21 9" />
                    <polyline points="9 21 3 21 3 15" />
                    <line x1="21" y1="3" x2="14" y2="10" />
                    <line x1="3" y1="21" x2="10" y2="14" />
                  </svg>
                  <span>{isFlashcardFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}</span>
                </button>
              </div>
            </div>

            {showFlashcardGuide && (
              <div className="slp-fc-guide-banner" role="status">
                <span>
                  💡 <strong>Mẹo học nhanh:</strong> Nhấn trực tiếp vào thẻ câu hỏi (hoặc nút{' '}
                  <strong>Lật thẻ</strong> phía dưới) để xoay thẻ xem công thức & ví dụ minh họa.
                </span>
                <button type="button" onClick={toggleFlashcardGuide} aria-label="Đóng hướng dẫn">
                  ×
                </button>
              </div>
            )}

            {/* Center 3D Flip Card + Side Arrows */}
            <div className="slp-fc-card-area">
              <button
                type="button"
                className="slp-fc-side-arrow"
                onClick={prevFlashcard}
                disabled={activeFlashcardIndex <= 0}
                aria-label="Thẻ trước"
              >
                ‹
              </button>

              <div className="slp-fc-scene">
                {/* Stacked card depth layers underneath */}
                <div className="slp-fc-stack-layer slp-fc-stack-layer--2" aria-hidden="true" />
                <div className="slp-fc-stack-layer slp-fc-stack-layer--1" aria-hidden="true" />

                <div
                  className={[
                    'slp-fc-card-3d',
                    isFlashcardFlipped ? 'slp-fc-card-3d--flipped' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={flipFlashcard}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      flipFlashcard()
                    }
                  }}
                  aria-label={
                    isFlashcardFlipped
                      ? `Đáp án thẻ ${currentCardNumber}: ${currentFlashcard.answerFormula}. Nhấn để lật lại câu hỏi.`
                      : `Câu hỏi thẻ ${currentCardNumber}: ${currentFlashcard.question}. Nhấn để lật xem đáp án.`
                  }
                >
                  {/* FRONT FACE: QUESTION */}
                  <div className="slp-fc-face slp-fc-face--front">
                    <div className="slp-fc-face__top">
                      <span className="slp-fc-tag slp-fc-tag--question">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                          <polyline points="9 12 11 14 15 10" />
                        </svg>
                        Câu hỏi
                      </span>
                      <strong className="slp-fc-face__counter">
                        {currentCardNumber} / {totalCards}
                      </strong>
                    </div>

                    {/* Subtle Question Mark Watermarks */}
                    <span className="slp-fc-watermark slp-fc-watermark--left" aria-hidden="true">
                      ?
                    </span>
                    <span className="slp-fc-watermark slp-fc-watermark--top-right" aria-hidden="true">
                      ?
                    </span>
                    <span className="slp-fc-watermark slp-fc-watermark--bottom-right" aria-hidden="true">
                      ?
                    </span>

                    <div className="slp-fc-face__center">
                      <h2 className="slp-fc-question-text">{currentFlashcard.question}</h2>
                    </div>

                    <div className="slp-fc-hint-row">
                      <span className="slp-fc-bulb" aria-hidden="true">
                        💡
                      </span>
                      <span>{currentFlashcard.hintText}</span>
                    </div>
                  </div>

                  {/* BACK FACE: ANSWER & FORMULA */}
                  <div className="slp-fc-face slp-fc-face--back">
                    <div className="slp-fc-face__top">
                      <span className="slp-fc-tag slp-fc-tag--answer">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        Đáp án & Ghi nhớ
                      </span>
                      <strong className="slp-fc-face__counter">
                        {currentCardNumber} / {totalCards}
                      </strong>
                    </div>

                    <div className="slp-fc-face__center slp-fc-face__center--answer">
                      <div className="slp-fc-formula-box">
                        <strong>{currentFlashcard.answerFormula}</strong>
                      </div>
                      <p className="slp-fc-answer-desc">{currentFlashcard.answerExplanation}</p>
                      <div className="slp-fc-example-box">
                        <span>{currentFlashcard.answerExample}</span>
                      </div>
                    </div>

                    <div className="slp-fc-hint-row slp-fc-hint-row--back">
                      <span aria-hidden="true">🔄</span>
                      <span>Nhấn vào thẻ để lật lại mặt câu hỏi</span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="slp-fc-side-arrow"
                onClick={nextFlashcard}
                disabled={activeFlashcardIndex >= totalCards - 1}
                aria-label="Thẻ tiếp theo"
              >
                ›
              </button>
            </div>

            {/* Bottom-Left Cute Mascot + Speech Bubble */}
            <div className="slp-fc-mascot-group" aria-hidden="true">
              <div className="slp-fc-speech-bubble">
                {isFlashcardFlipped ? (
                  <>
                    <strong>Ghi nhớ kỹ</strong>
                    <span>công thức này nhé!</span>
                  </>
                ) : (
                  <>
                    <strong>Hãy lật thẻ</strong>
                    <span>để xem đáp án nhé!</span>
                  </>
                )}
              </div>
              <div className="slp-fc-mascot-figure">
                <img
                  src={GAMIFICATION_ASSETS.flashcardMascot}
                  alt=""
                  className="slp-fc-mascot-img"
                />
              </div>
            </div>

            {/* Bottom-Right Wooden Signboard ("Cùng ôn lý thuyết nào!") */}
            <div className="slp-fc-woodsign" aria-hidden="true">
              <div className="slp-fc-woodsign__leaf slp-fc-woodsign__leaf--left" />
              <div className="slp-fc-woodsign__board">
                <strong>Cùng ôn</strong>
                <span>lý thuyết nào!</span>
              </div>
              <div className="slp-fc-woodsign__post" />
              <div className="slp-fc-woodsign__rock" />
            </div>
          </section>

          {/* 3. Bottom Control Bar (Thẻ trước | Lật thẻ | Thẻ tiếp) */}
          <div className="slp-fc-bottom-bar">
            <button
              type="button"
              className="slp-fc-nav-btn"
              onClick={prevFlashcard}
              disabled={activeFlashcardIndex <= 0}
            >
              <span aria-hidden="true">←</span>
              <span>Thẻ trước</span>
            </button>

            <button
              type="button"
              className="slp-fc-flip-btn"
              onClick={flipFlashcard}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="3" />
                <path d="M9 12h6" />
                <path d="m12 9 3 3-3 3" />
              </svg>
              <span>{isFlashcardFlipped ? 'Lật về câu hỏi' : 'Lật thẻ'}</span>
            </button>

            <button
              type="button"
              className="slp-fc-nav-btn"
              onClick={nextFlashcard}
              disabled={activeFlashcardIndex >= totalCards - 1}
            >
              <span>Thẻ tiếp</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>

        {/* RIGHT SIDEBAR COLUMN */}
        <aside className="slp-fc-sidebar">
          {/* Card 1: Thông tin nhiệm vụ */}
          <section className="slp-fc-side-card">
            <div className="slp-fc-side-card__head">
              <span className="slp-fc-side-card__head-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="8" y1="13" x2="16" y2="13" />
                  <line x1="8" y1="17" x2="12" y2="17" />
                </svg>
              </span>
              <h2>Thông tin nhiệm vụ</h2>
            </div>

            <div className="slp-fc-info-rows">
              <div className="slp-fc-info-row">
                <span className="slp-fc-info-row__label">
                  <span className="slp-fc-info-row__dot slp-fc-info-row__dot--blue" aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                    </svg>
                  </span>
                  Loại nhiệm vụ
                </span>
                <strong className="slp-fc-info-row__val">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.2" aria-hidden="true">
                    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                  </svg>
                  {flashcardDeck.taskTypeLabel}
                </strong>
              </div>

              <div className="slp-fc-info-row">
                <span className="slp-fc-info-row__label">
                  <span className="slp-fc-info-row__dot slp-fc-info-row__dot--slate" aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <rect x="3" y="4" width="18" height="18" rx="3" />
                      <polyline points="9 12 11 14 15 10" />
                    </svg>
                  </span>
                  Thời lượng dự kiến
                </span>
                <strong className="slp-fc-info-row__val">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.2" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <polyline points="12 7 12 12 15 14" />
                  </svg>
                  {flashcardDeck.estimatedDuration}
                </strong>
              </div>

              <div className="slp-fc-info-row">
                <span className="slp-fc-info-row__label">
                  <span className="slp-fc-info-row__dot slp-fc-info-row__dot--slate" aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <rect x="4" y="13" width="4" height="7" rx="1" />
                      <rect x="10" y="9" width="4" height="11" rx="1" />
                      <rect x="16" y="5" width="4" height="15" rx="1" />
                    </svg>
                  </span>
                  Mức độ
                </span>
                <strong className="slp-fc-info-row__val">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2.2" aria-hidden="true">
                    <rect x="4" y="13" width="4" height="7" rx="1" />
                    <rect x="10" y="9" width="4" height="11" rx="1" />
                    <rect x="16" y="5" width="4" height="15" rx="1" />
                  </svg>
                  {flashcardDeck.difficultyLabel}
                </strong>
              </div>

              <div className="slp-fc-info-row">
                <span className="slp-fc-info-row__label">
                  <span className="slp-fc-info-row__dot slp-fc-info-row__dot--gold" aria-hidden="true">
                    ★
                  </span>
                  Điểm thưởng
                </span>
                <strong className="slp-fc-info-row__val slp-fc-info-row__val--xp">
                  <span aria-hidden="true">⭐</span>
                  {flashcardDeck.xpReward}
                </strong>
              </div>
            </div>
          </section>

          {/* Card 2: Danh sách thẻ ghi nhớ */}
          <section className="slp-fc-side-card slp-fc-side-card--list">
            <div className="slp-fc-side-card__head slp-fc-side-card__head--between">
              <h2>Danh sách thẻ ghi nhớ</h2>
              <strong className="slp-fc-side-card__count">
                {currentCardNumber} / {totalCards}
              </strong>
            </div>

            <div className="slp-fc-card-list" role="list">
              {flashcardDeck.cards.map((card, index) => {
                const isActive = index === activeFlashcardIndex
                const isDone = card.completed && !isActive

                return (
                  <button
                    key={card.id}
                    type="button"
                    className={[
                      'slp-fc-list-item',
                      isActive ? 'slp-fc-list-item--active' : '',
                      isDone ? 'slp-fc-list-item--done' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => selectFlashcard(index)}
                  >
                    <span
                      className={[
                        'slp-fc-list-item__dot',
                        isActive
                          ? 'slp-fc-list-item__dot--active'
                          : isDone
                            ? 'slp-fc-list-item__dot--done'
                            : 'slp-fc-list-item__dot--pending',
                      ].join(' ')}
                      aria-hidden="true"
                    >
                      {isActive ? (
                        <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor">
                          <polygon points="7 4 20 12 7 20 7 4" />
                        </svg>
                      ) : isDone ? (
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      ) : null}
                    </span>
                    <span className="slp-fc-list-item__title">{card.sidebarTitle}</span>
                  </button>
                )
              })}
            </div>

            <div className="slp-fc-list-more" aria-hidden="true">
              •••
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}

