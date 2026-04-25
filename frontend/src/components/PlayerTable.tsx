import { useState, useMemo } from 'react'
import { ChevronDown, ChevronUp, Search } from 'lucide-react'
import type { Player, Position } from '../types'
import { POSITION_LABELS, POSITION_COLORS } from '../types'
import { TableSkeleton } from './LoadingSkeleton'
import { PlayerPhoto } from './PlayerPhoto'

type SortKey = 'web_name' | 'price' | 'total_points' | 'form' | 'ep_next' | 'minutes' | 'value'

interface ExtendedPlayer extends Player { value: number }

const POSITIONS: Position[] = ['All', 'GKP', 'DEF', 'MID', 'FWD']

interface Props {
  players: Player[]
  loading: boolean
  error: string | null
  onSelectPlayer: (p: Player) => void
}

export function PlayerTable({ players, loading, error, onSelectPlayer }: Props) {
  const [position, setPosition] = useState<Position>('All')
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('total_points')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const extended: ExtendedPlayer[] = useMemo(() =>
    players.map(p => ({
      ...p,
      value: p.price > 0 && p.ep_next ? +(p.ep_next / p.price).toFixed(2) : 0,
    })), [players])

  const filtered = useMemo(() => {
    let list = extended
    if (position !== 'All') {
      const posId = { GKP: 1, DEF: 2, MID: 3, FWD: 4 }[position]
      list = list.filter(p => p.position === posId)
    }
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(p =>
        p.web_name.toLowerCase().includes(q) ||
        (p.team_name ?? '').toLowerCase().includes(q)
      )
    }
    return [...list].sort((a, b) => {
      const av = (a[sortKey] ?? 0) as number
      const bv = (b[sortKey] ?? 0) as number
      return sortDir === 'desc' ? bv - av : av - bv
    })
  }, [extended, position, search, sortKey, sortDir])

  function toggleSort(key: SortKey) {
    if (key === sortKey) setSortDir(d => d === 'desc' ? 'asc' : 'desc')
    else { setSortKey(key); setSortDir('desc') }
  }

  const Th = ({
    label, col, width
  }: { label: string; col: SortKey; width?: string }) => (
    <th
      style={{ width }}
      className="px-4 py-3 text-left text-xs font-semibold text-[#525252] uppercase tracking-wider cursor-pointer select-none hover:text-[#14b8a6] transition-colors whitespace-nowrap"
      onClick={() => toggleSort(col)}
    >
      <span className="flex items-center gap-1">
        {label}
        {sortKey === col
          ? sortDir === 'desc' ? <ChevronDown size={12} /> : <ChevronUp size={12} />
          : <span className="w-3" />}
      </span>
    </th>
  )

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Search + filters — full width */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full">
        <div className="relative w-full sm:flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#525252]" />
          <input
            type="text"
            placeholder="Search players…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-elevated border border-[#262626] rounded-lg pl-8 pr-4 py-2 text-sm text-[#f5f5f5] placeholder-[#525252] outline-none focus:border-[#14b8a6] transition-colors"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap flex-1">
          {POSITIONS.map(pos => (
            <button
              key={pos}
              onClick={() => setPosition(pos)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                position === pos
                  ? 'bg-[#14b8a6] text-[#0a0a0a]'
                  : 'bg-elevated text-[#a3a3a3] hover:text-[#f5f5f5] hover:bg-[#242424] border border-[#262626]'
              }`}
            >
              {pos}
            </button>
          ))}
          <span className="text-xs text-[#525252] ml-2">{filtered.length} players</span>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/20 px-4 py-3 text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-[#262626] overflow-hidden w-full">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-sm" style={{ tableLayout: 'fixed', minWidth: 700 }}>
            <colgroup>
              <col style={{ width: 50 }} />          {/* photo */}
              <col style={{ width: '22%' }} />        {/* name */}
              <col style={{ width: '14%' }} />        {/* team */}
              <col style={{ width: '8%' }} />         {/* pos */}
              <col style={{ width: '10%' }} />        {/* price */}
              <col style={{ width: '9%' }} />         {/* form */}
              <col style={{ width: '10%' }} />        {/* pred pts */}
              <col style={{ width: '9%' }} />         {/* value */}
              <col style={{ width: '11%' }} />        {/* total pts */}
            </colgroup>
            <thead className="bg-card">
              <tr>
                <th className="px-3 py-3 bg-card" style={{ position: 'sticky', left: 0, zIndex: 1 }} />
                <th
                  className="px-4 py-3 text-left text-xs font-semibold text-[#525252] uppercase tracking-wider cursor-pointer select-none hover:text-[#14b8a6] transition-colors bg-card"
                  style={{ position: 'sticky', left: 50, zIndex: 1 }}
                  onClick={() => toggleSort('web_name')}
                >
                  <span className="flex items-center gap-1">
                    Name
                    {sortKey === 'web_name'
                      ? sortDir === 'desc' ? <ChevronDown size={12} /> : <ChevronUp size={12} />
                      : <span className="w-3" />}
                  </span>
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-[#525252] uppercase tracking-wider">Team</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-[#525252] uppercase tracking-wider">Pos</th>
                <Th label="Price"     col="price"        />
                <Th label="Form"      col="form"         />
                <Th label="Pred Pts"  col="ep_next"      />
                <Th label="Value"     col="value"        />
                <Th label="Total Pts" col="total_points" />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9}><TableSkeleton rows={8} /></td></tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-[#525252]">
                    No players found. Try adjusting filters.
                  </td>
                </tr>
              ) : (
                filtered.map(p => {
                  const posLabel = POSITION_LABELS[p.position] ?? 'UNK'
                  const pos = POSITION_COLORS[posLabel] ?? POSITION_COLORS['MID']
                  return (
                    <tr
                      key={p.id}
                      onClick={() => onSelectPlayer(p)}
                      className="border-t border-[#1a1a1a] hover:bg-elevated transition-colors cursor-pointer group"
                    >
                      <td
                        className="px-3 py-2 bg-[#0a0a0a] group-hover:bg-elevated transition-colors"
                        style={{ position: 'sticky', left: 0, zIndex: 1 }}
                      >
                        <PlayerPhoto url={p.photo_url} name={p.web_name} size={32} />
                      </td>
                      <td
                        className="px-4 py-3 font-medium text-[#f5f5f5] group-hover:text-[#14b8a6] transition-colors bg-[#0a0a0a] group-hover:bg-elevated overflow-hidden text-ellipsis"
                        style={{ position: 'sticky', left: 50, zIndex: 1 }}
                      >
                        {p.web_name}
                      </td>
                      <td className="px-4 py-3 text-[#a3a3a3] overflow-hidden text-ellipsis">{p.team_name}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${pos.bg} ${pos.text}`}>
                          {posLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#14b8a6] font-semibold">£{p.price}m</td>
                      <td className="px-4 py-3 text-[#a3a3a3]">{p.form?.toFixed(1) ?? '—'}</td>
                      <td className="px-4 py-3 font-semibold text-[#f5f5f5]">{p.ep_next?.toFixed(1) ?? '—'}</td>
                      <td className="px-4 py-3 text-[#a3a3a3]">{p.value > 0 ? p.value.toFixed(2) : '—'}</td>
                      <td className="px-4 py-3 font-bold text-[#f5f5f5]">{p.total_points}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
