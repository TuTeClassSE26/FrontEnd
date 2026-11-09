import type { Question, QuestionSource, TopicLevel } from '../types/learningPath.types'

type BankItem = { text: string; options: string[]; answer: number; level: TopicLevel }

/** Demo-only question bank. The real "Kho đề" would be served by the question-bank API. */
const mcq: Record<string, BankItem[]> = {
  'Hàm số': [
    { text: 'Tập xác định của hàm số y = 1/(x − 2) là:', options: ['ℝ', 'ℝ \\ {2}', 'ℝ \\ {0}', '(2; +∞)'], answer: 1, level: 'Nhận biết' },
    { text: 'Cho hàm số f(x) = 3x − 5. Giá trị f(2) bằng:', options: ['1', '−1', '11', '−11'], answer: 0, level: 'Nhận biết' },
    { text: 'Hàm số nào sau đây là hàm số bậc nhất?', options: ['y = x²', 'y = 2x − 1', 'y = 1/x', 'y = √x'], answer: 1, level: 'Nhận biết' },
    { text: 'Tập xác định của hàm số y = √(x − 3) là:', options: ['[3; +∞)', '(3; +∞)', 'ℝ', '(−∞; 3]'], answer: 0, level: 'Thông hiểu' },
    { text: 'Hàm số y = −2x + 4 đồng biến hay nghịch biến trên ℝ?', options: ['Đồng biến', 'Nghịch biến', 'Không đổi', 'Không xác định'], answer: 1, level: 'Thông hiểu' },
    { text: 'Điểm nào thuộc đồ thị hàm số y = 2x + 1?', options: ['(0; 1)', '(1; 2)', '(2; 3)', '(−1; 1)'], answer: 0, level: 'Nhận biết' },
    { text: 'Cho f(x) = x² − 3x. Tính f(−1).', options: ['4', '−2', '2', '−4'], answer: 0, level: 'Vận dụng' },
    { text: 'Hàm số y = (m − 1)x + 2 đồng biến trên ℝ khi:', options: ['m > 1', 'm < 1', 'm = 1', 'm ≥ 1'], answer: 0, level: 'Vận dụng' },
  ],
  'Đồ thị': [
    { text: 'Đồ thị hàm số y = 2x − 4 cắt trục Oy tại điểm nào?', options: ['(0; −4)', '(2; 0)', '(0; 2)', '(−4; 0)'], answer: 0, level: 'Nhận biết' },
    { text: 'Điểm nào thuộc đồ thị hàm số y = x² − 4?', options: ['(2; 0)', '(1; 3)', '(0; 4)', '(3; 4)'], answer: 0, level: 'Nhận biết' },
    { text: 'Hàm số y = |x − 1| đồng biến trên khoảng nào?', options: ['(1; +∞)', '(−∞; 1)', 'ℝ', '(0; 1)'], answer: 0, level: 'Thông hiểu' },
    { text: 'Tìm giao điểm của đồ thị y = x + 1 và trục hoành.', options: ['(−1; 0)', '(1; 0)', '(0; 1)', '(0; −1)'], answer: 0, level: 'Nhận biết' },
    { text: 'Hệ số góc của đường thẳng đi qua A(0; 1) và B(1; 3) là:', options: ['2', '1', '3', '−2'], answer: 0, level: 'Thông hiểu' },
  ],
  'Hàm số bậc hai': [
    { text: 'Đỉnh của parabol y = x² − 4x + 3 là:', options: ['(2; −1)', '(−2; 1)', '(4; 3)', '(1; 0)'], answer: 0, level: 'Nhận biết' },
    { text: 'Trục đối xứng của parabol y = 2x² − 8x + 1 là:', options: ['x = 2', 'x = −2', 'x = 4', 'x = 1'], answer: 0, level: 'Thông hiểu' },
    { text: 'Parabol y = −x² + 2x quay bề lõm về phía nào?', options: ['Xuống dưới', 'Lên trên', 'Sang trái', 'Sang phải'], answer: 0, level: 'Nhận biết' },
    { text: 'Giá trị nhỏ nhất của y = x² − 6x + 10 là:', options: ['1', '10', '−1', '3'], answer: 0, level: 'Vận dụng' },
    { text: 'Parabol y = x² − 2x − 3 cắt trục hoành tại mấy điểm?', options: ['2', '1', '0', '3'], answer: 0, level: 'Thông hiểu' },
    { text: 'Hàm số y = ax² + bx + c (a > 0) đồng biến trên khoảng nào?', options: ['(−b/2a; +∞)', '(−∞; −b/2a)', 'ℝ', '(0; +∞)'], answer: 0, level: 'Thông hiểu' },
  ],
  Parabol: [
    { text: 'Tọa độ đỉnh của parabol y = −x² + 4x − 3 là:', options: ['(2; 1)', '(−2; 1)', '(2; −1)', '(1; 0)'], answer: 0, level: 'Thông hiểu' },
    { text: 'Phương trình trục đối xứng của y = x² + 6x + 5 là:', options: ['x = −3', 'x = 3', 'x = −6', 'x = 5'], answer: 0, level: 'Thông hiểu' },
  ],
  'Giải phương trình bậc nhất': [
    { text: 'Nghiệm của phương trình 2x − 6 = 0 là:', options: ['x = 3', 'x = −3', 'x = 6', 'x = 0'], answer: 0, level: 'Nhận biết' },
    { text: 'Phương trình 3x + 5 = 2x − 1 có nghiệm:', options: ['x = −6', 'x = 6', 'x = −4', 'x = 4'], answer: 0, level: 'Thông hiểu' },
    { text: 'Phương trình mx = 4 vô nghiệm khi:', options: ['m = 0', 'm = 4', 'm ≠ 0', 'm = −4'], answer: 0, level: 'Vận dụng' },
    { text: 'Nghiệm của (x − 1)/2 = 3 là:', options: ['x = 7', 'x = 5', 'x = 6', 'x = 4'], answer: 0, level: 'Thông hiểu' },
    { text: 'Phương trình 5x − 10 = 0 tương đương với:', options: ['x = 2', 'x = 5', 'x = −2', 'x = 10'], answer: 0, level: 'Nhận biết' },
    { text: 'Tìm m để x = 1 là nghiệm của 2x + m = 5.', options: ['m = 3', 'm = 2', 'm = −3', 'm = 7'], answer: 0, level: 'Vận dụng' },
  ],
  'Giải hệ phương trình bậc nhất': [
    { text: 'Nghiệm của hệ { x + y = 3; x − y = 1 } là:', options: ['(2; 1)', '(1; 2)', '(3; 0)', '(0; 3)'], answer: 0, level: 'Nhận biết' },
    { text: 'Hệ { 2x + y = 5; x − y = 1 } có nghiệm (x; y) bằng:', options: ['(2; 1)', '(1; 3)', '(3; −1)', '(2; −1)'], answer: 0, level: 'Thông hiểu' },
    { text: 'Hệ { x + 2y = 4; 2x + 4y = 8 } có bao nhiêu nghiệm?', options: ['Vô số', 'Một', 'Vô nghiệm', 'Hai'], answer: 0, level: 'Thông hiểu' },
    { text: 'Hai số có tổng 10 và hiệu 4. Số lớn là:', options: ['7', '6', '8', '5'], answer: 0, level: 'Vận dụng' },
  ],
  'Bất phương trình bậc nhất': [
    { text: 'Tập nghiệm của 2x − 4 > 0 là:', options: ['(2; +∞)', '(−∞; 2)', '[2; +∞)', 'ℝ'], answer: 0, level: 'Nhận biết' },
    { text: 'Nghiệm nguyên nhỏ nhất của x + 3 ≥ 5 là:', options: ['2', '3', '1', '5'], answer: 0, level: 'Thông hiểu' },
    { text: 'Bất phương trình −3x < 9 có tập nghiệm:', options: ['(−3; +∞)', '(−∞; −3)', '(3; +∞)', '(−∞; 3)'], answer: 0, level: 'Thông hiểu' },
    { text: 'Có bao nhiêu số nguyên dương thỏa x − 4 < 0?', options: ['3', '4', '5', '2'], answer: 0, level: 'Vận dụng' },
    { text: 'Tập nghiệm của (x − 1)/2 ≤ 1 là:', options: ['(−∞; 3]', '[3; +∞)', '(−∞; 1]', '(−∞; 2]'], answer: 0, level: 'Nhận biết' },
    { text: 'Tìm m để mx > 2 có nghiệm với mọi x > 0.', options: ['m > 0', 'm < 0', 'm = 0', 'm ≠ 0'], answer: 0, level: 'Vận dụng' },
  ],
  'Biểu diễn miền nghiệm': [
    { text: 'Miền nghiệm của x + y ≤ 3 là nửa mặt phẳng chứa điểm nào?', options: ['(0; 0)', '(3; 3)', '(2; 2)', '(4; 0)'], answer: 0, level: 'Nhận biết' },
    { text: 'Điểm nào thuộc miền nghiệm của x − y > 1?', options: ['(3; 1)', '(1; 3)', '(0; 0)', '(1; 1)'], answer: 0, level: 'Thông hiểu' },
    { text: 'Đường biên của miền nghiệm 2x + y ≥ 4 là đường thẳng:', options: ['2x + y = 4', 'x + 2y = 4', '2x − y = 4', 'x + y = 4'], answer: 0, level: 'Nhận biết' },
  ],
}

