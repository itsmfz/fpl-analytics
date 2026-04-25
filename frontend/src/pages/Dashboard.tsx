import { useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Shield, Users, Brain, Calendar, ArrowRight } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell
} from 'recharts'
import { useApi } from '../hooks/useApi'
import { StatCard } from '../components/StatCard'
import { PlayerCard } from '../components/PlayerCard'
import { CardSkeleton } from '../components/LoadingSkeleton'
import type { Prediction, MetaInfo, StatusInfo } from '../types'

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const hours = Math.floor(diff / 3600000)
  if (hours < 1) return 'just now'
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

export function Dashboard() {
  useEffect(() => { document.title = 'FPL Analytics | Dashboard' }, [])
  const { data: predictions, loading: predsLoading } = useApi<Prediction[]>('/api/predictions')
  const { data: meta, loading: metaLoading } = useApi<MetaInfo>('/api/meta')
  const { data: status } = useApi<StatusInfo>('/api/status')

  const top5 = useMemo(() => predictions?.slice(0, 5) ?? [], [predictions])

  const positionData = useMemo(() => {
    if (!predictions) return []
    return ['GKP', 'DEF', 'MID', 'FWD'].map(pos => {
      const group = predictions.filter(p => p.position === pos)
      const avg = group.length
        ? group.reduce((s, p) => s + p.predicted_pts, 0) / group.length
        : 0
      return { position: pos, avgPts: +avg.toFixed(2) }
    })
  }, [predictions])

  const avgPredicted = useMemo(() => {
    if (!predictions?.length) return 0
    return +(predictions.reduce((s, p) => s + p.predicted_pts, 0) / predictions.length).toFixed(2)
  }, [predictions])

  const QUICK_LINKS = [
    { to: '/squad',    label: 'Squad Builder',   icon: Shield,   desc: 'Optimal 15-man squad via PuLP optimizer' },
    { to: '/fixtures', label: 'Fixtures',        icon: Calendar, desc: 'Next 5 GW fixtures with difficulty ratings' },
    { to: '/players',  label: 'Player Explorer', icon: Users,    desc: `Browse & filter ${meta?.total_players ?? 381} tracked players` },
    { to: '/analysis', label: 'AI Analysis',     icon: Brain,    desc: 'AI-powered player insights' },
  ]

  return (
    <div className="w-full p-6 lg:p-8 flex flex-col gap-8 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#f5f5f5]">Dashboard</h1>
          <p className="text-sm text-[#525252] mt-0.5">XGBoost predictions for next gameweek</p>
        </div>
        {meta && (
          <div className="bg-[#14b8a6]/10 border border-[#14b8a6]/20 rounded-lg px-4 py-2 text-center">
            <p className="text-[10px] text-[#14b8a6]/70 uppercase tracking-wider">Current GW</p>
            <p className="text-xl font-bold text-[#14b8a6]">{meta.current_gw}</p>
          </div>
        )}
      </div>

      {/* Data freshness status bar */}
      {status && (
        <div className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs border ${
          status.data_staleness === 'fresh'
            ? 'bg-green-500/5 border-green-500/20 text-green-400'
            : status.data_staleness === 'stale'
            ? 'bg-yellow-500/5 border-yellow-500/20 text-yellow-400'
            : 'bg-red-500/5 border-red-500/20 text-red-400'
        }`}>
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
            status.data_staleness === 'fresh' ? 'bg-green-400' :
            status.data_staleness === 'stale' ? 'bg-yellow-400' : 'bg-red-400'
          }`} />
          <span>
            {status.last_scrape_time
              ? `Data updated ${relativeTime(status.last_scrape_time)}`
              : 'No scrape data found'}
            {status.data_staleness === 'stale' && ' — consider refreshing'}
            {status.data_staleness === 'very_stale' && ' — refresh recommended'}
          </span>
          <span className="text-[#525252] ml-auto">
            {status.total_players} players · {status.total_gameweeks} GW records · {status.current_season}
          </span>
        </div>
      )}

      {/* Stat cards — 4 across on desktop, 2x2 on tablet, stacked on mobile */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metaLoading || predsLoading ? (
          Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
        ) : (
          <>
            <StatCard
              label="Players Tracked"
              value={meta?.total_players ?? predictions?.length ?? '—'}
              sub="Active this season"
            />
            <StatCard
              label="Model MAE"
              value={meta?.model_mae ? `${meta.model_mae.toFixed(2)} pts` : '1.85 pts'}
              sub={`R² ${meta?.model_r2?.toFixed(2) ?? '0.18'}`}
              accent
            />
            <StatCard
              label="Top Pick"
              value={top5[0]?.web_name ?? '—'}
              sub={top5[0] ? `${top5[0].predicted_pts.toFixed(1)} xPts` : undefined}
            />
            <StatCard
              label="Avg Pred Pts"
              value={avgPredicted}
              sub="Across active players"
            />
          </>
        )}
      </div>

      {/* Top picks — responsive grid, no scroll */}
      <div className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-[#f5f5f5]">Top picks this gameweek</h2>
        {predsLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton h-48 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {top5.map((p, i) => (
              <PlayerCard key={p.player_id} prediction={p} rank={i + 1} />
            ))}
          </div>
        )}
      </div>

      {/* Bar chart + Quick links — side by side, both fill width */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card border border-[#262626] rounded-xl p-5 hover:border-[#333] transition-colors">
          <h3 className="text-sm font-semibold text-[#f5f5f5] mb-1">Predicted Pts by Position</h3>
          <p className="text-xs text-[#525252] mb-4">Average XGBoost predicted points per GW</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={positionData} barCategoryGap="35%">
              <XAxis
                dataKey="position"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#a3a3a3', fontSize: 12, fontFamily: 'Inter' }}
              />
              <YAxis hide domain={[0, 'dataMax + 1']} />
              <Tooltip
                contentStyle={{ background: '#111', border: '1px solid #333', borderRadius: 8, fontSize: 12 }}
                labelStyle={{ color: '#a3a3a3' }}
                itemStyle={{ color: '#14b8a6' }}
                formatter={(v) => [`${Number(v).toFixed(2)} pts`, 'Avg Predicted']}
                cursor={{ fill: 'rgba(20,184,166,0.05)' }}
              />
              <Bar dataKey="avgPts" radius={[6, 6, 0, 0]}>
                {positionData.map(entry => (
                  <Cell
                    key={entry.position}
                    fill={
                      entry.position === 'GKP' ? '#eab308' :
                      entry.position === 'DEF' ? '#3b82f6' :
                      entry.position === 'MID' ? '#22c55e' : '#ef4444'
                    }
                    fillOpacity={0.8}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-[#f5f5f5]">Quick Access</h3>
          {QUICK_LINKS.map(({ to, label, icon: Icon, desc }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-4 bg-card border border-[#262626] rounded-xl p-4 hover:border-[#14b8a6]/40 hover:bg-elevated transition-all group"
            >
              <div className="w-9 h-9 bg-[#14b8a6]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <Icon size={16} className="text-[#14b8a6]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[#f5f5f5] group-hover:text-[#14b8a6] transition-colors">{label}</p>
                <p className="text-xs text-[#525252] mt-0.5">{desc}</p>
              </div>
              <ArrowRight size={16} className="text-[#525252] group-hover:text-[#14b8a6] group-hover:translate-x-0.5 transition-all flex-shrink-0" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
