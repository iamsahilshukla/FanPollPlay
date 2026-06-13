interface StatBoxProps {
  value: number | string
  label: string
}

export function StatBox({ value, label }: StatBoxProps) {
  return (
    <div className="bg-navy border border-gray-arcade p-3 text-center">
      <div className="font-pixel text-[20px] text-amber mb-1">{value}</div>
      <div className="text-[10px] text-pixel-white/50">{label}</div>
    </div>
  )
}
