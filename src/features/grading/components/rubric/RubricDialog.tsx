import { CheckOutlined } from '@ant-design/icons'
import { ConfigProvider,Modal,type ModalProps } from 'antd'
import { useState,type ReactNode } from 'react'
import './rubric-dialog.css'

interface Props extends ModalProps {
  subtitle: string
  /** Set for the whole-assignment flow: 1 picks the questions, 2 reviews them. */
  step?: 1 | 2
  children: ReactNode
}

function Steps({ current }: { current: 1 | 2 }) {
  return (
    <ol className={`rubric-dialog__steps${current === 2 ? ' rubric-dialog__steps--done' : ''}`}>
      {['Chọn câu', 'Xem lại'].map((label, index) => (
        <li key={label} className={index < current ? 'is-active' : undefined} aria-current={index + 1 === current ? 'step' : undefined}>
          <span>{index + 1 < current ? <CheckOutlined /> : index + 1}</span>{label}
        </li>
      ))}
    </ol>
  )
}

/** Shared frame of the "Tạo barem" dialogs while authoring an assignment. */
export function RubricDialog({ subtitle, step, children, ...props }: Props) {
  // The first page arrives with the frame; only later step changes slide on their own.
  const [openedAt] = useState(step)
  const [moved, setMoved] = useState(false)
  if (!moved && step !== openedAt) setMoved(true)
  return (
    <ConfigProvider theme={{ token: { colorPrimary: '#073d7b', colorInfo: '#073d7b' } }}>
      <Modal open centered width={400} className="rubric-dialog" transitionName="" {...props}
        title={<>
          <div className="rubric-dialog__title">Tạo barem</div>
          <div className="rubric-dialog__subtitle">{subtitle}</div>
        </>}>
        {step && <Steps current={step} />}
        {/* Keyed so a new step slides in while the frame stays put. */}
        <div key={step} className={moved ? 'rubric-dialog__page' : undefined}>{children}</div>
      </Modal>
    </ConfigProvider>
  )
}
