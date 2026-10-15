import { CloseOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import katex from 'katex'
import 'katex/contrib/mhchem'
import { MathfieldElement } from 'mathlive'
import 'mathlive/static.css'
import { useEffect, useRef, useState } from 'react'
import './formula-composer.css'

interface Props { initialValue: string; onCancel: () => void; onApply: (value: string) => void }

export function FormulaComposerPanel({ initialValue, onCancel, onApply }: Props) {
  const [latex, setLatex] = useState(initialValue)
  const host = useRef<HTMLDivElement>(null)
  const keyboardHost = useRef<HTMLDivElement>(null)
  const [keyboardHeight, setKeyboardHeight] = useState(0)
  const initialMath = useRef(initialValue)
  initialMath.current = initialValue

  useEffect(() => {
    if (!host.current) return
    MathfieldElement.soundsDirectory = null
    const field = new MathfieldElement()
    field.mathVirtualKeyboardPolicy = 'manual'
    field.value = initialMath.current
    field.setAttribute('aria-label', 'Nhập công thức')
    const input = () => setLatex(field.value)
    field.addEventListener('input', input)
    host.current.append(field)
    try { field.menuItems = [] } catch { /* menu is optional */ }

    const keyboard = window.mathVirtualKeyboard
    keyboard.container = keyboardHost.current
    keyboard.layouts = ['numeric', 'symbols', 'alphabetic']
    const resize = () => {
      const h = keyboard.boundingRect?.height
      setKeyboardHeight(keyboard.visible && typeof h === 'number' && Number.isFinite(h) ? h : 0)
    }
    keyboard.addEventListener('geometrychange', resize)
    const showKeyboard = () => {
      keyboard.container = keyboardHost.current
      keyboard.show({ animate: false })
    }
    field.addEventListener('focusin', showKeyboard)
    field.focus()
    showKeyboard()
    requestAnimationFrame(showKeyboard)

    return () => {
      keyboard.hide({ animate: false })
      keyboard.removeEventListener('geometrychange', resize)
      keyboard.container = document.body
      field.removeEventListener('focusin', showKeyboard)
      field.removeEventListener('input', input)
      field.remove()
      setKeyboardHeight(0)
    }
  }, [])

  const value = latex
  let valid = Boolean(value.trim())
  if (valid) {
    try { katex.renderToString(value, { throwOnError: true, strict: false }) }
    catch { valid = false }
  }

  return (
    <div
      className="assignment-formula-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <section
        className="assignment-formula-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Chỉnh công thức"
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === 'Escape') { event.stopPropagation(); onCancel() }
          if (event.key === 'Tab') {
            const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), math-field')).filter((item) => item.getClientRects().length)
            if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1)?.focus() }
            else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0]?.focus() }
          }
        }}
      >
        <header>
          <strong>Chỉnh công thức</strong>
          <Button
            type="text"
            className="assignment-formula-panel__close"
            icon={<CloseOutlined />}
            aria-label="Đóng chỉnh công thức"
            onClick={onCancel}
          />
        </header>
        <div className="assignment-formula-panel__body">
          <div ref={host} />
        </div>
        <div ref={keyboardHost} className="assignment-formula-keyboard" style={{ height: Number.isFinite(keyboardHeight) ? keyboardHeight : 0 }} />
        {!valid && value.trim() ? <p className="assignment-formula-panel__validation" role="status">Kiểm tra công thức trước khi áp dụng.</p> : null}
        <footer>
          <Button type="text" className="assignment-formula-panel__cancel" onClick={onCancel}>Hủy</Button>
          <Button type="primary" className="assignment-formula-panel__apply" disabled={!valid} onClick={() => onApply(value)}>Áp dụng</Button>
        </footer>
      </section>
    </div>
  )
}
