import { useMemo, useState } from 'react'
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Clock3 } from 'lucide-react'
import type { CSSProperties } from 'react'
import { projectDays } from '../../engine/project.ts'
import { SYSTEMS } from '../../engine/simulate.ts'
import { useBodyStore } from '../../store/useBodyStore.ts'
import { AnimatedNumber } from '../common/AnimatedNumber'
import { scoreColor } from '../Body/SystemRegion'

type Horizon = 7 | 30 | 90
const horizons: Horizon[] = [7, 30, 90]

export function TimeMachine() {
  const result = useBodyStore((store) => store.result)
  const input = result.input
  const setVisualizationPreview = useBodyStore((store) => store.setVisualizationPreview)
  const [horizon, setHorizon] = useState<Horizon>(7)

  const { days, failed } = useMemo(() => {
    try {
      const projected = projectDays(input, horizon, result.state)
      return { days: projected, failed: false }
    } catch {
      return { days: [], failed: true }
    }
  }, [input, horizon, result.state])

  const projection = days.at(-1)
  const hasValidProjection = !failed && result.scores.length > 0 && projection && projection.scores.length > 0
  const currentById = new Map(result.scores.map((score) => [score.id, score.score]))
  const projectedById = new Map((projection?.scores ?? []).map((score) => [score.id, score.score]))

  return (
    <section className="time-machine panel-card" aria-labelledby="time-machine-heading">
      <div className="time-panel-header">
        <div className="panel-title">
          <span className="panel-icon time-icon"><Clock3 size={16} /></span>
          <div>
            <span className="dashboard-kicker">SIMULATED PROJECTION</span>
            <h3 id="time-machine-heading">Time Machine</h3>
          </div>
        </div>
        <div className="horizon-control" role="group" aria-label="Projection horizon">
          {horizons.map((value) => (
            <button
              type="button"
              key={value}
              className={horizon === value ? 'active' : ''}
              aria-pressed={horizon === value}
              onClick={() => {
                setHorizon(value)
                const projection = projectDays(input, value, result.state).at(-1) ?? null
                setVisualizationPreview(projection, `Time Machine / ${value} days`)
              }}
            >
              {value} days
            </button>
          ))}
        </div>
      </div>
      <p className="projection-banner">
        If your current lifestyle continues for <strong>{horizon} days</strong>, this model estimates:
      </p>
      {!hasValidProjection ? (
        <div className="panel-empty-state compact" role="status">
          <AlertTriangle size={17} />
          <strong>Projection results unavailable</strong>
          <p>Could not compute a {horizon}-day projection from the current inputs. Reset inputs to restore projections.</p>
        </div>
      ) : (
        <div className="projection-scores">
          {SYSTEMS.map(({ id, name }) => {
            const current = currentById.get(id) ?? 0
            const projected = projectedById.get(id) ?? current
            const delta = projected - current
            const Icon = delta < 0 ? ArrowDownRight : ArrowUpRight
            return (
              <article
                className="projection-score"
                key={id}
                style={{ '--score-color': scoreColor(projected) } as CSSProperties}
              >
                <span className="projection-system">{name}</span>
                <strong><AnimatedNumber value={projected} /><small>/100</small></strong>
                <span className={`projection-delta ${delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'}`}>
                  <Icon size={12} />{delta > 0 ? '+' : ''}{delta}
                </span>
                <span className="projection-compare">Today {current}</span>
              </article>
            )
          })}
        </div>
      )}
      <p className="projection-note">
        Repeated daily simulation using the current inputs and carried-forward model state. Educational estimate, not a medical prediction.
      </p>
    </section>
  )
}
