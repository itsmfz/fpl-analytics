interface Props {
  label: string
  value: string | number
  sub?: string
  accent?: boolean
  icon?: React.ReactNode
}

export function StatCard({ label, value, sub, accent, icon }: Props) {
  return (
    <div className="bg-card border border-[#262626] rounded-xl p-5 flex flex-col gap-2 hover:border-[#333] transition-colors">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[#a3a3a3] uppercase tracking-wider">{label}</span>
        {icon && <span className="text-[#525252]">{icon}</span>}
      </div>
      <span className={`text-2xl font-bold ${accent ? 'text-[#14b8a6]' : 'text-[#f5f5f5]'}`}>
        {value}
      </span>
      {sub && <span className="text-xs text-[#525252]">{sub}</span>}
    </div>
  )
}
