export default function RangeSlider({
  label, unit, min: minVal, max: maxVal, filterMin, filterMax, step,
  onMinChange, onMaxChange,
}: {
  label: string; unit?: string; min: number; max: number
  filterMin: string; filterMax: string; step: number
  onMinChange: (v: string) => void; onMaxChange: (v: string) => void
}) {
  const curMin = Number(filterMin) || minVal
  const curMax = Number(filterMax) || maxVal
  const pct = (v: number) => ((v - minVal) / (maxVal - minVal)) * 100
  const prefix = unit === '$' ? '$' : ''
  const suffix = unit === 'yrs' ? ' yrs' : ''
  const lblCls = 'block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1'
  return (
    <div>
      <label className={lblCls}>
        {label}
        <span className="ml-1.5 font-normal normal-case tracking-normal text-gray-500">
          {prefix}{filterMin || minVal}{suffix} – {prefix}{filterMax || maxVal}{suffix}
        </span>
      </label>
      <div className="relative h-4 mt-3">
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-gray-200" />
        <div
          className="absolute top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-[#14284b]/80"
          style={{ left: `${pct(curMin)}%`, right: `${100 - pct(curMax)}%` }}
        />
        <input
          type="range" min={minVal} max={maxVal} step={step} value={curMin}
          aria-label={`${label} minimum`}
          onChange={e => {
            const v = Math.min(Number(e.target.value), curMax)
            onMinChange(v === minVal ? '' : String(v))
          }}
          className="dual-range"
          style={{ zIndex: curMin >= maxVal - step * 5 ? 5 : 3 }}
        />
        <input
          type="range" min={minVal} max={maxVal} step={step} value={curMax}
          aria-label={`${label} maximum`}
          onChange={e => {
            const v = Math.max(Number(e.target.value), curMin)
            onMaxChange(v === maxVal ? '' : String(v))
          }}
          className="dual-range"
          style={{ zIndex: 4 }}
        />
      </div>
    </div>
  )
}
