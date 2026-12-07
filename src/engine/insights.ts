import type { BodyState, LifestyleInput, SystemId, SystemScore } from './types.ts'

export type InsightKind = 'sleep' | 'hydration' | 'activity' | 'sitting' | 'stress' | 'nutrition' | 'focus'

export interface Insight {
  id: InsightKind
  title: string
  description: string
  systemId: SystemId
  priority: number
  tone: 'attention' | 'positive' | 'balanced'
}

const names: Record<SystemId, string> = {
  neural: 'Neural', cardio: 'Cardio', resp: 'Respiratory', muscular: 'Muscular', skeletal: 'Skeletal', digestive: 'Digestive',
}

function systemScore(scores: SystemScore[], id: SystemId) {
  return scores.find((score) => score.id === id)?.score ?? 0
}

/** Select up to three distinct, input-specific observations from the current simulation. */
export function generateInsights(input: LifestyleInput, state: BodyState, scores: SystemScore[]): Insight[] {
  const candidates: Insight[] = []
  const add = (insight: Insight) => candidates.push(insight)
  const neural = systemScore(scores, 'neural')
  const cardio = systemScore(scores, 'cardio')
  const respiratory = systemScore(scores, 'resp')

  if (input.sleepHrs < 7 || input.sleepQuality < 60) {
    add({ id: 'sleep', title: 'Sleep is weighing on your recovery estimate.', description: `You entered ${input.sleepHrs} hours of sleep at ${Math.round(input.sleepQuality)}% quality. The model's sleep-debt signal is ${Math.round(state.sleepDebt)}/100.`, systemId: neural <= systemScore(scores, 'muscular') ? 'neural' : 'muscular', priority: input.sleepHrs < 6 ? 96 : 86, tone: 'attention' })
  } else {
    add({ id: 'sleep', title: 'Your sleep supports the model’s recovery estimate.', description: `${input.sleepHrs} hours at ${Math.round(input.sleepQuality)}% quality keeps the simulated sleep-debt signal around ${Math.round(state.sleepDebt)}/100.`, systemId: neural <= systemScore(scores, 'muscular') ? 'neural' : 'muscular', priority: 58, tone: 'positive' })
  }

  if (input.water < 1.8) {
    add({ id: 'hydration', title: 'Water intake is a key model factor.', description: `Your ${input.water.toFixed(1)}L input gives a hydration estimate of ${Math.round(state.hydration)}/100, which also feeds the digestive score.`, systemId: 'digestive', priority: input.water < 1.2 ? 92 : 82, tone: 'attention' })
  } else {
    add({ id: 'hydration', title: 'Hydration is supporting your current estimate.', description: `Your ${input.water.toFixed(1)}L water input produces a simulated hydration estimate of ${Math.round(state.hydration)}/100.`, systemId: 'digestive', priority: 53, tone: 'positive' })
  }

  if (input.steps < 5000 && input.workoutMins < 15) {
    add({ id: 'activity', title: 'Movement is the clearest opportunity.', description: `You entered ${Math.round(input.steps).toLocaleString()} steps and ${input.workoutMins} workout minutes. That combination lowers the activity contribution to the respiratory and cardio estimates.`, systemId: respiratory <= cardio ? 'resp' : 'cardio', priority: 84, tone: 'attention' })
  } else {
    add({ id: 'activity', title: 'Movement is contributing to your system scores.', description: `${Math.round(input.steps).toLocaleString()} steps and ${input.workoutMins} workout minutes support the model's activity signal.`, systemId: respiratory <= cardio ? 'resp' : 'cardio', priority: 51, tone: 'positive' })
  }

  if (input.sittingHrs > 9) {
    add({ id: 'sitting', title: 'Long sitting time raises modeled strain.', description: `You entered ${input.sittingHrs} sitting hours. The simulated spine-load signal is ${Math.round(state.spineLoad)}/100 and informs the skeletal score.`, systemId: 'skeletal', priority: input.sittingHrs >= 10 ? 90 : 78, tone: 'attention' })
  } else if (input.sittingHrs <= 6) {
    add({ id: 'sitting', title: 'Your sitting input stays in a lower range.', description: `${input.sittingHrs} sitting hours contributes a spine-load estimate of ${Math.round(state.spineLoad)}/100.`, systemId: 'skeletal', priority: 42, tone: 'positive' })
  }

  if (input.stress >= 65) {
    add({ id: 'stress', title: 'Stress is lifting the simulated load.', description: `Your stress input is ${Math.round(input.stress)}/100; the model's cortisol signal is ${Math.round(state.cortisol)}/100 and contributes to neural and cardio estimates.`, systemId: neural <= cardio ? 'neural' : 'cardio', priority: input.stress >= 80 ? 79 : 68, tone: 'attention' })
  } else if (input.stress <= 35) {
    add({ id: 'stress', title: 'Your stress input is in a lower range.', description: `At ${Math.round(input.stress)}/100, it contributes less to the model's simulated cortisol and cardiac-load signals.`, systemId: neural <= cardio ? 'neural' : 'cardio', priority: 45, tone: 'positive' })
  }

  if (input.junk >= 3) {
    add({ id: 'nutrition', title: 'Food quality is affecting the digestive estimate.', description: `You entered ${input.junk} less-balanced meals. The simulated gut-health signal is ${Math.round(state.gut)}/100.`, systemId: 'digestive', priority: 74, tone: 'attention' })
  } else if (input.junk === 0 && input.protein >= 70) {
    add({ id: 'nutrition', title: 'Your food inputs support a balanced estimate.', description: `You entered no less-balanced meals and ${Math.round(input.protein)}g protein; these values contribute to the digestive estimate.`, systemId: 'digestive', priority: 46, tone: 'positive' })
  }

  if (input.focus < 45) {
    add({ id: 'focus', title: 'Focus is a notable neural input.', description: `Your focus input is ${Math.round(input.focus)}/100, alongside ${input.screenHrs} screen hours and the current sleep estimate.`, systemId: 'neural', priority: 67, tone: 'attention' })
  }

  // Prefer the strongest distinct observations so one system does not dominate the cards.
  const selected: Insight[] = []
  const seenSystems = new Set<SystemId>()
  for (const candidate of candidates.sort((a, b) => b.priority - a.priority)) {
    if (seenSystems.has(candidate.systemId)) continue
    selected.push(candidate)
    seenSystems.add(candidate.systemId)
    if (selected.length === 3) break
  }

  if (selected.length < 3) {
    for (const score of [...scores].sort((a, b) => b.score - a.score)) {
      if (seenSystems.has(score.id)) continue
      selected.push({
        id: 'activity',
        title: `${names[score.id]} is holding steady in this model.`,
        description: `The current ${score.score}/100 estimate reflects the lifestyle inputs above; it is an educational simulation, not a health measurement.`,
        systemId: score.id,
        priority: 20,
        tone: 'balanced',
      })
      seenSystems.add(score.id)
      if (selected.length === 3) break
    }
  }

  return selected
}

/** Backwards-compatible text summary used on DayResult. */
export function getInsights(scores: SystemScore[], input?: LifestyleInput, state?: BodyState): string[] {
  if (input && state) return generateInsights(input, state, scores).map(({ title, description }) => `${title} ${description}`)
  return [...scores].sort((a, b) => a.score - b.score).slice(0, 3).map((score) => `${names[score.id]} has a model score of ${score.score}/100.`)
}
