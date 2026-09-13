import type { MaterialFile } from '../../types/material.types'

export function DocumentPreviewSvg({ category }: { category?: MaterialFile['subjectCategory'] }) {
  switch (category) {
    case 'math':
      return (
        <svg viewBox="0 0 200 150" className="doc-preview-svg" aria-hidden="true">
          <rect width="200" height="150" fill="#ffffff" rx="4" />
          {/* Document Header */}
          <text x="100" y="24" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="700" fontFamily="sans-serif">
            BÀI TẬP TỔNG HỢP CHƯƠNG 1
          </text>
          <line x1="20" y1="32" x2="180" y2="32" stroke="#e2e8f0" strokeWidth="1" />
          {/* Section 1 */}
          <text x="20" y="46" fill="#1e293b" fontSize="8" fontWeight="700" fontFamily="sans-serif">
            1. Cho hàm số: y = f(x)
          </text>
          <text x="25" y="58" fill="#475569" fontSize="7" fontFamily="sans-serif">
            a) Tầm xác định của hàm số: D = R \ &#123; 0 &#125;
          </text>
          <text x="25" y="68" fill="#475569" fontSize="7" fontFamily="sans-serif">
            b) Khảo sát sự biến thiên và vẽ đồ thị hàm số khi m = 1.
          </text>
          {/* Formula box */}
          <rect x="25" y="75" width="150" height="24" fill="#f8fafc" stroke="#cbd5e1" strokeDasharray="2 2" rx="2" />
          <text x="100" y="90" textAnchor="middle" fill="#2563eb" fontSize="8" fontFamily="sans-serif">
            lim (x-&gt;0) (sin x / x) = 1
          </text>
          {/* Section 2 */}
          <text x="20" y="112" fill="#1e293b" fontSize="8" fontWeight="700" fontFamily="sans-serif">
            2. Bài toán:
          </text>
          <text x="25" y="124" fill="#475569" fontSize="7" fontFamily="sans-serif">
            Tìm giá trị lớn nhất và nhỏ nhất của hàm số trên đoạn [1; 3].
          </text>
          <line x1="20" y1="134" x2="180" y2="134" stroke="#f1f5f9" strokeWidth="1" />
        </svg>
      )

    case 'english':
      return (
        <svg viewBox="0 0 200 150" className="doc-preview-svg" aria-hidden="true">
          <rect width="200" height="150" fill="#ffffff" rx="4" />
          <text x="100" y="24" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="800" fontFamily="sans-serif">
            ENGLISH ASSIGNMENT
          </text>
          <line x1="20" y1="32" x2="180" y2="32" stroke="#cbd5e1" strokeWidth="1" />
          <text x="20" y="46" fill="#1e293b" fontSize="8" fontWeight="700" fontFamily="sans-serif">
            I. Open the brackets:
          </text>
          <text x="25" y="58" fill="#475569" fontSize="7" fontFamily="sans-serif">
            1. Tam (work) in this factory since last autumn.
          </text>
          <text x="25" y="68" fill="#475569" fontSize="7" fontFamily="sans-serif">
            2. If it (rain) tomorrow, we will stay at home.
          </text>
          <text x="25" y="78" fill="#475569" fontSize="7" fontFamily="sans-serif">
            3. She told me that she (be) tired.
          </text>
          <text x="20" y="94" fill="#1e293b" fontSize="8" fontWeight="700" fontFamily="sans-serif">
            II. Choose the best answer:
          </text>
          <text x="25" y="106" fill="#475569" fontSize="7" fontFamily="sans-serif">
            • Tam can speak English very (fluent / fluently).
          </text>
          <text x="25" y="116" fill="#475569" fontSize="7" fontFamily="sans-serif">
            • This is the house (where / which) I was born.
          </text>
          <text x="25" y="126" fill="#475569" fontSize="7" fontFamily="sans-serif">
            • She is interested (in / on / at) learning history.
          </text>
        </svg>
      )

    case 'literature':
      return (
        <svg viewBox="0 0 200 150" className="doc-preview-svg" aria-hidden="true">
          <rect width="200" height="150" fill="#ffffff" rx="4" />
          {/* Paragraph line with green highlighter overlay matching screenshot 3rd card! */}
          <line x1="20" y1="20" x2="140" y2="20" stroke="#94a3b8" strokeWidth="3" />
          <line x1="20" y1="30" x2="180" y2="30" stroke="#94a3b8" strokeWidth="2" />
          <rect x="20" y="38" width="130" height="8" fill="#86efac" opacity="0.8" rx="2" />
          <line x1="20" y1="42" x2="170" y2="42" stroke="#475569" strokeWidth="2" />
          <rect x="20" y="50" width="100" height="8" fill="#86efac" opacity="0.8" rx="2" />
          <line x1="20" y1="54" x2="160" y2="54" stroke="#475569" strokeWidth="2" />

          <text x="20" y="74" fill="#0f172a" fontSize="8" fontWeight="700" fontFamily="sans-serif">
            I. Phân tích bài thơ:
          </text>
          <line x1="25" y1="84" x2="165" y2="84" stroke="#94a3b8" strokeWidth="1.5" />
          <line x1="25" y1="92" x2="155" y2="92" stroke="#94a3b8" strokeWidth="1.5" />
          <line x1="25" y1="100" x2="145" y2="100" stroke="#94a3b8" strokeWidth="1.5" />
          <line x1="25" y1="114" x2="175" y2="114" stroke="#64748b" strokeWidth="1.5" />
          <line x1="25" y1="124" x2="160" y2="124" stroke="#64748b" strokeWidth="1.5" />
        </svg>
      )

    case 'physics':
      return (
        <svg viewBox="0 0 200 150" className="doc-preview-svg" aria-hidden="true">
          <rect width="200" height="150" fill="#ffffff" rx="4" />
          <text x="20" y="22" fill="#0f172a" fontSize="8" fontWeight="700" fontFamily="sans-serif">
            VẬT LÝ LỚP 12 - CHƯƠNG DAO ĐỘNG
          </text>
          <line x1="20" y1="28" x2="180" y2="28" stroke="#e2e8f0" strokeWidth="1" />
          {/* Sine wave diagram */}
          <path d="M 20 60 Q 40 35 60 60 T 100 60 T 140 60 T 180 60" fill="none" stroke="#2563eb" strokeWidth="1.5" />
          <line x1="20" y1="60" x2="180" y2="60" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />
          <text x="20" y="90" fill="#1e293b" fontSize="7" fontWeight="700" fontFamily="sans-serif">
            Phương trình dao động: x = A.cos(ωt + φ)
          </text>
          <text x="20" y="104" fill="#475569" fontSize="7" fontFamily="sans-serif">
            • Chu kỳ T = 2π / ω
          </text>
          <text x="20" y="116" fill="#475569" fontSize="7" fontFamily="sans-serif">
            • Vận tốc v = x' = -ωA.sin(ωt + φ)
          </text>
        </svg>
      )

    case 'circuits':
      return (
        <svg viewBox="0 0 200 150" className="doc-preview-svg" aria-hidden="true">
          <rect width="200" height="150" fill="#ffffff" rx="4" />
          {/* Circuit diagram preview matching card 5! */}
          <rect x="50" y="30" width="100" height="50" fill="none" stroke="#334155" strokeWidth="1.5" rx="2" />
          {/* Resistor zig-zag */}
          <rect x="80" y="24" width="40" height="12" fill="#ffffff" stroke="#2563eb" strokeWidth="1.5" />
          <text x="100" y="33" textAnchor="middle" fill="#2563eb" fontSize="7" fontWeight="700" fontFamily="sans-serif">R1</text>
          {/* Circle generator */}
          <circle cx="50" cy="55" r="8" fill="#ffffff" stroke="#334155" strokeWidth="1.5" />
          <text x="50" y="58" textAnchor="middle" fill="#334155" fontSize="7" fontFamily="sans-serif">E</text>

          <text x="20" y="105" fill="#0f172a" fontSize="8" fontWeight="700" fontFamily="sans-serif">
            Tính cường độ dòng điện I chạy trong mạch:
          </text>
          <text x="25" y="120" fill="#475569" fontSize="7" fontFamily="sans-serif">
            Áp dụng định luật Ohm: I = U / (R1 + R2)
          </text>
        </svg>
      )

    case 'chemistry':
      return (
        <svg viewBox="0 0 200 150" className="doc-preview-svg" aria-hidden="true">
          <rect width="200" height="150" fill="#ffffff" rx="4" />
          {/* Benzene ring and chemical structure preview matching card 6! */}
          <polygon points="100,20 120,32 120,55 100,67 80,55 80,32" fill="none" stroke="#2563eb" strokeWidth="1.5" />
          <circle cx="100" cy="43.5" r="10" fill="none" stroke="#2563eb" strokeWidth="1" />
          <line x1="100" y1="20" x2="100" y2="10" stroke="#2563eb" strokeWidth="1.5" />
          <text x="100" y="8" textAnchor="middle" fill="#2563eb" fontSize="7" fontWeight="700">OH</text>

          <text x="20" y="86" fill="#0f172a" fontSize="8" fontWeight="700" fontFamily="sans-serif">
            Phản ứng thế Hóa hữu cơ:
          </text>
          <text x="20" y="102" fill="#475569" fontSize="7" fontFamily="sans-serif">
            C6H5OH + 3Br2 -&gt; C6H2Br3OH + 3HBr
          </text>
          <text x="20" y="118" fill="#475569" fontSize="7" fontFamily="sans-serif">
            Hiện tượng: Xuất hiện kết tủa trắng.
          </text>
        </svg>
      )

    case 'math_advanced':
      return (
        <svg viewBox="0 0 200 150" className="doc-preview-svg" aria-hidden="true">
          <rect width="200" height="150" fill="#ffffff" rx="4" />
          {/* Coordinate axis graph matching card 7! */}
          <line x1="30" y1="120" x2="170" y2="120" stroke="#64748b" strokeWidth="1.5" />
          <line x1="100" y1="20" x2="100" y2="135" stroke="#64748b" strokeWidth="1.5" />
          {/* Parabola */}
          <path d="M 40 30 Q 100 130 160 30" fill="none" stroke="#2563eb" strokeWidth="2" />
          <text x="172" y="123" fill="#64748b" fontSize="7">x</text>
          <text x="103" y="18" fill="#64748b" fontSize="7">y</text>
        </svg>
      )

    case 'economics':
      return (
        <svg viewBox="0 0 200 150" className="doc-preview-svg" aria-hidden="true">
          <rect width="200" height="150" fill="#ffffff" rx="4" />
          {/* Supply & Demand Linear Graph matching card 8! */}
          <line x1="40" y1="120" x2="170" y2="120" stroke="#475569" strokeWidth="1.5" />
          <line x1="40" y1="20" x2="40" y2="120" stroke="#475569" strokeWidth="1.5" />
          {/* Demand curve */}
          <line x1="50" y1="30" x2="150" y2="110" stroke="#ef4444" strokeWidth="1.5" />
          <text x="153" y="113" fill="#ef4444" fontSize="7">D</text>
          {/* Supply curve */}
          <line x1="50" y1="110" x2="150" y2="30" stroke="#10b981" strokeWidth="1.5" />
          <text x="153" y="33" fill="#10b981" fontSize="7">S</text>
          {/* Equilibrium point */}
          <circle cx="100" cy="70" r="3" fill="#2563eb" />
          <text x="100" y="132" textAnchor="middle" fill="#475569" fontSize="7">Sản lượng (Q)</text>
          <text x="18" y="70" fill="#475569" fontSize="7">Giá (P)</text>
        </svg>
      )

    case 'biology':
      return (
        <svg viewBox="0 0 200 150" className="doc-preview-svg" aria-hidden="true">
          <rect width="200" height="150" fill="#ffffff" rx="4" />
          <rect x="20" y="20" width="160" height="6" fill="#86efac" opacity="0.7" rx="1" />
          <line x1="20" y1="23" x2="180" y2="23" stroke="#334155" strokeWidth="1.5" />
          <rect x="20" y="34" width="120" height="6" fill="#86efac" opacity="0.7" rx="1" />
          <line x1="20" y1="37" x2="170" y2="37" stroke="#334155" strokeWidth="1.5" />

          <text x="20" y="60" fill="#0f172a" fontSize="8" fontWeight="700" fontFamily="sans-serif">
            • Thuyết Di truyền học Mendel:
          </text>
          <text x="25" y="74" fill="#475569" fontSize="7" fontFamily="sans-serif">
            Quy luật phân li độc lập: AaBb x AaBb
          </text>
          <text x="25" y="88" fill="#475569" fontSize="7" fontFamily="sans-serif">
            Tỉ lệ kiểu hình F2: 9 : 3 : 3 : 1
          </text>
        </svg>
      )

    case 'history':
      return (
        <svg viewBox="0 0 200 150" className="doc-preview-svg" aria-hidden="true">
          <rect width="200" height="150" fill="#ffffff" rx="4" />
          <text x="20" y="24" fill="#0f172a" fontSize="9" fontWeight="800" fontFamily="sans-serif">
            A. Problems or Content
          </text>
          <line x1="20" y1="30" x2="180" y2="30" stroke="#cbd5e1" strokeWidth="1" />
          <text x="20" y="44" fill="#334155" fontSize="7" fontWeight="700" fontFamily="sans-serif">
            C1. Lịch sử Thế giới Hiện đại:
          </text>
          <text x="25" y="58" fill="#64748b" fontSize="6.5" fontFamily="sans-serif">
            1. Cuộc cách mạng công nghiệp lần thứ nhất khởi đầu tại Anh.
          </text>
          <text x="25" y="70" fill="#64748b" fontSize="6.5" fontFamily="sans-serif">
            2. Nguyên nhân bùng nổ chiến tranh thế giới thứ nhất (1914-1918).
          </text>
        </svg>
      )

    case 'database':
      return (
        <svg viewBox="0 0 200 150" className="doc-preview-svg" aria-hidden="true">
          <rect width="200" height="150" fill="#ffffff" rx="4" />
          <rect x="20" y="20" width="160" height="50" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" rx="2" />
          <line x1="20" y1="36" x2="180" y2="36" stroke="#cbd5e1" strokeWidth="1" />
          <line x1="70" y1="20" x2="70" y2="70" stroke="#cbd5e1" strokeWidth="1" />
          <line x1="130" y1="20" x2="130" y2="70" stroke="#cbd5e1" strokeWidth="1" />

          <text x="30" y="31" fill="#0f172a" fontSize="7" fontWeight="700">ID</text>
          <text x="80" y="31" fill="#0f172a" fontSize="7" fontWeight="700">Username</text>
          <text x="140" y="31" fill="#0f172a" fontSize="7" fontWeight="700">Role</text>

          <text x="30" y="50" fill="#475569" fontSize="6.5">1</text>
          <text x="80" y="50" fill="#475569" fontSize="6.5">teacher_nguyen</text>
          <text x="140" y="50" fill="#475569" fontSize="6.5">Teacher</text>

          <text x="20" y="90" fill="#2563eb" fontSize="7" fontWeight="700" fontFamily="monospace">
            SELECT * FROM Users WHERE Role = 'Teacher';
          </text>
        </svg>
      )

    case 'computer_science':
    default:
      return (
        <svg viewBox="0 0 200 150" className="doc-preview-svg" aria-hidden="true">
          <rect width="200" height="150" fill="#ffffff" rx="4" />
          <rect x="15" y="15" width="170" height="120" fill="#0f172a" rx="4" />
          <text x="25" y="35" fill="#38bdf8" fontSize="7" fontFamily="monospace">
            function solveProblem(n) &#123;
          </text>
          <text x="35" y="50" fill="#f43f5e" fontSize="7" fontFamily="monospace">
            if (n &lt;= 1) return 1;
          </text>
          <text x="35" y="65" fill="#e2e8f0" fontSize="7" fontFamily="monospace">
            return n * solveProblem(n - 1);
          </text>
          <text x="25" y="80" fill="#38bdf8" fontSize="7" fontFamily="monospace">
            &#125;
          </text>
          <text x="25" y="105" fill="#22c55e" fontSize="7" fontFamily="monospace">
            // Output: solveProblem(5) = 120
          </text>
        </svg>
      )
  }
}
