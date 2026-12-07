type ScoreRow = { system: string; score: number; change?: number }
type MentorContext = Record<string, unknown>

const asObject = (value: unknown): Record<string, unknown> => value && typeof value === 'object' ? value as Record<string, unknown> : {}
const asRows = <T,>(value: unknown): T[] => Array.isArray(value) ? value as T[] : []
const asNumber = (value: unknown, fallback = 0) => typeof value === 'number' && Number.isFinite(value) ? value : fallback
const read = (context: MentorContext, key: string) => asObject(context[key])

function recommendationList(context: MentorContext): string[] {
  const input = read(context, 'currentInputs')
  const habits = read(context, 'currentHabits')
  const suggestions: string[] = []
  if (asNumber(input.sleepHours, asNumber(habits.sleepHours, 8)) < 7) suggestions.push('Sleep is a low input in the current model. Try protecting a consistent wind-down time and compare the result with What-If.')
  if (asNumber(input.waterLitres, 2.5) < 1.8) suggestions.push('Water is below the model’s 1.8 L attention point. Keep water accessible and record what you actually drink; this is a model threshold, not a personal target.')
  if (asNumber(input.steps, 6500) < 5000 && asNumber(input.exerciseMinutes, 20) < 15) suggestions.push('Movement is a clear model opportunity. If it fits your day, add a short, comfortable walk and log the actual steps or minutes.')
  if (asNumber(input.sittingHours, 7) > 9) suggestions.push('Sitting time is high in the current input. Consider a brief movement break during a long sitting period.')
  if (asNumber(input.stress, 35) >= 65) suggestions.push('Stress is a strong input in this run. A small pause or a short breathing break is a practical experiment; the model cannot measure stress directly.')
  if (asNumber(input.lessBalancedMealCount, 0) >= 3) suggestions.push('Several diary entries carry the model’s fried/processed tags. You could add a fruit or vegetable item for variety; individual foods are not labelled universally good or bad.')
  if (asNumber(input.sleepHours, asNumber(habits.sleepHours, 8)) < 6 && asNumber(input.exerciseMinutes, 0) >= 60) suggestions.push('There is a possible tension between the short sleep input and longer exercise duration. The simulation models both recovery and activity; it does not diagnose overtraining.')
  return suggestions.slice(0, 4)
}

function buildPlan(context: MentorContext, days: 7 | 30): string {
  const suggestions = context.currentInputs ? recommendationList(context) : []
  const primary = suggestions[0] ?? 'Choose one routine you want to make more consistent, then record it once each day.'
  if (days === 7) {
    return `**7-day experiment**\nChoose one achievable focus: ${primary}\n\n${Array.from({ length: 7 }, (_, i) => `- [ ] Day ${i + 1}: ${i < 2 ? 'Choose your small goal and record today’s baseline.' : i === 6 ? 'Review your entries and decide what felt sustainable.' : 'Repeat the chosen goal and record what you actually did.'}`).join('\n')}\n\nThis is a habit-tracking plan, not a promise of health or score changes.`
  }
  return `**30-day experiment**\nFocus on: ${primary}\n\n- [ ] **Week 1:** Record your usual pattern and choose one small action.\n- [ ] **Week 2:** Repeat that action on several days that fit your schedule.\n- [ ] **Week 3:** Keep the action or adjust it to make it more achievable.\n- [ ] **Week 4:** Review the activity, food, and habit entries you logged; choose what you want to continue.\n\nUse BODYVERSE scores only to compare the model’s inputs and outputs. This plan does not predict real health outcomes.`
}

