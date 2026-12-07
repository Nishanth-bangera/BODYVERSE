import type { LifestyleInput } from './types.ts'

/** Illustrative input only; not a medical or fitness assessment. */
export const unhealthyPersona: LifestyleInput = {
  sleepHrs: 5,
  sleepQuality: 48,
  protein: 55,
  carbs: 280,
  junk: 3,
  water: 1,
  steps: 2000,
  workoutMins: 0,
  sittingHrs: 10,
  screenHrs: 8,
  stress: 78,
  focus: 42,
}

/** Illustrative input only; not a medical or fitness assessment. */
export const healthyPersona: LifestyleInput = {
  sleepHrs: 8,
  sleepQuality: 86,
  protein: 110,
  carbs: 230,
  junk: 0,
  water: 2.5,
  steps: 8000,
  workoutMins: 30,
  sittingHrs: 5,
  screenHrs: 4,
  stress: 24,
  focus: 82,
}
