import type { ReactNode } from 'react'

export default function Field({
  label, required, error, hint, id, children,
}: {
  label: string
  required?: boolean
  error?: string
  hint?: string
  id?: string
  children: ReactNode
}) {
  const labelEl = (
    <label htmlFor={id} className="block text-xs font-semibold text-gray-500">
      {label}{required && <span className="text-red-400 ml-0.5">*</span>}
    </label>
  )
  return (
    <div>
      {hint ? (
        <div className="flex items-baseline justify-between mb-1.5">
          {labelEl}
          <span className="text-[10px] text-gray-300">{hint}</span>
        </div>
      ) : (
        <div className="mb-1.5">{labelEl}</div>
      )}
      {children}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )
}