export function fallbackMentorReply(question: string, context: MentorContext): string {
  const action = String(context.requestedAction ?? '')
  const lower = question.toLowerCase()
  if (/chest pain|shortness of breath|faint|emergency|suicid|self.?harm/i.test(lower)) return 'I can’t assess urgent or serious symptoms. Please contact local emergency services or a qualified healthcare professional now. BODYVERSE is an educational simulation, not a medical service.'
  if (action === 'plan7' || /7.?day plan|plan for (a )?week/i.test(lower)) return buildPlan(context, 7)
  if (action === 'plan30' || /30.?day plan|plan for (a )?month/i.test(lower)) return buildPlan(context, 30)

  const scores = asRows<ScoreRow>(context.bodySystemScores)
  if (action === 'scores' || /body scores|system scores|understand my body|explain.*scores/i.test(lower)) {
    if (!scores.length) return 'There are no simulation scores available yet. Open the Overview and adjust or reset the lifestyle inputs first.'
    return `**Your current BODYVERSE scores**\n${scores.map((row) => `- **${row.system}:** ${row.score}/100`).join('\n')}\n\nThese are outputs from the current rule-based inputs, not clinical measurements. The Neural estimate uses sleep, stress, focus, and screen time; food inputs feed the nutrition, Muscular, and Digestive parts of this model.`
  }

  const projections = asRows<{ days: number; finalScores: ScoreRow[] }>(context.timeMachineProjections)
  if (action === 'time' || /time machine|projection|project|forecast/i.test(lower)) {
    if (!projections.length) return 'Projection results are not included for this message. Choose “Explain My Time Machine” to calculate the existing 7-, 30-, and 90-day simulations.'
    return `**Existing Time Machine projections**\n${projections.map((projection) => `**${projection.days} days**\n${projection.finalScores.map((row) => `- ${row.system}: ${row.score}/100`).join('\n')}`).join('\n\n')}\n\nEach projection repeats the current model inputs and carries forward simulated state. It is not a forecast of real health.`
  }

  const comparison = read(context, 'whatIfComparison')
  const whatIfScores = asRows<ScoreRow>(comparison.scores)
  if (action === 'whatif' || /what.?if|what happens if|if i increase|if i decrease/i.test(lower)) {
    if (!whatIfScores.length) return 'I can explain an exact comparison when the question names a tracked input and target, such as “What if sleep changes from 5 hours to 8 hours?” I won’t invent a score for an unsupported scenario.'
    return `**What-If comparison from the existing simulation**\n${String(comparison.factor)}: ${comparison.from} → ${comparison.to}\n${whatIfScores.map((row) => `- **${row.system}:** ${row.score}/100 (${row.change && row.change > 0 ? '+' : ''}${row.change ?? 0})`).join('\n')}\n\nThis compares BODYVERSE model outputs for the stated inputs; it does not predict a real-world health change.`
  }

  const changes = asRows<{ system: string; from: number; to: number; change: number }>(context.scoreChanges)
  if (/why|change|changed/i.test(lower) && changes.length) {
    return `**What changed in the model**\n${changes.filter((row) => row.change !== 0).map((row) => `- ${row.system}: ${row.from} → ${row.to} (${row.change > 0 ? '+' : ''}${row.change})`).join('\n') || 'The system scores did not change in the last update.'}\n\nThe score differences reflect the latest input edit and the BODYVERSE rules only. They are not real body measurements.`
  }

  const suggestions = recommendationList(context)
  if (action === 'improve' || /improve|recommend|what should i|analyse|analyze|lifestyle/i.test(lower)) {
    return suggestions.length
      ? `**Current observation**\n${String(context.insights ? asRows(context.insights).join('\n') : 'The current inputs are available in the BODYVERSE simulation.')}\n\n**Practical options to consider**\n${suggestions.map((item) => `- ${item}`).join('\n')}\n\nThe suggestions reflect BODYVERSE model rules, not medical advice.`
      : 'Your current inputs do not trigger a strong attention point in the local rules. Pick one area you want to make more consistent, keep logging what you actually do, and use the Overview to compare model outputs.'
  }

  const nutrition = read(context, 'todayNutrition')
  const totals = read(nutrition, 'totals')
  if (/food|nutrition|protein|carb|fat|fibre|fiber|meal|eat/i.test(lower) && Object.keys(totals).length) {
    return `Your diary totals for today are: protein ${asNumber(totals.proteinGrams).toFixed(1)} g, carbohydrates ${asNumber(totals.carbohydrateGrams).toFixed(1)} g, fat ${asNumber(totals.fatGrams).toFixed(1)} g, fibre ${asNumber(totals.fibreGrams).toFixed(1)} g, and ${asNumber(totals.calories).toFixed(0)} kcal. BODYVERSE connects protein and food-quality context to its Muscular/Digestive estimates and fibre to Digestive. These values are estimates from logged foods and portions.`
  }

  return `I’m the BODYVERSE AI Mentor. I can explain your current scores, analyse your logged lifestyle, compare a supported What-If scenario, or describe the Time Machine projections.\n\n${suggestions.length ? `One current model-based area to consider: ${suggestions[0]}` : context.currentInputs ? 'Your latest simulation snapshot is ready to discuss.' : 'Ask a general question, or choose a quick action if you want me to use your BODYVERSE data.'}\n\nBODYVERSE is an educational simulation, not a diagnostic tool.`
}
