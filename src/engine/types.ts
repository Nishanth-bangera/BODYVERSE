/** Lifestyle measurements used by this simplified educational model. */
export interface LifestyleInput {
  sleepHrs: number
  sleepQuality: number
  protein: number
  carbs: number
  junk: number
  water: number
  steps: number
  workoutMins: number
  sittingHrs: number
  screenHrs: number
  stress: number
  focus: number
  fibre?: number
  fat?: number
  exerciseFrequency?: number
  exerciseIntensity?: number
  exerciseType?: string
  smokingFrequency?: number
  alcoholFrequency?: number
  lateNightEating?: number
  sugaryDrinks?: number
}

/** Normalized model signals. Higher values are beneficial except for named loads. */
export interface BodyState {
  sleepDebt: number
  cortisol: number
  energy: number
  hydration: number
  muscleFatigue: number
  cardiacLoad: number
  spineLoad: number
  focus: number
  gut: number
}

export type SystemId = 'neural' | 'cardio' | 'resp' | 'muscular' | 'skeletal' | 'digestive'

/** A simplified explanatory link between a habit and a modeled body signal. */
export interface CauseLink {
  from: string
  to: string
  weight: number
  text: string
  impact: 'support' | 'strain' | 'context'
}

export interface SystemScore {
  id: SystemId
  score: number
  trend: number
  causes: CauseLink[]
}

export interface DayResult {
  input: LifestyleInput
  state: BodyState
  scores: SystemScore[]
  insights: string[]
}
