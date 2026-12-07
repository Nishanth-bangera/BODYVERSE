import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, GitCompareArrows } from 'lucide-react'
import { compareWhatIf } from '../../engine/project.ts'
import { SYSTEMS } from '../../engine/simulate.ts'
import type { LifestyleInput } from '../../engine/types.ts'
import { useBodyStore } from '../../store/useBodyStore.ts'
import { AnimatedNumber } from '../common/AnimatedNumber'
import { formatLifestyleValue, sliderGroups } from '../InputPanel/LifestyleSliders'
import { scoreColor } from '../Body/SystemRegion'

const fields = sliderGroups.flatMap(({ fields: groupFields }) => groupFields)

export function WhatIf() {
  const result = useBodyStore((store) => store.result)
  const input = result.input
  const setVisualizationPreview = useBodyStore((store) => store.setVisualizationPreview)
  const [factor, setFactor] = useState<keyof LifestyleInput>('sleepHrs')
  const [previewValue, setPreviewValue] = useState(input.sleepHrs ?? 7.5)
  const [previewEnabled, setPreviewEnabled] = useState(false)
  const field = fields.find(({ key }) => key === factor) ?? fields[0]

  useEffect(() => {
    const nextValue = input[field.key] ?? field.min
    setPreviewValue(typeof nextValue === 'number' && Number.isFinite(nextValue) ? nextValue : field.min)
  }, [input, field.key, field.min])

  useEffect(() => {
    setPreviewEnabled(false)
    setVisualizationPreview(null)
  }, [input, setVisualizationPreview])

  const safePreviewValue = Number.isFinite(previewValue)
    ? Math.min(field.max, Math.max(field.min, previewValue))
    : field.min

  const { comparison, failed } = useMemo(() => {
    try {
      const next = compareWhatIf(input, field.key, safePreviewValue)
      const valid = next.before.scores.length > 0 && next.after.scores.length > 0
      return { comparison: valid ? next : null, failed: !valid }
    } catch {
      return { comparison: null, failed: true }
    }
  }, [input, field.key, safePreviewValue])

  const afterScores = new Map((comparison?.after.scores ?? []).map((score) => [score.id, score.score]))

  useEffect(() => {
    if (previewEnabled && comparison) setVisualizationPreview(comparison.after, `What-If / ${field.label}`)
  }, [previewEnabled, comparison, field.label, setVisualizationPreview])

  return (
    <section className="what-if panel-card" aria-labelledby="what-if-heading">
      <div className="time-panel-header">
        <div className="panel-title">
          <span className="panel-icon whatif-icon"><GitCompareArrows size={16} /></span>
          <div>
            <span className="dashboard-kicker">TEMPORARY COMPARISON</span>
            <h3 id="what-if-heading">What-If Mode</h3>
          </div>
        </div>
        <span className="temporary-badge">DOES NOT CHANGE INPUTS</span>
      </div>
      <label className="whatif-factor-label" htmlFor="whatif-factor">Try changing one habit</label>
      <select
        id="whatif-factor"
        value={field.key}
        onChange={(event) => { setFactor(event.currentTarget.value as keyof LifestyleInput); setPreviewEnabled(true) }}
      >
        {sliderGroups.map(({ title, fields: groupFields }) => (
          <optgroup key={title} label={title}>
            {groupFields.map((option) => (
              <option key={option.key} value={option.key}>{option.label}</option>
            ))}
          </optgroup>
        ))}
      </select>
      <div className="whatif-slider-heading">
        <span>{field.label}</span>
        <strong>{formatLifestyleValue(safePreviewValue, field)}</strong>
      </div>
      <input
        className="whatif-range"
        type="range"
        min={field.min}
        max={field.max}
        step={field.step}
        value={safePreviewValue}
        onChange={(event) => {
          const parsed = Number(event.currentTarget.value)
          setPreviewValue(Number.isFinite(parsed) ? parsed : field.min)
          setPreviewEnabled(true)
        }}
        aria-label={`What-if ${field.label}: ${formatLifestyleValue(safePreviewValue, field)}`}
      />
      <div className="whatif-range-labels">
        <span>{field.min}</span>
        <span>{field.max} {field.unit}</span>
      </div>
      <div className="comparison-labels">
        <span>CURRENT</span>
        <ArrowRight size={13} />
        <span>WHAT IF</span>
      </div>
      {failed || !comparison ? (
        <div className="panel-empty-state compact" role="status">
          <AlertTriangle size={17} />
          <strong>Comparison unavailable</strong>
          <p>Unable to simulate the selected scenario right now. Reset inputs or pick another factor.</p>
        </div>
      ) : (
        <div className="comparison-list">
          {SYSTEMS.map(({ id, name }) => {
            const before = comparison.before.scores.find((score) => score.id === id)?.score ?? 0
            const after = afterScores.get(id) ?? before
            const delta = comparison.delta[id] ?? 0
            const ChangeIcon = delta > 0 ? ArrowUpRight : delta < 0 ? ArrowDownRight : ArrowRight
            return (
              <div className="comparison-row" key={id}>
                <span className="comparison-system">{name}</span>
                <div className="comparison-bar-pair">
                  <span><i className="before-bar" style={{ width: `${before}%` }} /></span>
                  <span><i className="after-bar" style={{ width: `${after}%`, backgroundColor: scoreColor(after) }} /></span>
                </div>
                <span className="comparison-numbers">
                  {before}<ArrowRight size={10} /><AnimatedNumber value={after} durationMs={180} />
                </span>
                <span className={`comparison-delta ${delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'}`}>
                  <ChangeIcon size={11} />{delta > 0 ? '+' : ''}{delta}
                </span>
              </div>
            )
          })}
        </div>
      )}
      <p className="whatif-note">
        Both sides run through the same one-day simulation from the same starting state. Your saved lifestyle remains unchanged.
      </p>
    </section>
  )
}
