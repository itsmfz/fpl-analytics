import { useState, useEffect } from 'react'
import { useApi } from '../hooks/useApi'
import { PlayerTable } from '../components/PlayerTable'
import { PlayerModal } from '../components/PlayerModal'
import type { Player } from '../types'

export function Players() {
  useEffect(() => { document.title = 'FPL Analytics | Players' }, [])
  const { data, loading, error } = useApi<Player[]>('/api/players')
  const [selected, setSelected] = useState<Player | null>(null)

  return (
    <div className="w-full p-6 lg:p-8 flex flex-col gap-6 animate-fade-up">
      <div>
        <h1 className="text-2xl font-bold text-[#f5f5f5]">Player Explorer</h1>
        <p className="text-sm text-[#525252] mt-0.5">Browse, filter, and analyse every tracked player</p>
      </div>

      <PlayerTable
        players={data ?? []}
        loading={loading}
        error={error}
        onSelectPlayer={setSelected}
      />

      <PlayerModal player={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
