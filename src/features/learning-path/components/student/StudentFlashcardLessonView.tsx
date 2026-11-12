import { useState } from 'react'
import { GAMIFICATION_ASSETS } from '@/shared/components/gamification'
import type { StudentLearningPathFlow } from '../../hooks/useStudentLearningPath'

interface StudentFlashcardLessonViewProps {
  flow: StudentLearningPathFlow
}

export function StudentFlashcardLessonView({ flow }: StudentFlashcardLessonViewProps) {
  const {
    state,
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
    openMatchingExercise,
    backToStageDetail,
  } = flow

  const [soundEnabled, setSoundEnabled] = useState<boolean>(true)

  const totalCards = flashcardDeck.cards.length
  const currentCardNumber = activeFlashcardIndex + 1
  const progressPercent =
    totalCards > 0 ? Math.round((currentCardNumber / totalCards) * 100) : 0

  // 6 pagination dots for fullscreen mode (windowed around active card or first 6)
  const dotIndices = [0, 1, 2, 3, 4, 5]

  /* =========================================================
     FULLSCREEN IMMERSIVE BALCONY VIEW (Matches reference 100%)
     ========================================================= */
  if (isFlashcardFullscreen) {
    return (
      <div className="slp-fc-fs" role="dialog" aria-label="Học lý thuyết toàn màn hình">
        {/* Scenic Balcony Lake Background */}
        <img
          src={GAMIFICATION_ASSETS.flashcardBalconyBg}
          alt=""
          className="slp-fc-fs__bg"
        />

        {/* Bottom-Right Stack of 3 Books (ĐẠI SỐ, HÌNH HỌC, TOÁN NÂNG CAO) & Pencil Cup */}
        <img
          src={GAMIFICATION_ASSETS.flashcardBooksCorner}
          alt=""
          className="slp-fc-fs__books-corner"
          aria-hidden="true"
        />

        {/* TOP BAR */}
        <header className="slp-fc-fs__topbar">
          {/* Top-Left: Back Circle Button + Topic Selector Pill */}
          <div className="slp-fc-fs__top-left">
            <button
              type="button"
              className="slp-fc-fs__back-circle"
              onClick={backToStageDetail}
              aria-label="Quay về bản đồ tuần học"
              title="Quay về bản đồ tuần học"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            </button>

            <button
              type="button"
              className="slp-fc-fs__topic-pill"
              onClick={() => openMatchingExercise()}
              title="Chuyển sang nhiệm vụ tiếp theo: Nối câu"
            >
              <span className="slp-fc-fs__topic-icon" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                </svg>
              </span>
              <span className="slp-fc-fs__topic-text">
                <small>Toán 9A</small>
                <strong>Ôn phép biến đổi đại số</strong>
              </span>
              <svg
                className="slp-fc-fs__topic-chevron"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
          </div>

          {/* Top-Center: Progress Bar with Treasure Chest */}
          <div className="slp-fc-fs__progress">
            <div className="slp-fc-fs__progress-track-col">
              <span className="slp-fc-fs__progress-label">Tiến độ học tập</span>
              <div className="slp-fc-fs__progress-bar" aria-hidden="true">
                <div
                  className="slp-fc-fs__progress-fill"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
            <img
              src={GAMIFICATION_ASSETS.rewardChest}
              alt=""
              className="slp-fc-fs__progress-chest"
              aria-hidden="true"
            />
            <strong className="slp-fc-fs__progress-count">
              {currentCardNumber} / {totalCards} thẻ
            </strong>
          </div>

          {/* Top-Right: Gamification Stats Pill + Exit ("Thoát") Button */}
          <div className="slp-fc-fs__top-right">
            <div className="slp-fc-fs__stats-pill">
              <div className="slp-fc-fs__stat-item">
                <img
                  src={GAMIFICATION_ASSETS.streakFire}
                  alt=""
                  className="slp-fc-fs__stat-img"
                  aria-hidden="true"
                />
                <div className="slp-fc-fs__stat-meta">
                  <strong>{state.streakDays}</strong>
                  <span>Chuỗi học</span>
                </div>
              </div>

              <div className="slp-fc-fs__stat-item">
                <span className="slp-fc-fs__stat-star" aria-hidden="true">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="#fbbf24" stroke="#d97706" strokeWidth="1.4">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </span>
                <div className="slp-fc-fs__stat-meta">
                  <strong>120</strong>
                  <span>Điểm XP</span>
                </div>
              </div>

              <div className="slp-fc-fs__stat-item">
                <img
                  src={GAMIFICATION_ASSETS.achievementMedal}
                  alt=""
                  className="slp-fc-fs__stat-img"
                  aria-hidden="true"
                />
                <div className="slp-fc-fs__stat-meta">
                  <strong>1/8</strong>
                  <span>Huân chương</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="slp-fc-fs__exit-btn"
              onClick={backToStageDetail}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>Thoát</span>
            </button>
          </div>
        </header>

        {/* RIGHT FLOATING ACTION BUTTONS (Toàn màn hình | Âm thanh | Báo cáo) */}
        <aside className="slp-fc-fs__side-actions" aria-label="Công cụ nhanh">
          <div className="slp-fc-fs__side-item">
            <button
              type="button"
              className="slp-fc-fs__side-circle"
              onClick={() => openMatchingExercise()}
              aria-label="Chuyển sang Nối câu"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 3H5a2 2 0 0 0-2 2v3" />
                <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
                <path d="M3 16v3a2 2 0 0 0 2 2h3" />
                <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
              </svg>
            </button>
            <span className="slp-fc-fs__side-label">Toàn màn hình</span>
          </div>

          <div className="slp-fc-fs__side-item">
            <button
              type="button"
              className="slp-fc-fs__side-circle"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
            >
              {soundEnabled ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="#2563eb" stroke="#2563eb" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" fill="none" strokeWidth="2.2" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" fill="none" strokeWidth="2.2" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              )}
            </button>
            <span className="slp-fc-fs__side-label">Âm thanh</span>
          </div>

          <div className="slp-fc-fs__side-item">
            <button
              type="button"
              className="slp-fc-fs__side-circle"
              onClick={toggleFlashcardGuide}
              aria-label="Xem báo cáo tiến độ thẻ"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="12" width="4" height="8" rx="1" />
                <rect x="10" y="6" width="4" height="14" rx="1" />
                <rect x="16" y="9" width="4" height="11" rx="1" />
              </svg>
            </button>
            <span className="slp-fc-fs__side-label">Báo cáo</span>
          </div>
        </aside>

        {/* CENTER STACKED 3D FLASHCARD + LEFT/RIGHT ARROWS + BOTTOM CONTROLS */}
        <main className="slp-fc-fs__center">
          <div className="slp-fc-fs__card-row">
            {/* Left Arrow: Thẻ trước */}
            <div className="slp-fc-fs__arrow-wrap">
              <button
                type="button"
                className="slp-fc-fs__arrow-btn"
                onClick={prevFlashcard}
                disabled={activeFlashcardIndex <= 0}
                aria-label="Thẻ trước"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <span className="slp-fc-fs__arrow-label">Thẻ trước</span>
            </div>

            {/* 3D Stacked Card Scene */}
            <div className="slp-fc-fs__scene">
              {/* Fan/Stacked White Card Layers Behind */}
              <div className="slp-fc-fs__stack slp-fc-fs__stack--3" aria-hidden="true" />
              <div className="slp-fc-fs__stack slp-fc-fs__stack--2" aria-hidden="true" />
              <div className="slp-fc-fs__stack slp-fc-fs__stack--1" aria-hidden="true" />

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
                    ? `Đáp án câu ${currentCardNumber}: ${currentFlashcard.answerFormula}. Nhấn để lật lại câu hỏi.`
                    : `Câu hỏi ${currentCardNumber}: ${currentFlashcard.question}. Nhấn để lật xem đáp án.`
                }
              >
                {/* FRONT FACE: QUESTION */}
                <div className="slp-fc-face slp-fc-face--front slp-fc-fs__face">
                  <div className="slp-fc-face__top">
                    <span className="slp-fc-fs__card-num-badge">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="4" y="3" width="16" height="18" rx="2" />
                        <line x1="8" y1="8" x2="16" y2="8" />
                        <line x1="8" y1="12" x2="16" y2="12" />
                        <line x1="8" y1="16" x2="12" y2="16" />
                      </svg>
                      Câu {currentCardNumber} / {totalCards}
                    </span>

                    <span className="slp-fc-tag slp-fc-tag--question">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="4" y="3" width="16" height="18" rx="2" />
                        <polyline points="9 12 11 14 15 10" />
                      </svg>
                      Câu hỏi
                    </span>
                  </div>

                  {/* Subtle Watermarks matching reference */}
                  <span className="slp-fc-fs__wm slp-fc-fs__wm--hourglass" aria-hidden="true">
                    ⏳
                  </span>
                  <span className="slp-fc-fs__wm slp-fc-fs__wm--bulb" aria-hidden="true">
                    💡
                  </span>
                  <span className="slp-fc-fs__wm slp-fc-fs__wm--q-left" aria-hidden="true">
                    ?
                  </span>
                  <span className="slp-fc-fs__wm slp-fc-fs__wm--q-right" aria-hidden="true">
                    ?
                  </span>

                  <div className="slp-fc-face__center">
                    <h2 className="slp-fc-fs__question-title">{currentFlashcard.question}</h2>
                  </div>
                </div>

                {/* BACK FACE: ANSWER */}
                <div className="slp-fc-face slp-fc-face--back slp-fc-fs__face">
                  <div className="slp-fc-face__top">
                    <span className="slp-fc-fs__card-num-badge">
                      Câu {currentCardNumber} / {totalCards}
                    </span>

                    <span className="slp-fc-tag slp-fc-tag--answer">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      Đáp án
                    </span>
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
                </div>
              </div>
            </div>

            {/* Right Arrow: Thẻ tiếp */}
            <div className="slp-fc-fs__arrow-wrap">
              <button
                type="button"
                className="slp-fc-fs__arrow-btn"
                onClick={nextFlashcard}
                disabled={activeFlashcardIndex >= totalCards - 1}
                aria-label="Thẻ tiếp"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
              <span className="slp-fc-fs__arrow-label">Thẻ tiếp</span>
            </div>
          </div>

          {/* Pagination Dots */}
          <div className="slp-fc-fs__dots" role="tablist" aria-label="Chọn nhanh thẻ ghi nhớ">
            {dotIndices.map((dotIdx) => {
              const isCurrent = dotIdx === activeFlashcardIndex
              return (
                <button
                  key={dotIdx}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Thẻ ${dotIdx + 1}`}
                  className={[
                    'slp-fc-fs__dot',
                    isCurrent ? 'slp-fc-fs__dot--active' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => selectFlashcard(dotIdx)}
                />
              )
            })}
          </div>

          {/* White Rounded Hint Pill */}
          <div className="slp-fc-fs__hint-pill">
            <span className="slp-fc-fs__hint-bulb" aria-hidden="true">
              💡
            </span>
            <span>
              {isFlashcardFlipped
                ? 'Nhấn vào thẻ hoặc nút bên dưới để lật lại câu hỏi nhé!'
                : currentFlashcard.hintText}
            </span>
          </div>

          {/* Large Blue Flip CTA Button */}
          <button
            type="button"
            className="slp-fc-fs__flip-btn"
            onClick={flipFlashcard}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
              <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
              <path d="M16 16h5v5" />
            </svg>
            <span>{isFlashcardFlipped ? 'Lật về câu hỏi' : 'Lật thẻ'}</span>
          </button>
        </main>

        {/* BOTTOM-LEFT BOY WITH TABLET + SPEECH BUBBLE + TÙY CHỌN BUTTON */}
        <div className="slp-fc-fs__hero-area" aria-hidden="true">
          <div className="slp-fc-fs__speech">
            <strong>Cố gắng lên!</strong>
            <span>Bạn làm rất tốt!</span>
          </div>
          <img
            src={GAMIFICATION_ASSETS.flashcardBoyTablet}
            alt=""
            className="slp-fc-fs__boy-img"
          />
        </div>

        <button
          type="button"
          className="slp-fc-fs__options-btn"
          onClick={toggleFlashcardGuide}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          <span>Tùy chọn</span>
        </button>
      </div>
    )
  }

  /* =========================================================
     DEFAULT COMPACT FLASHCARD VIEW ("Màn nhỏ")
     ========================================================= */
  return (
    <div className="slp-fc-wrapper">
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

            <div className="slp-fc-header__right-group">
              <button
                type="button"
                className="slp-fc-next-task-btn"
                onClick={() => openMatchingExercise()}
              >
                <span>Nhiệm vụ tiếp: Nối câu →</span>
              </button>
              <div className="slp-fc-header__xp" aria-label={`Điểm thưởng ${flashcardDeck.xpReward}`}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="#f59e0b" aria-hidden="true">
                  <path d="M18 4V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v1H3a1 1 0 0 0-1 1v2a5 5 0 0 0 4.3 4.95A6.01 6.01 0 0 0 11 15.9V19H8a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2h-3v-3.1a6.01 6.01 0 0 0 4.7-3.95A5 5 0 0 0 22 7V5a1 1 0 0 0-1-1h-3ZM4 7V6h2v3.8A3 3 0 0 1 4 7Zm16 0a3 3 0 0 1-2 2.8V6h2v1Z" />
                </svg>
                <strong>{flashcardDeck.xpReward}</strong>
              </div>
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
                  <span>Toàn màn hình</span>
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
