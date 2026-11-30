/* eslint-disable react-refresh/only-export-components */
import { Check, X } from 'lucide-react'

// Special characters: printable ASCII symbols only — aligns with typical backend allowlists
const CHECKS = [
  { key: 'length',  label: '12+ characters',   test: (p: string) => p.length >= 12 },
  { key: 'upper',   label: 'Uppercase letter',  test: (p: string) => /[A-Z]/.test(p) },
  { key: 'lower',   label: 'Lowercase letter',  test: (p: string) => /[a-z]/.test(p) },
  { key: 'number',  label: 'Number',            test: (p: string) => /[0-9]/.test(p) },
  { key: 'special', label: 'Special character', test: (p: string) => /[!@#$%^&*()\-_=+[\]{};:'",.<>/?\\|`~]/.test(p) },
]

export function passwordMeetsRequirements(password: string): boolean {
  return CHECKS.every(c => c.test(password))
}

interface PasswordStrengthMeterProps {
  password: string
}

export default function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  if (!password) return null

  const passed = CHECKS.filter(c => c.test(password)).length
  const level =
    passed === 5 ? { label: 'Strong', color: '#22c55e', bars: 4 }
    : passed >= 4 ? { label: 'Good',   color: '#3b82f6', bars: 3 }
    : passed === 3 ? { label: 'Fair',   color: '#f59e0b', bars: 2 }
    : passed >= 1 ? { label: 'Weak',   color: '#ef4444', bars: 1 }
    :               { label: 'Weak',   color: '#ef4444', bars: 1 }

  return (
    <div className="mt-2 space-y-2">
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4].map(i => (
          <div
            key={i}
            className="h-1 flex-1 rounded-full transition-all duration-300"
            style={{ background: i <= level.bars ? level.color : '#e5e7eb' }}
          />
        ))}
        <span className="text-[10px] font-semibold ml-1 w-11 shrink-0" style={{ color: level.color }}>
          {level.label}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
        {CHECKS.map(c => {
          const ok = c.test(password)
          return (
            <div key={c.key} className="flex items-center gap-1.5">
              {ok
                ? <Check size={10} className="text-emerald-500 shrink-0" />
                : <X size={10} className="text-gray-300 shrink-0" />
              }
              <span className={`text-[10px] ${ok ? 'text-emerald-600' : 'text-gray-400'}`}>
                {c.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
