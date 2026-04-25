import { useState, useMemo, useEffect } from 'react'
import { Search, ChevronDown } from 'lucide-react'
import { useApi } from '../hooks/useApi'
import { AnalysisCard } from '../components/AnalysisCard'
import { PlayerPhoto } from '../components/PlayerPhoto'
import type { Player, AnalysisResult } from '../types'
import { POSITION_LABELS, POSITION_COLORS } from '../types'

export function Analysis() {
  useEffect(() => { document.title = 'FPL Analytics | Analysis' }, [])
  const { data: players, loading: playersLoading } = useApi<Player[]>('/api/players')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Player | null>(null)
  const [open, setOpen] = useState(false)

  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisError, setAnalysisError] = useState<string | null>(null)

  const filtered = useMemo(() => {
    if (!players) return []
    const q = search.toLowerCase()
    return players
      .filter(p =>
        p.web_name.toLowerCase().includes(q) ||
        (p.team_name ?? '').toLowerCase().includes(q)
      )
      .slice(0, 20)
  }, [players, search])

  function selectPlayer(p: Player) {
    setSelected(p)
    setSearch(p.web_name)
    setOpen(false)
    setAnalysis(null)
    setAnalysisError(null)
    setAnalysisLoading(true)
    fetch(`/api/analysis/${p.id}`)
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<AnalysisResult>
      })
      .then(d => setAnalysis(d))
      .catch((e: Error) => setAnalysisError(e.message))
      .finally(() => setAnalysisLoading(false))
  }

  const posLabel = selected ? (POSITION_LABELS[selected.position] ?? 'UNK') : null
  const posStyle = posLabel ? POSITION_COLORS[posLabel] : null

  return (
    <div className="w-full p-6 lg:p-8 flex flex-col gap-6 animate-fade-up">
      <div>
        <h1 className="text-2xl font-bold text-[#f5f5f5]">AI Analysis</h1>
        <p className="text-sm text-[#525252] mt-0.5">AI-powered FPL insights per player</p>
      </div>

      <div className="relative w-full">
        <div
          className="flex items-center gap-2 bg-elevated border border-[#262626] rounded-lg px-3 py-2.5 cursor-text focus-within:border-[#14b8a6] transition-colors"
          onClick={() => setOpen(true)}
        >
          <Search size={14} className="text-[#525252] flex-shrink-0" />
          <input
            type="text"
            placeholder={playersLoading ? 'Loading players…' : 'Search for a player…'}
            value={search}
            onChange={e => { setSearch(e.target.value); setOpen(true) }}
            onFocus={() => setOpen(true)}
            className="flex-1 bg-transparent text-sm text-[#f5f5f5] placeholder-[#525252] outline-none"
          />
          <ChevronDown size={14} className="text-[#525252]" />
        </div>

        {open && filtered.length > 0 && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
            <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-[#333] rounded-xl shadow-2xl z-20 overflow-hidden max-h-72 overflow-y-auto">
              {filtered.map(p => {
                const pl = POSITION_LABELS[p.position] ?? 'UNK'
                const pc = POSITION_COLORS[pl] ?? POSITION_COLORS['MID']
                return (
                  <button
                    key={p.id}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-elevated text-left transition-colors"
                    onMouseDown={e => { e.preventDefault(); selectPlayer(p) }}
                  >
                    <span className={`text-xs font-semibold px-1.5 py-0.5 rounded ${pc.bg} ${pc.text} flex-shrink-0`}>{pl}</span>
                    <span className="text-sm text-[#f5f5f5] flex-1">{p.web_name}</span>
                    <span className="text-xs text-[#525252]">{p.team_name}</span>
                  </button>
                )
              })}
            </div>
          </>
        )}
      </div>

      {selected && posLabel && posStyle && (
        <div className="flex flex-col gap-4 w-full animate-fade-up">
          <div className="bg-card border border-[#262626] rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <PlayerPhoto url={selected.photo_url} name={selected.web_name} size={100} />
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${posStyle.bg} ${posStyle.text}`}>
                      {posLabel}
                    </span>
                    <span className="text-xs text-[#a3a3a3]">{selected.team_name}</span>
                  </div>
                  <h2 className="text-xl font-bold text-[#f5f5f5]">{selected.web_name}</h2>
                </div>
              </div>
              <span className="text-[#14b8a6] font-bold text-lg">£{selected.price}m</span>
            </div>

            <div className="grid grid-cols-4 gap-3 mt-4">
              {[
                { label: 'Total Pts',  value: selected.total_points },
                { label: 'Goals',      value: selected.goals_scored },
                { label: 'Assists',    value: selected.assists },
                { label: 'Form',       value: selected.form?.toFixed(1) ?? '—' },
              ].map(({ label, value }) => (
                <div key={label} className="bg-elevated rounded-lg p-3 text-center flex-1">
                  <p className="text-[10px] text-[#525252] uppercase tracking-wider">{label}</p>
                  <p className="text-lg font-bold text-[#f5f5f5] mt-0.5">{value}</p>
                </div>
              ))}
            </div>
          </div>

          {(analysis || analysisLoading || analysisError) && (
            <AnalysisCard
              analysis={analysis?.analysis ?? null}
              loading={analysisLoading}
              error={analysisError}
            />
          )}
        </div>
      )}

      {!selected && !playersLoading && (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <div className="w-16 h-16 bg-[#14b8a6]/10 rounded-2xl flex items-center justify-center">
            <Search size={28} className="text-[#14b8a6]" />
          </div>
          <p className="text-[#a3a3a3] text-sm text-center max-w-xs">
            Search for a player to get AI-powered analysis covering form, fixtures, and a buy/hold/sell verdict.
          </p>
        </div>
      )}
    </div>
  )
}
