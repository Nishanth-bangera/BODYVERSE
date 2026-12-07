import { AlertCircle, ArrowRight, GitBranch, Sparkles } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import type { CSSProperties } from 'react'
import { SYSTEMS } from '../../engine/simulate.ts'
import type { BodyState, LifestyleInput, SystemScore } from '../../engine/types.ts'
import { scoreColor } from '../Body/SystemRegion'

interface CauseEffectGraphProps {
  input: LifestyleInput
  state: BodyState
  score?: SystemScore
}

const inputLabels: Record<string, string> = {
  sleepHrs: 'Sleep',
  sleepQuality: 'Sleep quality',
  stress: 'Stress',
  screenHrs: 'Screen time',
  steps: 'Walking',
  workoutMins: 'Workout',
  sittingHrs: 'Sitting',
  protein: 'Protein',
  carbs: 'Carbohydrates',
  junk: 'Food quality',
  water: 'Water',
  focus: 'Focus',
  fibre: 'Fibre',
  exerciseType: 'Exercise type',
  exerciseFrequency: 'Exercise frequency',
  exerciseIntensity: 'Exercise intensity',
  smokingFrequency: 'Smoking disclosure',
  alcoholFrequency: 'Alcohol disclosure',
  lateNightEating: 'Late-night eating',
  sugaryDrinks: 'Sugary drinks',
}

const stateLabels: Record<string, string> = {
  sleepDebt: 'Sleep-debt signal',
  cortisol: 'Stress-load signal',
  focus: 'Focus estimate',
  energy: 'Energy estimate',
  cardiacLoad: 'Cardiac-load estimate',
  muscleFatigue: 'Fatigue estimate',
  spineLoad: 'Posture-strain signal',
  gut: 'Gut-health estimate',
  hydration: 'Hydration estimate',
}

function formatInput(input: LifestyleInput, key: string): string {
  const value = input?.[key as keyof LifestyleInput]
  if (key === 'exerciseType') return typeof value === 'string' && value ? value : 'Not selected'
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'Missing'
  if (key === 'steps') return `${Math.round(value).toLocaleString()} steps`
  if (key === 'sleepHrs' || key === 'sittingHrs' || key === 'screenHrs') return `${value} hours`
  if (key === 'water') return `${value.toFixed(1)} L`
  if (key === 'protein' || key === 'carbs') return `${Math.round(value)} g`
  if (key === 'workoutMins') return `${value} min`
  if (key === 'junk') return `${value} meals`
  if (key === 'fibre') return `${Math.round(value)} g`
  if (key === 'exerciseFrequency') return `${value} days/week`
  if (key === 'exerciseIntensity') return ['Low','Moderate','High'][Math.round(value)] ?? 'Not set'
  if (key === 'smokingFrequency' || key === 'alcoholFrequency') return ['Neutral (never / prefer not to say)','Occasionally','Frequently'][Math.round(value)] ?? 'Neutral'
  if (key === 'sugaryDrinks') return `${value} servings`
  if (key === 'lateNightEating') return value ? 'Yes' : 'No'
  return `${Math.round(value)}/100`
}

function formatState(state: BodyState, key: string): string {
  const value = state?.[key as keyof BodyState]
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
  return `${Math.round(value)}/100`
}

const impactNames = { strain: 'Straining', support: 'Supporting', context: 'Context' }

export function CauseEffectGraph({ input, state, score }: CauseEffectGraphProps) {
  const reduceMotion = useReducedMotion()
  const system = score ? SYSTEMS.find(({ id }) => id === score.id) : undefined
  const color = score ? scoreColor(score.score) : '#85879b'
  const causes = score?.causes ?? []

  return (
    <section className="cause-graph" aria-labelledby="cause-graph-heading">
      <header className="cause-graph-header">
        <div className="graph-title">
          <span className="graph-title-icon"><GitBranch size={16} /></span>
          <div>
            <span className="dashboard-kicker">THE REASONING PATH</span>
            <h3 id="cause-graph-heading">How your habits connect</h3>
          </div>
        </div>
        {system && score && Number.isFinite(score.score) && (
          <div className="graph-system-chip" style={{ '--score-color': color } as CSSProperties}>
            <span />
            {system.name} · {score.score}/100
          </div>
        )}
      </header>
      {!system || !score || causes.length === 0 ? (
        <div className="panel-empty-state" role="status">
          <AlertCircle size={18} />
          <strong>No cause-and-effect links available</strong>
          <p>Select a body system, adjust your lifestyle inputs, or load the demo persona to inspect how daily habits shape simulated body signals.</p>
        </div>
      ) : (
        <div className="graph-scroll">
          <div className="graph-columns" aria-hidden="true">
            <span>LIFESTYLE INPUT</span>
            <span>SIMULATED EFFECT</span>
            <span>BODY SYSTEM</span>
          </div>
          <div className="graph-rows">
            {causes.map((cause, index) => (
              <motion.article
                className={`graph-row impact-${cause.impact}`}
                key={`${score.id}-${cause.from}-${cause.to}`}
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.24, delay: reduceMotion ? 0 : index * 0.06 }}
                aria-label={`${inputLabels[cause.from] ?? cause.from} influences ${stateLabels[cause.to] ?? cause.to}, which contributes to ${system.name}. ${cause.text}`}
              >
                <div className="graph-node input-node">
                  <span className="node-caption">{inputLabels[cause.from] ?? cause.from}</span>
                  <strong>{formatInput(input, cause.from)}</strong>
                </div>
                <span className="graph-edge" aria-hidden="true">
                  <i style={{ height: `${2 + cause.weight * 3}px` }} />
                  <ArrowRight size={16} />
                </span>
                <div className="graph-node effect-node">
                  <div className="effect-node-top">
                    <span className="node-caption">{stateLabels[cause.to] ?? cause.to}</span>
                    <span className="effect-tag">{impactNames[cause.impact]}</span>
                  </div>
                  <strong>{formatState(state, cause.to)}</strong>
                </div>
                <span className="graph-edge" aria-hidden="true">
                  <i style={{ height: `${2 + cause.weight * 3}px` }} />
                  <ArrowRight size={16} />
                </span>
                <div className="graph-node system-node" style={{ '--score-color': color } as CSSProperties}>
                  <div className="system-node-copy">
                    <span className="node-caption">{system.name} system</span>
                    <strong>{score.score}<small>/100</small></strong>
                  </div>
                  <Sparkles size={14} />
                </div>
                <p className="graph-explanation">
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <span className="graph-explanation-text">{cause.text}</span>
                  <small>INFLUENCE {Math.round(cause.weight * 100)}%</small>
                </p>
              </motion.article>
            ))}
          </div>
        </div>
      )}
      <p className="graph-footnote">These are simplified relationships used by the BODYVERSE educational model, not clinical conclusions.</p>
    </section>
  )
}
