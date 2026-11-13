export interface QuizCheer {
  title: string
  note: string
}

/**
 * What the mascot says after an answer, by the run of correct or wrong answers ending at the latest one.
 * XP shown here only mentions what is really granted: +10 per correct answer.
 */
export function quizCheer(correctRun: number, wrongRun: number): QuizCheer {
  if (correctRun > 0) {
    if (correctRun === 1) return { title: 'Chính xác!', note: '+10 XP · Giữ vững phong độ nhé!' }
    if (correctRun === 2) return { title: 'Thổi lửa lên nào!!!', note: '+10 XP · Chuỗi đúng 2' }
    if (correctRun <= 4) return { title: 'Đỉnh của chóp!!!', note: `+10 XP · Phong độ đang lên! Chuỗi đúng ${correctRun}` }
    if (correctRun <= 7) return { title: 'Vip pro luôn chèn!!!', note: `+10 XP · Chuỗi đúng ${correctRun}` }
    if (correctRun <= 9) return { title: 'Bá khí thật đấy!!!', note: `Không gì cản nổi! Chuỗi đúng ${correctRun}` }
    return { title: 'Sư phụ ơi!!!', note: `Sư phụ có nhận đệ tử hem!!! Chuỗi đúng ${correctRun}` }
  }
  if (wrongRun === 1) return { title: 'Có một sự nhầm lẫn !?', note: 'Không sao, thử sức ở câu tiếp theo nhé!' }
  if (wrongRun === 2) return { title: 'Hiểu lầm rùi !?', note: 'Bình tĩnh nào! Một chút nhầm lẫn thôi, mình tiếp tục nhé!' }
  if (wrongRun === 3) return { title: 'Hiểu lầm hơi nhiều !?', note: 'Hình như kiến thức đang trốn đâu đó rồi! Cùng tìm lại nhé!' }
  if (wrongRun === 4) return { title: 'Baby, mình cần xem lại rồi!', note: 'Có vẻ chúng ta cần ôn lại một chút trước khi tiến xa hơn!' }
  return {
    title: 'Cần lắm một ngọn lửa!!!',
    note: 'Đừng để chuỗi sai làm bạn nản lòng! Một câu đúng có thể bắt đầu lại tất cả!',
  }
}

export type QuizBannerIcon = 'flame' | 'question' | 'alert' | 'search' | 'book'

/** What pops up after an answer: a toast over the game banner, or (every 5th correct answer in a row) the big flame. */
export interface QuizBanner {
  /** `flame` is the full-screen streak flame; `toast` replaces the wood banner for a moment. */
  kind: 'toast' | 'flame'
  tone: 'praise' | 'cheer'
  /** Round badge of the toast: a flame with the run on it for praise, a symbol for cheering. */
  icon: QuizBannerIcon
  /** The run it is about: correct answers in a row (praise) or wrong ones (cheer). */
  run: number
  title: string
  sub: string
  /** Toast: the +10 XP of the answer. Flame: the streak reward it grants, if any. */
  xp?: string
  /** Colour step of the praise badge, 1 (warm) to 4 (gold). */
  level: 1 | 2 | 3 | 4
  /** How long it stays, in ms (1–3 s). */
  duration: number
}

/** Every Nth correct answer in a row gets the flame instead of a toast. */
export const FLAME_EVERY = 5
export const TOAST_MS = 2200
export const FLAME_MS = 3000

const WRONG_ICONS: QuizBannerIcon[] = ['question', 'alert', 'search', 'book', 'flame']

/** A single correct answer is already said by the explanation card, so it gets no banner. */
/** `reward` is the streak reward the flame announces, when this run earns one (e.g. "+50 XP"). */
export function quizBanner(correctRun: number, wrongRun: number, reward?: string): QuizBanner | null {
  if (correctRun >= 2) {
    const flame = correctRun % FLAME_EVERY === 0
    return {
      kind: flame ? 'flame' : 'toast',
      tone: 'praise',
      icon: 'flame',
      run: correctRun,
      title: quizCheer(correctRun, 0).title,
      sub: `Đúng ${correctRun} câu liên tiếp`,
      xp: flame ? reward : '+10 XP',
      level: correctRun <= 4 ? 1 : correctRun <= 7 ? 2 : correctRun <= 9 ? 3 : 4,
      duration: flame ? FLAME_MS : TOAST_MS,
    }
  }
  if (wrongRun >= 1) {
    return {
      kind: 'toast',
      tone: 'cheer',
      icon: WRONG_ICONS[Math.min(wrongRun, 5) - 1],
      run: wrongRun,
      title: quizCheer(0, wrongRun).title,
      sub: wrongRun === 1 ? 'Sai câu đầu tiên' : wrongRun >= 5 ? 'Sai liên tiếp từ 5 câu' : `Sai ${wrongRun} câu liên tiếp`,
      level: 1,
      duration: TOAST_MS,
    }
  }
  return null
}
