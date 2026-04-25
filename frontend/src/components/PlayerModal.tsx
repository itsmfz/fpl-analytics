import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import type { Player, PlayerHistory, AnalysisResult } from '../types'
import { POSITION_LABELS, POSITION_COLORS } from '../types'
import { LoadingSkeleton } from './LoadingSkeleton'
import { AnalysisCard } from './AnalysisCard'
import { PlayerPhoto } from './PlayerPhoto'

interface Props {
  player: Player | null
  onClose: () => void
}

function StatItem({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-card rounded-lg p-3 flex flex-col gap-1">
      <span className="text-[10px] text-[#525252] uppercase tracking-wider">{label}</span>
      <span className="text-lg font-bold text-[#f5f5f5]">{value}</span>
    </div>
  )
}

export function PlayerModal({ player, onClose }: Props) {
  const [history, setHistory] = useState<PlayerHistory[]>([])
  const [histLoading, setHistLoading] = useState(false)
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisError, setAnalysisError] = useState<string | null>(null)

  useEffect(() => {
    if (!player) return
    setHistory([])
    setAnalysis(null)
    setAnalysisError(null)

    setHistLoading(true)
    fetch(`/api/players/${player.id}/history`)
      .then(r => r.json())
      .then((d: PlayerHistory[]) => setHistory(d.slice(-10)))
      .catch(() => {})
      .finally(() => setHistLoading(false))

    setAnalysisLoading(true)
    fetch(`/api/analysis/${player.id}`)
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<AnalysisResult>
      })
      .then(d => setAnalysis(d))
      .catch((e: Error) => setAnalysisError(e.message))
      .finally(() => setAnalysisLoading(false))
  }, [player?.id])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!player) return null

  const posLabel = POSITION_LABELS[player.position] ?? 'UNK'
  const pos = POSITION_COLORS[posLabel] ?? POSITION_COLORS['MID']

  return (
    <>
      <div
        className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-card border-l border-[#262626] z-50 flex flex-col overflow-y-auto animate-fade-up">
        <div className="flex items-start justify-between p-6 border-b border-[#1a1a1a] sticky top-0 bg-card z-10">
          <div className="flex items-center gap-4">
            <PlayerPhoto url={player.photo_url} name={player.web_name} size={120} />
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${pos.bg} ${pos.text}`}>
                  {posLabel}
                </span>
                <span className="text-xs text-[#a3a3a3]">{player.team_name}</span>
              </div>
              <h2 className="text-xl font-bold text-[#f5f5f5]">{player.web_name}</h2>
              <p className="text-[#14b8a6] font-semibold text-sm mt-0.5">£{player.price}m</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#525252] hover:text-[#f5f5f5] transition-colors p-1 rounded-lg hover:bg-elevated"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex flex-col gap-5 p-6">
          <div>
            <p className="text-xs text-[#525252] uppercase tracking-wider mb-3">Season Stats</p>
            <div className="grid grid-cols-3 gap-2">
              <StatItem label="Points"  value={player.total_points} />
              <StatItem label="Goals"   value={player.goals_scored} />
              <StatItem label="Assists" value={player.assists} />
              <StatItem label="CS"      value={player.clean_sheets} />
              <StatItem label="Bonus"   value={player.bonus} />
              <StatItem label="Mins"    value={player.minutes} />
            </div>
          </div>

          <div>
            <p className="text-xs text-[#525252] uppercase tracking-wider mb-3">Form &amp; xP</p>
            <div className="grid grid-cols-2 gap-2">
              <StatItem label="Form"    value={player.form?.toFixed(1) ?? '—'} />
              <StatItem label="xP Next" value={player.ep_next?.toFixed(1) ?? '—'} />
            </div>
          </div>

          <div>
            <p className="text-xs text-[#525252] uppercase tracking-wider mb-3">GW History (last 10)</p>
            {histLoading ? (
              <LoadingSkeleton lines={3} />
            ) : history.length > 0 ? (
              <div className="rounded-xl bg-elevated border border-[#262626] p-3">
                <ResponsiveContainer width="100%" height={150}>
                  <LineChart data={history} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="2 4" stroke="#1f1f1f" vertical={false} />
                    <XAxis
                      dataKey="round"
                      tick={{ fill: '#525252', fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#525252', fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{ background: '#111', border: '1px solid #333', borderRadius: 8, fontSize: 12 }}
                      labelStyle={{ color: '#a3a3a3' }}
                      itemStyle={{ color: '#14b8a6' }}
                      formatter={(v) => [`${v} pts`, 'Points']}
                      labelFormatter={(l) => `GW ${String(l)}`}
                    />
                    <Line
                      type="monotone"
                      dataKey="total_points"
                      stroke="#14b8a6"
                      strokeWidth={2}
                      dot={{ fill: '#14b8a6', r: 3, strokeWidth: 0 }}
                      activeDot={{ r: 5, fill: '#14b8a6' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-[#525252]">No history available.</p>
            )}
          </div>

          <AnalysisCard
            analysis={analysis?.analysis ?? null}
            loading={analysisLoading}
            error={analysisError}
          />
        </div>
      </div>
    </>
  )
}
