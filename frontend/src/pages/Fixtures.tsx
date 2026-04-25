import { useEffect } from 'react'
import { Calendar } from 'lucide-react'
import { useApi } from '../hooks/useApi'
import type { FixturesData, Fixture, TickerEntry } from '../types'

function fdrClass(fdr: number): string {
  if (fdr <= 2) return 'bg-green-500/20 text-green-400 border border-green-500/30'
  if (fdr === 3) return 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
  return 'bg-red-500/20 text-red-400 border border-red-500/30'
}

function fdrAvgClass(avg: number): string {
  if (avg < 2.5) return 'text-green-400'
  if (avg < 3.5) return 'text-yellow-400'
  return 'text-red-400'
}

function formatKickoff(iso: string | null): string {
  if (!iso) return 'TBD'
  const d = new Date(iso)
  return (
    d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) +
    ' · ' +
    d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  )
}

function TickerCard({ entry }: { entry: TickerEntry }) {
  const avg = entry.avg_fdr
  const barWidth = Math.min((avg / 5) * 100, 100)
  const barColor =
    avg < 2.5 ? '#22c55e' : avg < 3.5 ? '#eab308' : '#ef4444'

  return (
    <div className="bg-elevated border border-[#262626] rounded-xl p-3 flex flex-col gap-2 hover:border-[#333] transition-colors">
      <p className="text-xs font-medium text-[#f5f5f5] truncate leading-tight">{entry.team}</p>
      <div className="flex items-end justify-between gap-1">
        <span className={`text-xl font-extrabold ${fdrAvgClass(avg)}`}>
          {avg.toFixed(1)}
        </span>
        <span className="text-[10px] text-[#525252] mb-0.5">{entry.fixture_count}G</span>
      </div>
      <div className="w-full h-1 bg-[#1a1a1a] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${barWidth}%`, backgroundColor: barColor }}
        />
      </div>
    </div>
  )
}

function FixtureCard({ fixture }: { fixture: Fixture }) {
  return (
    <div className="bg-card border border-[#262626] rounded-xl p-4 hover:border-[#333] transition-colors">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span className="text-sm font-semibold text-[#f5f5f5] truncate">{fixture.home_team}</span>
          <span className={`text-xs font-bold px-1.5 py-0.5 rounded flex-shrink-0 ${fdrClass(fixture.home_difficulty)}`}>
            {fixture.home_difficulty}
          </span>
        </div>

        <span className="text-xs font-bold text-[#525252] flex-shrink-0">vs</span>

        <div className="flex items-center gap-2 flex-1 min-w-0 justify-end">
          <span className={`text-xs font-bold px-1.5 py-0.5 rounded flex-shrink-0 ${fdrClass(fixture.away_difficulty)}`}>
            {fixture.away_difficulty}
          </span>
          <span className="text-sm font-semibold text-[#f5f5f5] truncate">{fixture.away_team}</span>
        </div>
      </div>
      <p className="text-[10px] text-[#525252] mt-2 text-center">{formatKickoff(fixture.kickoff_time)}</p>
    </div>
  )
}

export function Fixtures() {
  useEffect(() => { document.title = 'FPL Analytics | Fixtures' }, [])
  const { data, loading, error } = useApi<FixturesData>('/api/fixtures')

  return (
    <div className="w-full p-6 lg:p-8 flex flex-col gap-8 animate-fade-up">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-[#14b8a6]/10 rounded-xl flex items-center justify-center">
          <Calendar size={18} className="text-[#14b8a6]" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#f5f5f5]">Fixtures</h1>
          <p className="text-sm text-[#525252] mt-0.5">Next 5 gameweeks · Difficulty ratings (1=easy, 5=hard)</p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-5 py-4 text-red-400 text-sm flex items-center gap-3">
          <span className="text-lg">⚠</span>
          <div>
            <p className="font-semibold">Failed to load fixtures</p>
            <p className="text-red-400/70 text-xs mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {data?.error && (
        <div className="rounded-xl bg-yellow-500/10 border border-yellow-500/20 px-5 py-4 text-yellow-400 text-sm">
          Could not reach FPL API. Fixtures may be unavailable during the off-season.
        </div>
      )}

      {/* FDR Ticker — grid, no scroll */}
      <div className="flex flex-col gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#f5f5f5]">Fixture Difficulty Ticker</h2>
          <p className="text-xs text-[#525252] mt-0.5">Average FDR over next 5 GWs — sorted easiest first</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="skeleton h-24 rounded-xl" />
            ))}
          </div>
        ) : data?.ticker && data.ticker.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {data.ticker.map(entry => (
              <TickerCard key={entry.team} entry={entry} />
            ))}
          </div>
        ) : !loading && !error && (
          <p className="text-sm text-[#525252]">No ticker data available.</p>
        )}
      </div>

      {/* Fixtures by GW */}
      {loading ? (
        <div className="flex flex-col gap-6">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-3">
              <div className="skeleton h-5 w-36 rounded" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Array.from({ length: 5 }).map((_, j) => (
                  <div key={j} className="skeleton h-20 rounded-xl" />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : data?.gameweeks && data.gameweeks.length > 0 ? (
        <div className="flex flex-col gap-10">
          {data.gameweeks.map(gw => (
            <div key={gw.gw} className="flex flex-col gap-4">
              {/* GW Header */}
              <div className="flex items-center gap-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-semibold text-[#525252] uppercase tracking-widest">Gameweek</span>
                  <span className="text-2xl font-extrabold text-[#14b8a6]">{gw.gw}</span>
                </div>
                <span className="text-xs text-[#525252]">{gw.fixtures.length} fixtures</span>
                <div className="flex-1 h-px bg-[#1a1a1a]" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {gw.fixtures.map(f => (
                  <FixtureCard key={f.id} fixture={f} />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : !loading && !error && !data?.error && (
        <div className="flex flex-col items-center justify-center py-16 gap-4">
          <Calendar size={32} className="text-[#525252]" />
          <p className="text-[#525252] text-sm text-center">
            No upcoming fixtures found. Check back during the active season.
          </p>
        </div>
      )}
    </div>
  )
}