const essay: Record<string, Omit<BankItem, 'options' | 'answer'>[]> = {
  'Đồ thị': [
    { text: 'Cho hàm số y = x² − 2x − 3. Hãy vẽ đồ thị và nêu các giao điểm với hai trục tọa độ.', level: 'Vận dụng' },
    { text: 'Đọc đồ thị đã cho và lập bảng biến thiên của hàm số trên đoạn [−2; 3].', level: 'Vận dụng' },
  ],
  Parabol: [
    { text: 'Một cổng hình parabol rộng 8 m, cao 4 m. Viết phương trình parabol và tính chiều cao tại điểm cách tâm 2 m.', level: 'Vận dụng cao' },
    { text: 'Tìm giá trị lớn nhất của diện tích hình chữ nhật có chu vi 20 m.', level: 'Vận dụng cao' },
  ],
  'Giải phương trình bậc nhất': [
    { text: 'Một người đi xe máy từ A đến B với vận tốc 40 km/h, lúc về 50 km/h, tổng thời gian 4,5 giờ. Tính quãng đường AB.', level: 'Vận dụng' },
    { text: 'Giải và biện luận phương trình m(x − 1) = 2x + 3 theo tham số m.', level: 'Vận dụng cao' },
    { text: 'Hai vòi nước cùng chảy đầy bể sau 6 giờ. Nếu vòi một chảy riêng mất 10 giờ, hỏi vòi hai chảy riêng mất bao lâu?', level: 'Vận dụng' },
  ],
}

