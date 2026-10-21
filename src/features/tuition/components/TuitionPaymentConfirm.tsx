import { cloneElement, useState } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'

interface TuitionPaymentConfirmProps {
  title: string
  description?: ReactNode
  okText: string
  cancelText: string
  onConfirm: () => void | Promise<void>
  children: ReactElement<{ onClick?: () => void; disabled?: boolean }>
}

export function TuitionPaymentConfirm({ title, description, okText, cancelText, onConfirm, children }: TuitionPaymentConfirmProps) {
  const [open, setOpen] = useState(false)
  return (
    <>
      {cloneElement(children, { onClick: () => setOpen(true) })}
      <ConfirmDialog
        open={open}
        type="primary"
        title={title}
        content={description ?? title}
        confirmText={okText}
        cancelText={cancelText}
        onCancel={() => setOpen(false)}
        onConfirm={async () => {
          await onConfirm()
          setOpen(false)
        }}
      />
    </>
  )
}
