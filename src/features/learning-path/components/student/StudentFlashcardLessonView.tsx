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
    flipFlashcard,
    selectFlashcard,
    prevFlashcard,
    nextFlashcard,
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
