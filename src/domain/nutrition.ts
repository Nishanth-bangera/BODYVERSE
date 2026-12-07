import type { FoodEntry, NutritionSummary, Nutrients } from './types.ts'

export const emptyNutrition = (): NutritionSummary => ({ protein: 0, carbohydrates: 0, fat: 0, calories: 0, fibre: 0, sugar: null, sodiumMg: null, foodCount: 0, foodGroups: {} })

export function summarizeNutrition(entries: FoodEntry[]): NutritionSummary {
  const total = emptyNutrition()
  let sugars = 0, sugarCount = 0, sodium = 0, sodiumCount = 0
  for (const entry of entries) {
    const scale = entry.amountGrams / 100
    total.protein += entry.nutrientsPer100g.protein * scale
    total.carbohydrates += entry.nutrientsPer100g.carbohydrates * scale
    total.fat += entry.nutrientsPer100g.fat * scale
    total.calories += entry.nutrientsPer100g.calories * scale
    total.fibre += entry.nutrientsPer100g.fibre * scale
    if (entry.nutrientsPer100g.sugar !== null) { sugars += entry.nutrientsPer100g.sugar * scale; sugarCount++ }
    if (entry.nutrientsPer100g.sodiumMg !== null) { sodium += entry.nutrientsPer100g.sodiumMg * scale; sodiumCount++ }
    for (const tag of entry.tags) total.foodGroups[tag] = (total.foodGroups[tag] ?? 0) + 1
  }
  total.sugar = sugarCount ? sugars : null
  total.sodiumMg = sodiumCount ? sodium : null
  total.foodCount = entries.length
  return total
}

export function scaleNutrients(nutrients: Nutrients, amountGrams: number): Nutrients {
  const scale = amountGrams / 100
  return { protein: nutrients.protein * scale, carbohydrates: nutrients.carbohydrates * scale, fat: nutrients.fat * scale, calories: nutrients.calories * scale, fibre: nutrients.fibre * scale, sugar: nutrients.sugar === null ? null : nutrients.sugar * scale, sodiumMg: nutrients.sodiumMg === null ? null : nutrients.sodiumMg * scale }
}
