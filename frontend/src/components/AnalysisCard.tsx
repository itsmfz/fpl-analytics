import { LoadingSkeleton } from './LoadingSkeleton'

interface Props {
  analysis: string | null
  loading: boolean
  error: string | null
}

function extractVerdict(text: string): 'buy' | 'hold' | 'sell' | null {
  const match = text.match(/\b(buy|hold|sell)\b/gi)
  if (!match) return null
  return match[match.length - 1].toLowerCase() as 'buy' | 'hold' | 'sell'
}

const VERDICT_STYLE = {
  buy:  { bg: 'bg-green-500/15',  text: 'text-green-400',  label: '↑ Buy'  },
  hold: { bg: 'bg-yellow-500/15', text: 'text-yellow-400', label: '→ Hold' },
  sell: { bg: 'bg-red-500/15',    text: 'text-red-400',    label: '↓ Sell' },
}

export function AnalysisCard({ analysis, loading, error }: Props) {
  if (loading) {
    return (
      <div className="rounded-xl bg-elevated border border-[#262626] p-5">
        <p className="text-xs text-[#525252] uppercase tracking-wider mb-4">AI Analysis</p>
        <LoadingSkeleton lines={4} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl bg-elevated border border-[#262626] p-5">
        <p className="text-xs text-[#525252] uppercase tracking-wider mb-2">AI Analysis</p>
        <p className="text-sm text-[#a3a3a3]">
          {error.includes('ANTHROPIC_API_KEY') || error.includes('401')
            ? 'Add ANTHROPIC_API_KEY to backend/.env to enable AI analysis.'
            : `Analysis unavailable: ${error}`}
        </p>
      </div>
    )
  }

  if (!analysis) return null

  const verdict = extractVerdict(analysis)

  return (
    <div className="rounded-xl bg-elevated border border-[#262626] p-5">
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs text-[#525252] uppercase tracking-wider">AI Analysis</p>
        {verdict && (
          <span className={`text-xs font-bold px-3 py-1 rounded-full ${VERDICT_STYLE[verdict].bg} ${VERDICT_STYLE[verdict].text}`}>
            {VERDICT_STYLE[verdict].label}
          </span>
        )}
      </div>
      <p className="text-sm text-[#a3a3a3] leading-relaxed border-l-2 border-[#14b8a6] pl-4">
        {analysis}
      </p>
    </div>
  )
}
