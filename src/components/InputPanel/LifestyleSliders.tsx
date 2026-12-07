import type { ChangeEvent } from 'react'
import type { LifestyleInput } from '../../engine/types.ts'
import {
  formatLifestyleValue,
  sliderGroups,
  type LifestyleSliderDefinition,
} from './sliderConfig.ts'

export { formatLifestyleValue, sliderGroups, type LifestyleSliderDefinition }

export function LifestyleSliders({
  input,
  onChange,
}: {
  input: LifestyleInput
  onChange: (updates: Partial<LifestyleInput>) => void
}) {
  const handleChange = (field: LifestyleSliderDefinition) => (event: ChangeEvent<HTMLInputElement>) => {
    const parsed = Number(event.currentTarget.value)
    onChange({ [field.key]: Number.isFinite(parsed) ? parsed : field.min })
  }

  return (
    <div className="lifestyle-groups">
      {sliderGroups.map(({ title, icon: Icon, fields }) => (
        <section className="lifestyle-group" key={title} aria-label={title}>
          <h3><span><Icon size={14} /></span>{title}</h3>
          {fields.map((field) => {
            const rawValue = input?.[field.key]
            const hasValidValue = typeof rawValue === 'number' && Number.isFinite(rawValue)
            const sliderValue = hasValidValue ? Math.min(field.max, Math.max(field.min, rawValue)) : field.min

            return (
              <label className="lifestyle-field" key={field.key}>
                <span className="field-heading">
                  <span>{field.label}</span>
                  <strong>{hasValidValue ? formatLifestyleValue(sliderValue, field) : 'Missing'}</strong>
                </span>
                <input
                  type="range"
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={sliderValue}
                  onChange={handleChange(field)}
                  aria-label={`${field.label}, ${formatLifestyleValue(sliderValue, field)}`}
                />
                <span className="field-range">
                  <span>{field.min}</span>
                  <span>{field.max} {field.unit}</span>
                </span>
              </label>
            )
          })}
        </section>
      ))}
    </div>
  )
}
