import { useEffect, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Trash2, AlertCircle } from 'lucide-react'

interface Props {
  open: boolean
  title: string
  itemName: string
  deleting: boolean
  error?: string | null
  onClose: () => void
  onConfirm: () => void
}

export default function DeleteModal({ open, title, itemName, deleting, error, onClose, onConfirm }: Props) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  useLayoutEffect(() => { onCloseRef.current = onClose })

  useEffect(() => {
    if (!open) return
    const root = document.getElementById('root')
    if (root) root.setAttribute('inert', '')
    cancelRef.current?.focus()

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onCloseRef.current(); return }
      if (e.key !== 'Tab') return
      const focusable = [cancelRef.current, confirmRef.current].filter(Boolean) as HTMLButtonElement[]
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus() }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.getElementById('root')?.removeAttribute('inert')
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 z-10"
      >
        <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mb-4 mx-auto">
          <Trash2 size={20} className="text-red-500" />
        </div>
        <h2 id="delete-modal-title" className="text-base font-bold text-gray-900 text-center">{title}</h2>
        <p className="text-sm text-gray-500 text-center mt-1 leading-relaxed">
          Are you sure you want to delete{' '}
          <span className="font-semibold text-gray-700">{itemName}</span>?
          This action cannot be undone.
        </p>
        {error && (
          <div className="flex items-center gap-2 mt-4 bg-red-50 border border-red-100 text-red-500 text-xs px-3 py-2.5 rounded-xl">
            <AlertCircle size={13} className="shrink-0" />
            {error}
          </div>
        )}
        <div className="flex gap-3 mt-6">
          <button
            ref={cancelRef}
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-all"
          >
            Cancel
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-semibold hover:bg-red-600 disabled:opacity-60 transition-all"
          >
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
