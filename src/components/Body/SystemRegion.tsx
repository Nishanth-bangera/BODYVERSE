import type { KeyboardEvent, ReactNode } from 'react'
import type { SystemScore } from '../../engine/types'

interface SystemRegionProps {
  score?: SystemScore
  name: string
  selected: boolean
  hasSelection?: boolean
  onSelect: () => void
  children: ReactNode
}

export function scoreColor(value: number): string {
  if (!Number.isFinite(value)) return '#85879b'
  if (value >= 80) return '#4de3c1'
  if (value >= 60) return '#d6d26d'
  if (value >= 40) return '#f3a15f'
  return '#ff647f'
}

export function SystemRegion({
  score,
  name,
  selected,
  hasSelection = true,
  onSelect,
  children,
}: SystemRegionProps) {
  const safeScore = score && Number.isFinite(score.score) ? Math.round(score.score) : 0

  const handleKeyDown = (event: KeyboardEvent<SVGGElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect()
    }
  }

  return (
    <g
      className={`body-region${selected ? ' is-selected' : hasSelection ? ' is-dimmed' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={`${name}: ${safeScore} out of 100. Select for details.`}
      aria-pressed={selected}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
      style={{ color: scoreColor(safeScore) }}
    >
      <title>{`${name} · ${safeScore}/100`}</title>
      {children}
    </g>
  )
}
