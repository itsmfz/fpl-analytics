import type { Prediction } from '../types'
import { POSITION_COLORS } from '../types'
import { PlayerPhoto } from './PlayerPhoto'

interface Props {
  prediction: Prediction
  rank: number
}

export function PlayerCard({ prediction: p, rank }: Props) {
  const pos = POSITION_COLORS[p.position] ?? POSITION_COLORS['MID']
  const formPct = Math.min((p.form / 12) * 100, 100)

  return (
    <div className="bg-elevated border border-[#262626] rounded-xl p-4 flex flex-col gap-3 hover:border-[#333] transition-colors">
      <div className="flex items-start justify-between">
        <span className="text-xs font-bold text-[#525252]">#{rank}</span>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${pos.bg} ${pos.text}`}>
          {p.position}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <PlayerPhoto url={p.photo_url} name={p.web_name} size={48} />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#f5f5f5] truncate">{p.web_name}</p>
          <p className="text-xs text-[#a3a3a3] truncate mt-0.5">{p.team_name}</p>
        </div>
      </div>

      <div>
        <span className="text-3xl font-extrabold text-[#14b8a6] tracking-tight">
          {p.predicted_pts.toFixed(1)}
        </span>
        <span className="text-xs text-[#525252] ml-1">xPts</span>
      </div>

      <div className="flex items-center justify-between text-xs">
        <span className="text-[#a3a3a3]">£{p.current_price}m</span>
        <span className="text-[#a3a3a3]">Form {p.form.toFixed(1)}</span>
      </div>

      <div className="w-full h-1 bg-[#1a1a1a] rounded-full overflow-hidden">
        <div
          className="h-full bg-[#14b8a6] rounded-full transition-all"
          style={{ width: `${formPct}%` }}
        />
      </div>
    </div>
  )
}
