import { FormSheet } from './FormSheet'

interface ConfirmSheetProps {
  title: string
  message: string
  confirmLabel: string
  success: string
  onConfirm: () => Promise<unknown>
  onClose: () => void
}

export function ConfirmSheet({ title, message, confirmLabel, success, onConfirm, onClose }: ConfirmSheetProps) {
  return (
    <FormSheet title={title} submitLabel={confirmLabel} success={success} onSubmit={onConfirm} onClose={onClose}>
      <p className="text-[15px] text-soft">{message}</p>
    </FormSheet>
  )
}
