import type { BodyState, CauseLink, LifestyleInput, SystemId } from './types.ts'

export const clamp = (value: number, min = 0, max = 100): number =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : min))

export const INITIAL_BODY_STATE: BodyState = {
  sleepDebt: 24,
  cortisol: 28,
  energy: 62,
  hydration: 62,
  muscleFatigue: 22,
  cardiacLoad: 24,
  spineLoad: 22,
  focus: 62,
  gut: 66,
}

export interface RuleEvaluation {
  state: BodyState
  activity: number
  recovery: number
  nutrition: number
  causes: Record<SystemId, CauseLink[]>
}

const blend = (previous: number, today: number, todayWeight = 0.35) =>
  clamp(previous * (1 - todayWeight) + today * todayWeight)

/** Convert today's habits into transparent, illustrative model signals. */
export function evaluateRules(previous: BodyState, input: LifestyleInput): RuleEvaluation {
  const sleepDeficit = clamp((8 - input.sleepHrs) * 14 + (70 - input.sleepQuality) * 0.25)
  const frequencyFactor = 0.75 + clamp(input.exerciseFrequency ?? 3, 0, 7) / 28
  const intensityFactor = 0.85 + clamp(input.exerciseIntensity ?? 1, 0, 2) * 0.075
  const activity = clamp(input.steps / 100 + input.workoutMins * 0.55 * frequencyFactor * intensityFactor)
  const recovery = clamp(input.sleepHrs * 10 + input.sleepQuality * 0.25 - input.stress * 0.15)
  const hydration = clamp((input.water / 2.5) * 100)
  // Bounded educational signal: carbs and fats are not penalized; protein/fibre
  // only contribute within capped ranges, and tagged less-balanced meals matter.
  const nutrition = clamp(70 + Math.min(input.protein, 100) * 0.12 + Math.min(input.fibre ?? 0, 30) * 0.45 - input.junk * 8)
  const inactivity = clamp(100 - activity)
  const stressLoad = clamp(input.stress)

  const state: BodyState = {
    sleepDebt: blend(previous.sleepDebt, sleepDeficit, 0.4),
    cortisol: blend(previous.cortisol, clamp(stressLoad + (input.smokingFrequency ?? 0) * 5 + (input.alcoholFrequency ?? 0) * 3), 0.4),
    energy: blend(previous.energy, clamp(recovery * 0.58 + activity * 0.42)),
    hydration: blend(previous.hydration, hydration),
    muscleFatigue: blend(previous.muscleFatigue, clamp(input.workoutMins * 0.55 + sleepDeficit * 0.3 - hydration * 0.15)),
    cardiacLoad: blend(previous.cardiacLoad, clamp(stressLoad * 0.48 + inactivity * 0.34 + input.sittingHrs * 2.2)),
    spineLoad: blend(previous.spineLoad, clamp(input.sittingHrs * 8 + Math.max(0, 6000 - input.steps) / 120)),
    focus: blend(previous.focus, clamp(input.focus * 0.48 + recovery * 0.32 + (100 - input.screenHrs * 5) * 0.2)),
    gut: blend(previous.gut, clamp(nutrition * 0.58 + hydration * 0.32 + Math.min(input.fibre ?? 0, 30) * 0.33 - (input.lateNightEating ?? 0) * 4)),
  }

  const sleepImpact: CauseLink['impact'] = input.sleepHrs < 7 || input.sleepQuality < 60 ? 'strain' : 'support'
  const movementImpact: CauseLink['impact'] = activity < 45 ? 'strain' : 'support'
  const hydrationImpact: CauseLink['impact'] = hydration < 65 ? 'strain' : 'support'
  const sittingImpact: CauseLink['impact'] = input.sittingHrs > 8 ? 'strain' : 'support'
  const stressImpact: CauseLink['impact'] = input.stress > 55 ? 'strain' : 'support'
  const foodImpact: CauseLink['impact'] = nutrition < 65 ? 'strain' : 'support'
  const sleepText = sleepImpact === 'strain'
    ? `${input.sleepHrs} hours of sleep with ${Math.round(input.sleepQuality)}% quality raises the model's sleep-debt signal and lowers its recovery estimate.`
    : `${input.sleepHrs} hours of sleep with ${Math.round(input.sleepQuality)}% quality supports the model's recovery estimate.`
  const activityText = movementImpact === 'strain'
    ? `${Math.round(input.steps).toLocaleString()} steps and ${input.workoutMins} workout minutes leave the model's activity signal low.`
    : `${Math.round(input.steps).toLocaleString()} steps and ${input.workoutMins} workout minutes support the model's activity signal.`
  const exerciseLink: Record<string, string> = { walking: 'walking links to the Cardio and Muscular model sections', running: 'running links to Cardio, Respiratory, and Muscular model sections', gym: 'gym links to Muscular and Skeletal model sections', cycling: 'cycling links to Cardio and Muscular model sections', swimming: 'swimming is included as general activity context', yoga: 'yoga links to Muscular and mobility-related context', other: 'this is included as general activity context' }
  const exerciseText = input.exerciseType ? `${exerciseLink[input.exerciseType] ?? exerciseLink.other}; the model uses duration, frequency, and intensity for its bounded activity signal.` : 'Exercise type is not selected; duration and steps inform the activity signal.'
  const causes: Record<SystemId, CauseLink[]> = {
    neural: [
      { from: 'sleepHrs', to: 'sleepDebt', weight: 0.9, text: sleepText, impact: sleepImpact },
      { from: 'stress', to: 'cortisol', weight: 0.78, text: stressImpact === 'strain' ? `Stress at ${Math.round(input.stress)}/100 raises the simulated stress-load signal.` : `Stress at ${Math.round(input.stress)}/100 stays within the model's lower stress range.`, impact: stressImpact },
      { from: 'smokingFrequency', to: 'cortisol', weight: 0.32, text: `Smoking disclosure category ${input.smokingFrequency ?? 0} contributes only a coarse, bounded stress-context signal in this educational model.`, impact: 'context' },
      { from: 'screenHrs', to: 'focus', weight: 0.52, text: `${input.screenHrs} hours of screen time contribute to the model's focus estimate.`, impact: input.screenHrs > 9 ? 'strain' : 'context' },
    ],
    cardio: [
      { from: 'steps', to: 'cardiacLoad', weight: 0.8, text: `${activityText} ${exerciseText}`, impact: movementImpact },
      { from: 'stress', to: 'cortisol', weight: 0.74, text: stressImpact === 'strain' ? `Stress at ${Math.round(input.stress)}/100 adds to the simulated cardiac-load estimate.` : `Stress at ${Math.round(input.stress)}/100 contributes a relatively low simulated load.`, impact: stressImpact },
      { from: 'sittingHrs', to: 'cardiacLoad', weight: 0.48, text: `${input.sittingHrs} sitting hours ${sittingImpact === 'strain' ? 'raise' : 'inform'} the model's daily-load estimate.`, impact: sittingImpact },
    ],
    resp: [
      { from: 'steps', to: 'energy', weight: 0.72, text: `${activityText} ${exerciseText}`, impact: movementImpact },
      { from: 'workoutMins', to: 'energy', weight: 0.66, text: `${input.workoutMins} workout minutes ${input.workoutMins < 15 ? 'add little to' : 'support'} the model's activity-based estimate. ${exerciseText}`, impact: input.workoutMins < 15 ? 'strain' : 'support' },
    ],
    muscular: [
      { from: 'workoutMins', to: 'muscleFatigue', weight: 0.72, text: `${input.workoutMins} workout minutes shape the model's activity and fatigue balance. ${exerciseText}`, impact: movementImpact },
      { from: 'protein', to: 'energy', weight: 0.52, text: `${Math.round(input.protein)}g protein is included in the model's nutrition estimate.`, impact: input.protein < 50 ? 'strain' : 'context' },
      { from: 'sleepHrs', to: 'sleepDebt', weight: 0.64, text: sleepText, impact: sleepImpact },
    ],
    skeletal: [
      { from: 'sittingHrs', to: 'spineLoad', weight: 0.86, text: `${input.sittingHrs} sitting hours ${sittingImpact === 'strain' ? 'raise' : 'inform'} the simulated posture-strain signal.`, impact: sittingImpact },
      { from: 'steps', to: 'spineLoad', weight: 0.58, text: activityText, impact: movementImpact },
    ],
    digestive: [
      { from: 'junk', to: 'gut', weight: 0.82, text: `${input.junk} less-balanced meals ${foodImpact === 'strain' ? 'lower' : 'inform'} the model's food-quality estimate.`, impact: foodImpact },
      { from: 'water', to: 'hydration', weight: 0.72, text: `${input.water.toFixed(1)}L water ${hydrationImpact === 'strain' ? 'lowers' : 'supports'} the model's hydration estimate.`, impact: hydrationImpact },
      { from: 'protein', to: 'gut', weight: 0.38, text: `Nutrition inputs, including ${Math.round(input.protein)}g protein and ${Math.round(input.fibre ?? 0)}g fibre, shape bounded model context; fibre contributes to the digestive estimate.`, impact: 'context' },
      { from: 'sugaryDrinks', to: 'gut', weight: 0.28, text: `${input.sugaryDrinks ?? 0} self-reported sugary drinks are shown as food context; no added-sugar value is inferred.`, impact: 'context' },
    ],
  }

  return { state, activity, recovery, nutrition, causes }
}
