export type GenderOption = 'female' | 'male' | 'non-binary' | 'self-describe' | 'prefer-not-to-say'
export interface PersonalProfile {
  age: number | null
  heightCm: number | null
  weightKg: number | null
  gender: GenderOption | null
}

export type ExerciseType = 'walking' | 'running' | 'gym' | 'cycling' | 'swimming' | 'yoga' | 'other'
export type ExerciseIntensity = 'low' | 'moderate' | 'high'
export interface PhysicalActivity {
  id: string
  date: string
  steps: number
  exerciseType: ExerciseType | null
  durationMinutes: number
  sittingHours: number
  frequencyPerWeek: number
  intensity: ExerciseIntensity
}

export type Meal = 'breakfast' | 'lunch' | 'evening-snacks' | 'dinner'
export type FoodUnit = 'g' | 'ml' | 'piece' | 'cup' | 'serving'
export interface Nutrients {
  protein: number
  carbohydrates: number
  fat: number
  calories: number
  fibre: number
  sugar: number | null
  sodiumMg: number | null
}
export type FoodTag = 'fruit' | 'vegetable' | 'protein' | 'wholegrain' | 'high-sugar' | 'high-sodium' | 'fried' | 'processed'
export interface FoodRecord {
  id: string
  name: string
  aliases: string[]
  category: 'grain' | 'pulse' | 'dairy' | 'protein' | 'fruit' | 'vegetable' | 'snack' | 'drink' | 'other'
  nutrientsPer100g: Nutrients | null
  servingLabel: string
  servingGrams: number
  unit: FoodUnit
  tags: FoodTag[]
  source: string
}
export interface FoodEntry {
  id: string
  date: string
  meal: Meal
  foodId: string | null
  name: string
  quantity: number
  unit: FoodUnit
  amountGrams: number
  nutrientsPer100g: Nutrients
  tags: FoodTag[]
  source: string
}
export interface NutritionSummary extends Nutrients {
  foodCount: number
  foodGroups: Record<string, number>
}
export interface NutritionTargets {
  protein: number | null
  carbohydrates: number | null
  fat: number | null
  calories: number | null
  fibre: number | null
}

export type DisclosureFrequency = 'never' | 'occasionally' | 'frequently' | 'prefer-not-to-say'
export interface LifestyleHabits {
  sleepHours: number
  sleepQuality: number
  stress: number
  screenHours: number
  smoking: DisclosureFrequency
  alcohol: DisclosureFrequency
  lateNightEating: boolean
  sugaryDrinksPerDay: number
}

export interface UserDataState {
  profile: PersonalProfile
  activityEntries: PhysicalActivity[]
  foodEntries: FoodEntry[]
  habits: LifestyleHabits
  nutritionTargets: NutritionTargets
}
