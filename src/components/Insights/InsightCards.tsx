import { useMemo } from 'react'
import { Activity, AlertCircle, Armchair, Brain, Droplets, Moon, Salad, Sparkles } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { generateInsights, type InsightKind } from '../../engine/insights.ts'
import { SYSTEMS } from '../../engine/simulate.ts'
import { useBodyStore } from '../../store/useBodyStore.ts'

const icons = {
  sleep: Moon,
  hydration: Droplets,
  activity: Activity,
  sitting: Armchair,
  stress: Brain,
  nutrition: Salad,
  focus: Brain,
} satisfies Record<InsightKind, LucideIcon>

export function InsightCards() {
  const result = useBodyStore((store) => store.result)
  const input = result.input
  const reduceMotion = useReducedMotion()

  const { insights, failed } = useMemo(() => {
    try {
      if (!result.scores || result.scores.length === 0) {
        return { insights: [], failed: false }
      }
      return { insights: generateInsights(input, result.state, result.scores), failed: false }
    } catch {
      return { insights: [], failed: true }
    }
  }, [input, result.state, result.scores])

  return (
    <section className="insights-section" aria-labelledby="insights-heading" aria-live="polite">
      <div className="insights-heading">
        <div>
          <span className="dashboard-kicker">YOUR DAILY READOUT</span>
          <h3 id="insights-heading">What stands out</h3>
        </div>
        <span><Sparkles size={14} /> {insights.length > 0 ? `TOP ${insights.length} INSIGHTS` : 'INSIGHTS STANDBY'}</span>
      </div>
      {failed ? (
        <div className="panel-empty-state" role="alert">
          <AlertCircle size={18} />
          <strong>Could not summarize insights</strong>
          <p>An unexpected error occurred while reading simulation outputs. Reset inputs to restore daily insights.</p>
        </div>
      ) : insights.length === 0 ? (
        <div className="panel-empty-state" role="status">
          <AlertCircle size={18} />
          <strong>No insight highlights available</strong>
          <p>Adjust your lifestyle sliders or load the demo persona to generate tailored highlights.</p>
        </div>
      ) : (
        <div className="insight-grid">
          {insights.map((insight, index) => {
            const Icon = icons[insight.id]
            const systemName = SYSTEMS.find(({ id }) => id === insight.systemId)?.name ?? insight.systemId
            return (
              <motion.article
                className={`insight-card insight-${insight.tone}`}
                key={insight.id}
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.22, delay: reduceMotion ? 0 : index * 0.06 }}
              >
                <div className="insight-card-top">
                  <span className="insight-icon"><Icon size={16} /></span>
                  <span className="insight-rank">0{index + 1} / PRIORITY {insight.priority}</span>
                </div>
                <h4>{insight.title}</h4>
                <p>{insight.description}</p>
                <div className="insight-system">
                  <span className="insight-status-dot" /> AFFECTS {systemName.toUpperCase()}
                </div>
              </motion.article>
            )
          })}
        </div>
      )}
    </section>
  )
}
