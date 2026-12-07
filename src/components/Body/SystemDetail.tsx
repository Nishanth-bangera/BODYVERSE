import { Activity, AlertTriangle, Sparkles } from 'lucide-react'
import type { CSSProperties } from 'react'
import { SYSTEMS } from '../../engine/simulate'
import type { LifestyleInput, SystemId, SystemScore } from '../../engine/types'
import { AnimatedNumber } from '../common/AnimatedNumber'
import { scoreColor } from './SystemRegion'

interface SystemDetailProps {
  systemId: SystemId
  score?: SystemScore
  input: LifestyleInput
}

const factorNames: Record<string, string> = {
  sleepHrs: 'Sleep',
  stress: 'Stress',
  screenHrs: 'Screen time',
  steps: 'Steps',
  workoutMins: 'Workout',
  sittingHrs: 'Sitting',
  protein: 'Protein',
  junk: 'Food quality',
  water: 'Water',
}

function factorValue(input: LifestyleInput, key: string) {
  const value = input?.[key as keyof LifestyleInput]
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'Missing'
  if (key === 'steps') return `${Math.round(value).toLocaleString()} steps`
  if (key === 'water') return `${value.toFixed(1)} L`
  if (key === 'sleepHrs' || key === 'sittingHrs' || key === 'screenHrs') return `${value} hours`
  if (key === 'workoutMins') return `${value} min`
  if (key === 'protein' || key === 'carbs') return `${Math.round(value)} g`
  if (key === 'junk') return `${value} meals`
  return `${Math.round(value)}%`
}

export function SystemDetail({ systemId, score, input }: SystemDetailProps) {
  const system = SYSTEMS.find(({ id }) => id === systemId)

  if (!system || !score || !Number.isFinite(score.score)) {
    return (
      <aside className="detail-panel" aria-live="polite">
        <div className="detail-header">
          <span className="dashboard-kicker">SYSTEM BREAKDOWN</span>
          <span className="detail-live"><i /> STANDBY</span>
        </div>
        <div className="panel-empty-state" role="status">
          <AlertTriangle size={18} />
          <strong>System score unavailable</strong>
          <p>Select another body system or reset your lifestyle inputs to recalculate scores.</p>
        </div>
      </aside>
    )
  }

  const color = scoreColor(score.score)
  const category =
    score.score >= 80
      ? 'Strong model range'
      : score.score >= 60
        ? 'Moderate model range'
        : score.score >= 40
          ? 'Under pressure in this model'
          : 'Low model range'
  const topCauses = score.causes.slice(0, 3)

  return (
    <aside className="detail-panel" aria-live="polite">
      <div className="detail-header">
        <span className="dashboard-kicker">SYSTEM BREAKDOWN</span>
        <span className="detail-live"><i /> LIVE</span>
      </div>
      <div className="detail-system-name">
        <span className="detail-orb" style={{ '--score-color': color } as CSSProperties}>
          <Activity size={19} />
        </span>
        <div>
          <h3>{system.name}</h3>
          <span>BODY SYSTEM</span>
        </div>
      </div>
      <div className="detail-score" style={{ '--score-color': color } as CSSProperties}>
        <strong><AnimatedNumber value={score.score} /></strong>
        <span>/ 100</span>
        <div className="score-meter"><i style={{ width: `${Math.max(0, Math.min(100, score.score))}%` }} /></div>
      </div>
      <div className="detail-status">
        <span className="status-dot" style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}` }} />
        {category}
      </div>
      <p className="system-description">{system.description}</p>
      <div className="detail-divider" />
      <div className="factor-heading">
        <span><Sparkles size={14} /> WHY THIS SCORE</span>
        <span>TOP FACTORS</span>
      </div>
      {topCauses.length === 0 ? (
        <div className="panel-empty-state compact" role="status">
          <p>No active cause factors are available for {system.name} under the current inputs.</p>
        </div>
      ) : (
        <ul className="factor-list">
          {topCauses.map((cause, index) => (
            <li key={`${cause.from}-${cause.to}`}>
              <span className="factor-number">0{index + 1}</span>
              <span className="factor-copy">
                <strong>
                  {factorNames[cause.from] ?? cause.from}{' '}
                  <i className={`cause-impact ${cause.impact}`}>{cause.impact}</i>
                </strong>
                <small className="factor-value">
                  You entered {factorValue(input, cause.from)} · influence {Math.round(cause.weight * 100)}%
                </small>
                <small>{cause.text}</small>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="model-note">Illustrative wellness simulation. Not a medical assessment.</div>
    </aside>
  )
}
