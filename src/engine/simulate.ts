import { clamp, evaluateRules, INITIAL_BODY_STATE } from './rules.ts'
import type { BodyState, DayResult, LifestyleInput, SystemId, SystemScore } from './types.ts'
import { getInsights } from './insights.ts'

export const SYSTEMS: { id: SystemId; name: string; description: string }[] = [
  { id: 'neural', name: 'Neural', description: 'A simplified view of rest, focus, screen time, and stress signals.' },
  { id: 'cardio', name: 'Cardio', description: 'An activity and stress estimate based on movement, sitting, and daily load.' },
  { id: 'resp', name: 'Respiratory', description: 'A movement-based estimate reflecting daily activity and exercise.' },
  { id: 'muscular', name: 'Muscular', description: 'A simplified balance of movement, nutrition, fatigue, and recovery.' },
  { id: 'skeletal', name: 'Skeletal', description: 'A posture-strain and movement estimate, influenced by sitting and steps.' },
  { id: 'digestive', name: 'Digestive', description: 'A food-quality and hydration estimate based on the provided habits.' },
]

function scoreSystems(
  state: BodyState,
  activity: number,
  recovery: number,
  nutrition: number,
  causes: ReturnType<typeof evaluateRules>['causes'],
): SystemScore[] {
  const raw: Record<SystemId, number> = {
    neural: 52 + state.focus * 0.34 + recovery * 0.12 - state.sleepDebt * 0.38 - state.cortisol * 0.22,
    cardio: 58 + activity * 0.28 + state.hydration * 0.08 - state.cardiacLoad * 0.42,
    resp: 43 + activity * 0.42 + recovery * 0.08,
    muscular: 55 + activity * 0.22 + nutrition * 0.12 + recovery * 0.12 - state.muscleFatigue * 0.32,
    skeletal: 70 + activity * 0.17 - state.spineLoad * 0.48,
    digestive: state.gut * 0.62 + state.hydration * 0.2 + nutrition * 0.18,
  }

  return SYSTEMS.map(({ id }) => ({
    id,
    score: Math.round(clamp(raw[id])),
    trend: 0,
    causes: [...causes[id]].sort((a, b) => b.weight - a.weight),
  }))
}

/** Run one deterministic, illustrative day of the BODYVERSE model. */
export function simulateDay(previousState: BodyState = INITIAL_BODY_STATE, input: LifestyleInput): DayResult {
  const evaluation = evaluateRules(previousState, input)
  const scores = scoreSystems(evaluation.state, evaluation.activity, evaluation.recovery, evaluation.nutrition, evaluation.causes)
  return { input: { ...input }, state: evaluation.state, scores, insights: getInsights(scores, input, evaluation.state) }
}
