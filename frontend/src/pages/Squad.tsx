import { useState, useEffect } from 'react'
import { Zap, Trophy, Clock } from 'lucide-react'
import { PitchView } from '../components/PitchView'
import { PlayerPhoto } from '../components/PlayerPhoto'
import { LoadingSkeleton } from '../components/LoadingSkeleton'
import type { SquadResult } from '../types'

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

export function Squad() {
  useEffect(() => { document.title = 'FPL Analytics | Squad Builder' }, [])
  const [squad, setSquad] = useState<SquadResult | null>(null)
  const [lastGenerated, setLastGenerated] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load cached squad on mount
  useEffect(() => {
    fetch('/api/squad/latest')
      .then(r => r.json())
      .then(d => {
        if (d && d.squad) {
          setSquad(d)
          setLastGenerated(d.generated_at ?? null)
        }
      })
      .catch(() => {})
      .finally(() => setInitialLoading(false))
  }, [])

  function generate() {
    setLoading(true)
    setError(null)
    fetch('/api/squad')
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<SquadResult>
      })
      .then(d => {
        if ('error' in d) throw new Error((d as { error: string }).error)
        setSquad(d)
        setLastGenerated(d.generated_at ?? null)
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }

  const xi = squad?.squad.filter(p => p.in_starting_xi) ?? []
  const def = xi.filter(p => p.position === 'DEF')
  const mid = xi.filter(p => p.position === 'MID')
  const fwd = xi.filter(p => p.position === 'FWD')
  const formation = xi.length ? `${def.length}-${mid.length}-${fwd.length}` : '—'

  const totalCost = squad
    ? squad.squad.reduce((s, p) => s + p.price, 0)
    : 0
  const budgetPct = Math.min((totalCost / 100) * 100, 100)

  const sortedSquad = squad?.squad.slice().sort((a, b) => {
    const order = { GKP: 0, DEF: 1, MID: 2, FWD: 3 }
    return (order[a.position as keyof typeof order] ?? 4) -
           (order[b.position as keyof typeof order] ?? 4)
  }) ?? []

  return (
    <div className="w-full p-6 lg:p-8 flex flex-col gap-6 animate-fade-up">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#f5f5f5]">Squad Builder</h1>
          <p className="text-sm text-[#525252] mt-0.5">PuLP optimizer · £100m budget · Max 3 per team</p>
        </div>
        <button
          onClick={generate}
          disabled={loading}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#14b8a6] hover:bg-[#0d9488] disabled:opacity-60 text-[#0a0a0a] font-semibold text-sm rounded-lg transition-all"
        >
          {loading ? (
            <>
              <span
                className="w-4 h-4 border-2 border-[#0a0a0a]/30 border-t-[#0a0a0a] rounded-full"
                style={{ animation: 'spin 0.7s linear infinite' }}
              />
              Optimising…
            </>
          ) : (
            <>
              <Zap size={15} />
              Generate Optimal Squad
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/20 px-4 py-3 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Last generated badge */}
      {lastGenerated && squad && (
        <div className="flex items-center gap-2 text-xs text-[#525252]">
          <Clock size={12} />
          <span>Last generated: {relativeTime(lastGenerated)}</span>
        </div>
      )}

      {/* Loading skeleton — initial fetch or generate with no squad yet */}
      {(loading && !squad) || initialLoading ? (
        <div className="flex gap-6 w-full">
          <div className="flex-[65] bg-card border border-[#262626] rounded-xl p-6 min-w-0">
            <LoadingSkeleton lines={6} />
          </div>
          <div className="flex-[35] bg-card border border-[#262626] rounded-xl p-6 min-w-0">
            <LoadingSkeleton lines={4} />
          </div>
        </div>
      ) : null}

      {squad && (
        <div className="flex flex-col lg:flex-row gap-6 w-full">
          {/* Pitch — 65% on desktop */}
          <div className="lg:flex-[65] min-w-0 w-full">
            <PitchView squad={squad.squad} captainId={squad.captain_id} />
          </div>

          {/* Sidebar — 35% on desktop */}
          <div className="lg:flex-[35] flex flex-col gap-4 min-w-0 w-full">
            <div className="bg-card border border-[#262626] rounded-xl p-5">
              <p className="text-xs text-[#525252] uppercase tracking-wider mb-4">Squad Summary</p>

              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 bg-[#14b8a6]/10 rounded-lg flex items-center justify-center">
                  <Trophy size={18} className="text-[#14b8a6]" />
                </div>
                <div>
                  <p className="text-xs text-[#525252]">Captain</p>
                  <p className="text-sm font-bold text-[#f5f5f5]">{squad.captain_name}</p>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex justify-between text-sm">
                  <span className="text-[#a3a3a3]">Formation</span>
                  <span className="font-semibold text-[#f5f5f5]">{formation}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#a3a3a3]">XI Predicted Pts</span>
                  <span className="font-bold text-[#14b8a6]">{squad.starting_xi_predicted_pts.toFixed(1)}</span>
                </div>

                <div className="mt-1">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-[#a3a3a3]">Squad Cost</span>
                    <span className="font-semibold text-[#f5f5f5]">£{totalCost.toFixed(1)}m / £100m</span>
                  </div>
                  <div className="w-full h-2 bg-elevated rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#14b8a6] rounded-full transition-all"
                      style={{ width: `${budgetPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-card border border-[#262626] rounded-xl p-5 flex-1">
              <p className="text-xs text-[#525252] uppercase tracking-wider mb-3">Full Squad (15)</p>
              <div className="flex flex-col gap-1.5">
                {sortedSquad.map(p => (
                  <div
                    key={p.player_id}
                    className={`flex items-center justify-between py-1.5 px-2 rounded-lg text-xs ${
                      p.in_starting_xi ? 'bg-elevated' : 'opacity-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <PlayerPhoto url={p.photo_url} name={p.web_name} size={24} />
                      {p.player_id === squad.captain_id && (
                        <span className="w-4 h-4 bg-[#14b8a6] rounded-full flex items-center justify-center text-[8px] font-black text-white flex-shrink-0">C</span>
                      )}
                      <span className="text-[#f5f5f5] font-medium truncate">{p.web_name}</span>
                      <span className="text-[#525252] flex-shrink-0">{p.position}</span>
                    </div>
                    <span className="text-[#14b8a6] font-semibold flex-shrink-0">{p.predicted_pts.toFixed(1)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {!squad && !loading && !initialLoading && !error && (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <div className="w-16 h-16 bg-[#14b8a6]/10 rounded-2xl flex items-center justify-center">
            <Zap size={28} className="text-[#14b8a6]" />
          </div>
          <p className="text-[#a3a3a3] text-sm text-center max-w-xs">
            Click "Generate Optimal Squad" to build the best 15-man squad under FPL constraints using predicted points.
          </p>
        </div>
      )}
    </div>
  )
}