export const minutesPerQuestion = (method: string) => (method === 'Tự luận' ? 12.5 : method === 'Thực hành' ? 20 : 2.5)

let counter = 1000
const nextId = () => ++counter

/** Builds `count` questions for a topic starting at bank position `from`; falls back to generic wording when the bank runs out. */
export function buildQuestions(
  topic: string,
  method: string,
  count: number,
  source: QuestionSource,
  from = 0,
): Question[] {
  const isEssay = method === 'Tự luận'
  return Array.from({ length: count }, (_, offset) => {
    const position = from + offset
    const minutes = minutesPerQuestion(method)
    if (isEssay) {
      const item = essay[topic]?.[position]
      return {
        id: nextId(),
        text: item?.text ?? `Trình bày lời giải bài tập vận dụng "${topic}" (câu ${position + 1}).`,
        options: [],
        answer: -1,
        level: item?.level ?? 'Vận dụng',
        minutes,
        explanation: '',
        source,
      }
    }
    const item = mcq[topic]?.[position]
    return {
      id: nextId(),
      text: item?.text ?? `Chọn phát biểu đúng về "${topic}" (câu ${position + 1}).`,
      options: item?.options ?? ['Phát biểu A', 'Phát biểu B', 'Phát biểu C', 'Phát biểu D'],
      answer: item?.answer ?? 0,
      level: item?.level ?? 'Thông hiểu',
      minutes,
      explanation: '',
      source,
    }
  })
}
