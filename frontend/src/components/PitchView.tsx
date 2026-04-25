import type { SquadPlayer } from '../types'
import { POSITION_COLORS } from '../types'
import { PlayerPhoto } from './PlayerPhoto'

interface Props {
  squad: SquadPlayer[]
  captainId: number
}

interface PlayerChip extends SquadPlayer {
  isCaptain: boolean
}

function chip(p: PlayerChip) {
  const pos = POSITION_COLORS[p.position] ?? POSITION_COLORS['MID']
  return (
    <div key={p.player_id} className="flex flex-col items-center gap-1 group">
      <div
        className={`relative rounded-xl flex flex-col items-center justify-center border px-2 py-1.5 w-20
          ${pos.bg} border-transparent group-hover:border-white/20 transition-all`}
      >
        {p.isCaptain && (
          <span className="absolute -top-2 -right-2 w-5 h-5 bg-[#14b8a6] rounded-full flex items-center justify-center text-[9px] font-black text-white z-10">
            C
          </span>
        )}
        <PlayerPhoto url={p.photo_url} name={p.web_name} size={36} />
        <span className={`text-[9px] font-bold mt-1 ${pos.text}`}>{p.position}</span>
        <span className="text-white font-bold text-[10px] text-center leading-tight truncate max-w-full w-full text-center">
          {p.web_name.split(' ').slice(-1)[0]}
        </span>
        <span className="text-[#14b8a6] font-bold text-[9px]">{p.predicted_pts.toFixed(1)}</span>
      </div>
    </div>
  )
}

export function PitchView({ squad, captainId }: Props) {
  const xi = squad
    .filter(p => p.in_starting_xi)
    .map(p => ({ ...p, isCaptain: p.player_id === captainId }))

  const bench = squad
    .filter(p => !p.in_starting_xi)
    .map(p => ({ ...p, isCaptain: false }))

  const byPos = (pos: string) => xi.filter(p => p.position === pos)
  const gkp = byPos('GKP')
  const def = byPos('DEF')
  const mid = byPos('MID')
  const fwd = byPos('FWD')

  const formation = `${def.length}-${mid.length}-${fwd.length}`

  const Row = ({ players }: { players: PlayerChip[] }) => (
    <div className="flex items-center justify-center gap-3 flex-wrap">
      {players.map(p => chip(p))}
    </div>
  )

  return (
    <div className="flex flex-col gap-4 w-full">
      <div className="rounded-2xl overflow-hidden border border-[#1a2e1a] pitch-bg p-6 flex flex-col gap-6 w-full">
        <div className="flex justify-between items-center mb-1">
          <span className="text-xs text-green-300/50 font-mono">Attack</span>
          <span className="text-xs font-semibold text-green-200/60 bg-white/5 px-2 py-0.5 rounded">{formation}</span>
          <span className="text-xs text-green-300/50 font-mono">Defence</span>
        </div>

        <div className="flex flex-col-reverse gap-7 py-2">
          <Row players={gkp} />
          <div className="w-full h-px bg-white/5" />
          <Row players={def} />
          <Row players={mid} />
          <Row players={fwd} />
        </div>
      </div>

      <div>
        <p className="text-xs text-[#525252] uppercase tracking-wider mb-3">Bench</p>
        <div className="flex gap-4 flex-wrap">
          {bench.map(p => (
            <div key={p.player_id} className="flex flex-col items-center gap-1 opacity-60">
              <PlayerPhoto url={p.photo_url} name={p.web_name} size={28} />
              <div className="flex flex-col items-center">
                <span className="text-[#525252] font-bold text-[9px]">{p.position}</span>
                <span className="text-[#a3a3a3] font-bold text-[10px] text-center leading-tight truncate max-w-16">
                  {p.web_name.split(' ').slice(-1)[0]}
                </span>
                <span className="text-[#525252] text-[9px]">{p.predicted_pts.toFixed(1)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
