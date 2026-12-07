import { compareWhatIf, projectDays } from '../engine/project.ts'
import { INITIAL_BODY_STATE } from '../engine/rules.ts'
import type { LifestyleInput, SystemId } from '../engine/types.ts'
import { summarizeNutrition } from '../domain/nutrition.ts'
import { localDateString } from '../domain/date.ts'
import { useBodyStore } from '../store/useBodyStore.ts'

const systemNames: Record<SystemId, string> = { neural: 'Neural', cardio: 'Cardio', resp: 'Respiratory', muscular: 'Muscular', skeletal: 'Skeletal', digestive: 'Digestive' }

function getWhatIf(question: string, input: LifestyleInput) {
  const lower = question.toLowerCase()
  const factorMap: Array<[RegExp, keyof LifestyleInput]> = [
    [/sleep/i, 'sleepHrs'], [/steps|walking/i, 'steps'], [/water|hydration/i, 'water'], [/stress/i, 'stress'], [/screen/i, 'screenHrs'], [/workout|exercise duration/i, 'workoutMins'], [/protein/i, 'protein'], [/carbohydrate|\bcarbs\b/i, 'carbs'],
  ]
  if (!/what.?if|what happens|if i|if my|increase|decrease|change|explore what/i.test(lower)) return undefined
  const selected = factorMap.find(([pattern]) => pattern.test(lower))
  if (!selected) return undefined
  const [, factor] = selected
  const pair = lower.match(/from\s+(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h|steps?|lit(?:er|re)s?|l|minutes?|mins?|%|g)?\s+(?:to|->)\s+(\d+(?:\.\d+)?)/i)
  const byAmount = lower.match(/\bby\s+(\d+(?:\.\d+)?)/i)?.[1]
  const number = pair?.[2] ?? (byAmount ? undefined : lower.match(/(?:to|at|of)\s+(\d+(?:\.\d+)?)/i)?.[1])
  let target = number ? Number(number) : Number(input[factor])
  if (byAmount) target += lower.includes('decrease') || lower.includes('less') ? -Number(byAmount) : Number(byAmount)
  if (!number && !byAmount && (lower.includes('increase') || lower.includes('more'))) target += factor === 'sleepHrs' || factor === 'water' ? 0.5 : 500
  if (!number && !byAmount && (lower.includes('decrease') || lower.includes('less'))) target -= factor === 'sleepHrs' || factor === 'water' ? 0.5 : 500
  if (!Number.isFinite(target)) return undefined
  const bounds: Partial<Record<keyof LifestyleInput, [number, number]>> = { sleepHrs: [0, 12], steps: [0, 20000], water: [0, 5], stress: [0, 100], screenHrs: [0, 16], workoutMins: [0, 180], protein: [0, 200], carbs: [0, 500] }
  const [min, max] = bounds[factor] ?? [0, 100]
  target = Math.min(max, Math.max(min, target))
  const baseline = { ...input }
  if (pair) Object.assign(baseline, { [factor]: Number(pair[1]) })
  const comparison = compareWhatIf(baseline, factor, target, INITIAL_BODY_STATE)
  return {
    factor,
    from: comparison.before.input[factor],
    to: target,
    scores: comparison.after.scores.map((score) => ({ system: systemNames[score.id], score: score.score, change: comparison.delta[score.id] })),
  }
}

