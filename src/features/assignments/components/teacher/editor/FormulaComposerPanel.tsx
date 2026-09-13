import { useEffect, useRef, useState } from 'react'
import { MathfieldElement } from 'mathlive'
import katex from 'katex'
import 'katex/contrib/mhchem'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'

const templates = [
  ['Phân số', '\\frac{#0}{#0}'], ['Căn', '\\sqrt{#0}'], ['Số mũ', '#0^{#0}'],
  ['Chỉ số', '#0_{#0}'], ['Hệ phương trình', '\\begin{cases}#0 &= #0\\\\#0 &= #0\\end{cases}'],
  ['Tích phân', '\\int_{#0}^{#0} #0 \\, dx'], ['Vectơ', '\\vec{#0}'],
  ['Omega', '\\Omega'], ['Lambda', '\\lambda'], ['Đơn vị', '\\mathrm{#0}'],
]

interface Props { initialValue: string; onCancel: () => void; onApply: (value: string) => void }

export function FormulaComposerPanel({ initialValue, onCancel, onApply }: Props) {
  const chemical = initialValue.startsWith('\\ce{')
  const [mode, setMode] = useState<'math' | 'chemistry'>(chemical ? 'chemistry' : 'math')
  const [latex, setLatex] = useState(chemical ? '' : initialValue)
  const [chemistry, setChemistry] = useState(chemical ? initialValue.slice(4, -1) : '2 H2 + O2 -> 2 H2O')
  const host = useRef<HTMLDivElement>(null)
  const keyboardHost = useRef<HTMLDivElement>(null)
  const mathfield = useRef<MathfieldElement | null>(null)
  const [keyboardHeight, setKeyboardHeight] = useState(0)
  const chemistryInput = useRef<HTMLInputElement>(null)
  const initialMath = useRef(latex)
  initialMath.current = latex

  useEffect(() => {
    if (mode !== 'math' || !host.current) return
    MathfieldElement.fontsDirectory = '/assets/mathlive/fonts'
    MathfieldElement.soundsDirectory = null
    const field = new MathfieldElement()
    field.mathVirtualKeyboardPolicy = 'manual'
    field.value = initialMath.current
    field.setAttribute('aria-label', 'Nhập công thức Toán Lý')
    const input = () => setLatex(field.value)
    field.addEventListener('input', input)
    host.current.append(field)
    field.menuItems = []
    mathfield.current = field
    const keyboard = window.mathVirtualKeyboard
    keyboard.container = keyboardHost.current
    keyboard.layouts = ['numeric', 'symbols', 'alphabetic']
    const resize = () => setKeyboardHeight(keyboard.visible ? keyboard.boundingRect.height : 0)
    keyboard.addEventListener('geometrychange', resize)
    field.focus()
    return () => {
      keyboard.hide({ animate: false })
      keyboard.removeEventListener('geometrychange', resize)
      keyboard.container = document.body
      field.removeEventListener('input', input)
      field.remove()
      mathfield.current = null
      setKeyboardHeight(0)
    }
  }, [mode])

  useEffect(() => { if (mode === 'chemistry') chemistryInput.current?.focus() }, [mode])

  const insertChemical = (text: string) => {
    const input = chemistryInput.current
    const start = input?.selectionStart ?? chemistry.length
    const end = input?.selectionEnd ?? start
    setChemistry(chemistry.slice(0, start) + text + chemistry.slice(end))
    requestAnimationFrame(() => { input?.focus(); input?.setSelectionRange(start + text.length, start + text.length) })
  }
  const value = mode === 'math' ? latex : `\\ce{${chemistry}}`
  let valid = Boolean((mode === 'math' ? latex : chemistry).trim())
  if (valid) {
    try { katex.renderToString(value, { throwOnError: true, strict: false }) }
    catch { valid = false }
  }
  return <div className="assignment-formula-backdrop">
    <section className="assignment-formula-panel" role="dialog" aria-modal="true" aria-label="Chỉnh công thức" onKeyDown={(event) => {
      if (event.key === 'Escape') { event.stopPropagation(); onCancel() }
      if (event.key === 'Tab') {
        const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input, math-field')).filter((item) => item.getClientRects().length)
        if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1)?.focus() }
        else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0]?.focus() }
      }
    }}>
      <header><strong>Chỉnh công thức</strong><button type="button" onClick={onCancel} aria-label="Đóng chỉnh công thức">×</button></header>
      <div className="assignment-formula-panel__body">
        <div className="assignment-formula-panel__tabs">
          <button type="button" aria-pressed={mode === 'math'} onClick={() => setMode('math')}>Toán · Lý</button>
          <button type="button" aria-pressed={mode === 'chemistry'} onClick={() => setMode('chemistry')}>Hóa học</button>
        </div>
        {mode === 'math' ? <>
          <p>Chọn mẫu rồi điền vào các ô. Nhấn Tab để chuyển ô.</p>
          <div className="assignment-formula-panel__templates">{templates.map(([label, template]) => <button key={label} type="button" onClick={() => { mathfield.current?.focus(); mathfield.current?.insert(template) }}>{label}</button>)}</div>
          <div ref={host} />
          <button type="button" onClick={() => {
            mathfield.current?.focus()
            window.mathVirtualKeyboard.visible = !window.mathVirtualKeyboard.visible
          }}>Bàn phím công thức</button>
        </> : <>
          <label>Chất hoặc phản ứng<input ref={chemistryInput} aria-label="Chất hoặc phản ứng" value={chemistry} onChange={(event) => setChemistry(event.target.value)} /></label>
          <p>Gõ H2O, SO4^2- hoặc 2 H2 + O2. Chọn ký hiệu để thêm vào vị trí con trỏ.</p>
          <div className="assignment-formula-panel__templates">{[['Chỉ số ₂', '2'], ['Điện tích ²⁻', '^2-'], ['→', ' -> '], ['⇌', ' <=> '], ['Nhiệt độ', ' ->[t°] '], ['Xúc tác', ' ->[Pt] '], ['Kết tủa ↓', ' v'], ['Khí ↑', ' ^']].map(([label, text]) => <button key={label} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => insertChemical(text)}>{label}</button>)}</div>
          <AssignmentRichContent content={`$${value}$`} />
        </>}
      </div>
      <div ref={keyboardHost} className="assignment-formula-keyboard" style={{ height: keyboardHeight }} />
      {!valid && value.trim() && <p className="assignment-formula-panel__validation" role="status">Điền đầy đủ các ô và kiểm tra công thức trước khi áp dụng.</p>}
      <footer><button type="button" onClick={onCancel}>Hủy</button><button type="button" className="is-primary" disabled={!valid} onClick={() => onApply(value)}>Áp dụng công thức</button></footer>
    </section>
  </div>
}
