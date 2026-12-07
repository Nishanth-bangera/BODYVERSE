import { Activity, Brain, Clock3, Moon, Salad } from 'lucide-react'
import type { LifestyleInput } from '../../engine/types.ts'

export interface LifestyleSliderDefinition {
  key: keyof LifestyleInput
  label: string
  min: number
  max: number
  step: number
  unit: string
  digits?: number
}

export const sliderGroups: { title: string; icon: typeof Moon; fields: LifestyleSliderDefinition[] }[] = [
  {
    title: 'Sleep',
    icon: Moon,
    fields: [
      { key: 'sleepHrs', label: 'Sleep hours', min: 0, max: 12, step: 0.5, unit: 'hrs', digits: 1 },
      { key: 'sleepQuality', label: 'Sleep quality', min: 0, max: 100, step: 1, unit: '%' },
    ],
  },
  {
    title: 'Food & hydration',
    icon: Salad,
    fields: [
      { key: 'protein', label: 'Protein', min: 0, max: 200, step: 1, unit: 'g' },
      { key: 'carbs', label: 'Carbohydrates', min: 0, max: 500, step: 1, unit: 'g' },
      { key: 'junk', label: 'Less-balanced meals', min: 0, max: 5, step: 1, unit: 'meals' },
      { key: 'water', label: 'Water intake', min: 0, max: 5, step: 0.1, unit: 'L', digits: 1 },
    ],
  },
  {
    title: 'Activity',
    icon: Activity,
    fields: [
      { key: 'steps', label: 'Walking steps', min: 0, max: 20000, step: 250, unit: 'steps' },
      { key: 'workoutMins', label: 'Workout duration', min: 0, max: 180, step: 5, unit: 'min' },
    ],
  },
  {
    title: 'Daily habits',
    icon: Clock3,
    fields: [
      { key: 'sittingHrs', label: 'Sitting time', min: 0, max: 16, step: 0.5, unit: 'hrs', digits: 1 },
      { key: 'screenHrs', label: 'Screen time', min: 0, max: 16, step: 0.5, unit: 'hrs', digits: 1 },
    ],
  },
  {
    title: 'Mental wellness',
    icon: Brain,
    fields: [
      { key: 'stress', label: 'Stress', min: 0, max: 100, step: 1, unit: '%' },
      { key: 'focus', label: 'Focus', min: 0, max: 100, step: 1, unit: '%' },
    ],
  },
]

export const allSliderFields: LifestyleSliderDefinition[] = sliderGroups.flatMap(({ fields }) => fields)

export const lifestyleBounds: Record<keyof LifestyleInput, { min: number; max: number }> = Object.fromEntries(
  allSliderFields.map((field) => [field.key, { min: field.min, max: field.max }]),
) as Record<keyof LifestyleInput, { min: number; max: number }>

export function formatLifestyleValue(value: number, field: LifestyleSliderDefinition) {
  if (!Number.isFinite(value)) return `— ${field.unit}`
  const shown = field.key === 'steps' ? Math.round(value).toLocaleString() : value.toFixed(field.digits ?? 0)
  return `${shown} ${field.unit}`
}
