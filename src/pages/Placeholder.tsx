interface Props {
  title: string
}

export default function Placeholder({ title }: Props) {
  return (
    <div className="flex items-center justify-center h-64 bg-white rounded-2xl border border-gray-100 shadow-sm">
      <div className="text-center">
        <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
        <p className="mt-2 text-gray-500 text-sm">This page is coming soon.</p>
      </div>
    </div>
  )
}