export function buildMentorContext(question: string, quickAction?: string) {
  const state = useBodyStore.getState()
  const result = state.result
  const context: Record<string, unknown> = {
    source: 'BODYVERSE rule-based educational simulation',
  }
  const personalized = Boolean(quickAction) || /\bmy\b|\bmine\b|score|simulation|body system|lifestyle|what.?if|projection|time machine|nutrition|protein|carbohydrate|\bcarbs\b|fibre|fiber|food diary|profile|bmi|sleep|stress|hydration|exercise|activity|steps|sitting|screen/i.test(question)
  const broadSnapshot = ['analyse', 'scores', 'improve', 'plan7', 'plan30', 'time', 'whatif'].includes(quickAction ?? '') || /analyse|analyze|lifestyle|all.*scores|why.*score|score.*change|recommend|what should i improve|(?:7|30)[ -]?day plan|create.*plan/i.test(question)
  if (personalized) {
    const availableInputs: Record<string, number | null> = {
      sleepHours: result.input.sleepHrs,
      sleepQuality: result.input.sleepQuality,
      waterLitres: result.input.water,
      steps: result.input.steps,
      exerciseMinutes: result.input.workoutMins,
      sittingHours: result.input.sittingHrs,
      screenHours: result.input.screenHrs,
      stress: result.input.stress,
      proteinGrams: result.input.protein,
      carbohydrateGrams: result.input.carbs,
      fibreGrams: result.input.fibre ?? null,
      lessBalancedMealCount: result.input.junk,
    }
    const selectedFields = new Set<string>()
    if (broadSnapshot) Object.keys(availableInputs).forEach((key) => selectedFields.add(key))
    else {
      if (/sleep/i.test(question)) ['sleepHours','sleepQuality','stress'].forEach((key) => selectedFields.add(key))
      if (/water|hydration/i.test(question)) selectedFields.add('waterLitres')
      if (/steps|walking|exercise|activity|sitting/i.test(question)) ['steps','exerciseMinutes','sittingHours'].forEach((key) => selectedFields.add(key))
      if (/screen/i.test(question)) ['screenHours','sleepHours','stress'].forEach((key) => selectedFields.add(key))
      if (/stress/i.test(question)) ['stress','sleepHours','sleepQuality'].forEach((key) => selectedFields.add(key))
      if (/nutrition|food|protein|carbohydrate|\bcarbs\b|fibre|fiber|meal|eat/i.test(question)) ['proteinGrams','carbohydrateGrams','fibreGrams','lessBalancedMealCount'].forEach((key) => selectedFields.add(key))
    }
    if (selectedFields.size) context.currentInputs = Object.fromEntries([...selectedFields].map((key) => [key, availableInputs[key]]))
    const relevantSystems = new Set<SystemId>()
    if (broadSnapshot || /score|body system|simulation/i.test(question)) result.scores.forEach((score) => relevantSystems.add(score.id))
    else {
      if (/sleep|screen|stress/i.test(question)) relevantSystems.add('neural')
      if (/water|hydration|nutrition|food|protein|carbohydrate|\bcarbs\b|fibre|fiber/i.test(question)) { relevantSystems.add('muscular'); relevantSystems.add('digestive') }
      if (/steps|walking|exercise|activity|sitting/i.test(question)) ['cardio','resp','muscular','skeletal'].forEach((id) => relevantSystems.add(id as SystemId))
    }
    if (relevantSystems.size) context.bodySystemScores = result.scores.filter((score) => relevantSystems.has(score.id)).map((score) => ({ system: systemNames[score.id], score: score.score }))
    if (broadSnapshot) context.insights = result.insights.slice(0, 3)
  }

  const nutritionIntent = /food|nutrition|protein|carb|fat|fibre|fiber|meal|eat/i.test(question) || ['analyse','improve','plan7','plan30'].includes(quickAction ?? '') || broadSnapshot && /plan/i.test(question)
  if (nutritionIntent) {
    const todayEntries = state.foodEntries.filter((entry) => entry.date === localDateString())
    const totals = summarizeNutrition(todayEntries)
    context.todayNutrition = {
      entries: todayEntries.slice(-12).map(({ name, meal, quantity, unit }) => ({ name, meal, quantity, unit })),
      totals: { proteinGrams: totals.protein, carbohydrateGrams: totals.carbohydrates, fatGrams: totals.fat, calories: totals.calories, fibreGrams: totals.fibre, sugarGrams: totals.sugar, sodiumMg: totals.sodiumMg },
      userSelectedTargets: state.nutritionTargets,
    }
  }

  if (/profile|bmi|height|weight|age/i.test(question)) {
    const { age, heightCm, weightKg } = state.profile
    const bmi = heightCm && weightKg ? Number((weightKg / ((heightCm / 100) ** 2)).toFixed(2)) : null
    context.profileMeasurements = { age, heightCm, weightKg, bmi, note: age !== null && age < 18 ? 'Adult BMI categories are not applied under age 18.' : 'BMI is a basic measurement, not a diagnosis.' }
  }

  if (/activity|exercise|walking|steps|sitting/i.test(question) || ['analyse','improve','plan7','plan30'].includes(quickAction ?? '')) {
    context.latestActivityEntry = state.activityEntries.at(-1) ?? null
  }

  if (/habit|sleep|stress|screen|smok|alcohol|late.?night|sugary/i.test(question) || ['analyse','improve','plan7','plan30'].includes(quickAction ?? '')) {
    context.currentHabits = state.habits
  }

  if (/why.*(score|change)|score.*change|changed/i.test(question) && state.previousResult) {
    context.previousScores = state.previousResult.scores.map((score) => ({ system: systemNames[score.id], score: score.score }))
    context.scoreChanges = result.scores.map((score) => ({ system: systemNames[score.id], from: state.previousResult?.scores.find((previous) => previous.id === score.id)?.score, to: score.score, change: score.score - (state.previousResult?.scores.find((previous) => previous.id === score.id)?.score ?? score.score) }))
  }

  if (quickAction === 'whatif' || /what.?if|what happens if|if i increase|if i decrease/i.test(question)) {
    let comparison = getWhatIf(question, result.input)
    if (!comparison && quickAction === 'whatif') {
      const currentSleep = result.input.sleepHrs
      const targetSleep = currentSleep >= 12 ? currentSleep - 0.5 : currentSleep + 0.5
      const modeled = compareWhatIf(result.input, 'sleepHrs', targetSleep, INITIAL_BODY_STATE)
      comparison = { factor: 'sleepHrs', from: currentSleep, to: targetSleep, scores: modeled.after.scores.map((score) => ({ system: systemNames[score.id], score: score.score, change: modeled.delta[score.id] })) }
    }
    if (comparison) context.whatIfComparison = comparison
    else context.whatIfNote = 'No specific supported input change was identified. Do not invent a comparison; ask which tracked input and value the user wants to compare.'
  }

  if (quickAction === 'time' || /time machine|projection|project|forecast/i.test(question)) {
    context.timeMachineProjections = [7, 30, 90].map((days) => ({ days, finalScores: (projectDays(result.input, days, result.state).at(-1)?.scores ?? []).map((score) => ({ system: systemNames[score.id], score: score.score })) }))
  }

  if (quickAction) context.requestedAction = quickAction
  return context
}
