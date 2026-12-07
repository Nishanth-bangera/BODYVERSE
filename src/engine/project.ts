import { INITIAL_BODY_STATE } from './rules.ts'
import { unhealthyPersona } from './personas.ts'
import { simulateDay } from './simulate.ts'
import type { BodyState, DayResult, LifestyleInput, SystemId } from './types.ts'

export interface WhatIfResult {
  before: DayResult
  after: DayResult
  delta: Record<SystemId, number>
}

/** Apply the same sample lifestyle for seven consecutive simulated days. */
export function projectDays(input: LifestyleInput, numberOfDays: number, initialState: BodyState = INITIAL_BODY_STATE): DayResult[] {
  const dayCount = Math.max(0, Math.min(90, Math.floor(Number.isFinite(numberOfDays) ? numberOfDays : 0)))
  const results: DayResult[] = []
  let state = { ...initialState }

  for (let day = 0; day < dayCount; day += 1) {
    const result = simulateDay(state, input)
    results.push(result)
    state = result.state
  }

  return results
}

export function projectSevenDays(input: LifestyleInput = unhealthyPersona, initialState: BodyState = INITIAL_BODY_STATE): DayResult[] {
  return projectDays(input, 7, initialState)
}

/** Compare a temporary single-factor change from the same starting state. */
export function compareWhatIf(
  input: LifestyleInput,
  factor: keyof LifestyleInput,
  value: number,
  initialState: BodyState = INITIAL_BODY_STATE,
): WhatIfResult {
  const safeValue = Number.isFinite(value) ? value : input[factor]
  const before = simulateDay({ ...initialState }, input)
  const after = simulateDay({ ...initialState }, { ...input, [factor]: safeValue })
  const delta = Object.fromEntries(before.scores.map(({ id, score }) => [
    id,
    (after.scores.find((next) => next.id === id)?.score ?? score) - score,
  ])) as Record<SystemId, number>

  return { before, after, delta }
}
