import { create } from 'zustand'
import { lifestyleBounds } from '../components/InputPanel/sliderConfig.ts'
import { INITIAL_BODY_STATE } from '../engine/rules.ts'
import { unhealthyPersona } from '../engine/personas.ts'
import { simulateDay } from '../engine/simulate.ts'
import type { DayResult, LifestyleInput, SystemId } from '../engine/types.ts'
import type { FoodEntry, LifestyleHabits, NutritionTargets, PersonalProfile, PhysicalActivity } from '../domain/types.ts'
import { summarizeNutrition } from '../domain/nutrition.ts'
import { localDateString } from '../domain/date.ts'

export const DEFAULT_INPUT = { sleepHrs: 7.5, sleepQuality: 75, protein: 90, carbs: 220, junk: 1, water: 2.2, steps: 6500, workoutMins: 20, sittingHrs: 7, screenHrs: 6, stress: 35, focus: 70 } satisfies LifestyleInput
const today = () => localDateString()
const emptyProfile: PersonalProfile = { age: null, heightCm: null, weightKg: null, gender: null }
const emptyHabits: LifestyleHabits = { sleepHours: 7.5, sleepQuality: 75, stress: 35, screenHours: 6, smoking: 'prefer-not-to-say', alcohol: 'prefer-not-to-say', lateNightEating: false, sugaryDrinksPerDay: 0 }
const emptyTargets: NutritionTargets = { protein: null, carbohydrates: null, fat: null, calories: null, fibre: null }
const STORAGE_KEY = 'bodyverse-user-data-v1'

function loadSaved() {
  if (typeof window === 'undefined') return {}
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, unknown>
    return data && typeof data === 'object' ? data : {}
  } catch { return {} }
}
const saved = loadSaved()
const safeProfile = (saved.profile && typeof saved.profile === 'object' ? saved.profile : emptyProfile) as PersonalProfile
const safeHabits = (saved.habits && typeof saved.habits === 'object' ? saved.habits : emptyHabits) as LifestyleHabits
const safeArray = <T,>(value: unknown): T[] => Array.isArray(value) ? value.filter((row) => row && typeof row === 'object') as T[] : []
const validNumber = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
const validHabits = (value: unknown): LifestyleHabits => {
  const h = value && typeof value === 'object' ? value as Partial<LifestyleHabits> : {}
  return { sleepHours: validNumber(h.sleepHours,0,24)?h.sleepHours:emptyHabits.sleepHours, sleepQuality:validNumber(h.sleepQuality,0,100)?h.sleepQuality:emptyHabits.sleepQuality, stress:validNumber(h.stress,0,100)?h.stress:emptyHabits.stress, screenHours:validNumber(h.screenHours,0,24)?h.screenHours:emptyHabits.screenHours, smoking:['never','occasionally','frequently','prefer-not-to-say'].includes(h.smoking as string)?h.smoking!:emptyHabits.smoking, alcohol:['never','occasionally','frequently','prefer-not-to-say'].includes(h.alcohol as string)?h.alcohol!:emptyHabits.alcohol, lateNightEating:typeof h.lateNightEating==='boolean'?h.lateNightEating:false, sugaryDrinksPerDay:validNumber(h.sugaryDrinksPerDay,0,20)?h.sugaryDrinksPerDay:0 }
}
const validNutrients = (value: unknown): value is FoodEntry['nutrientsPer100g'] => {
  if (!value || typeof value !== 'object') return false
  const n = value as Record<string, unknown>
  return ['protein','carbohydrates','fat','calories','fibre'].every(k=>typeof n[k]==='number'&&Number.isFinite(n[k])&&(n[k] as number)>=0) && (n.sugar===null||typeof n.sugar==='number') && (n.sodiumMg===null||typeof n.sodiumMg==='number')
}
const storedTargets = (saved.nutritionTargets && typeof saved.nutritionTargets === 'object' ? saved.nutritionTargets : emptyTargets) as Partial<NutritionTargets>
const safeTargets: NutritionTargets = Object.fromEntries((Object.keys(emptyTargets) as (keyof NutritionTargets)[]).map(key=>[key,validNumber(storedTargets[key],0,100000)?storedTargets[key]:null])) as unknown as NutritionTargets
const storedSystem = saved.selectedSystem
const safeSystem: SystemId | null = ['neural','cardio','resp','muscular','skeletal','digestive'].includes(storedSystem as string) ? storedSystem as SystemId : 'neural'
const initialInput = sanitizeLifestyleInput(saved.input && typeof saved.input === 'object' ? saved.input as Partial<LifestyleInput> : {}, DEFAULT_INPUT).input
const initialFoodEntries = safeArray<FoodEntry>(saved.foodEntries).filter(e=>typeof e.id==='string'&&typeof e.date==='string'&&typeof e.name==='string'&&validNumber(e.amountGrams,0,100000)&&validNutrients(e.nutrientsPer100g)&&Array.isArray(e.tags))
const initialActivities = safeArray<PhysicalActivity>(saved.activityEntries).filter(a=>typeof a.id==='string'&&typeof a.date==='string'&&validNumber(a.steps,0,100000)&&validNumber(a.durationMinutes,0,600)&&validNumber(a.sittingHours,0,24)&&validNumber(a.frequencyPerWeek,0,7)&&['low','moderate','high'].includes(a.intensity))
const initialHabitHistory = safeArray<{date:string;habits:LifestyleHabits}>(saved.habitHistory).filter(e=>typeof e.date==='string').map(e=>({...e,habits:validHabits(e.habits)}))
const normalizedProfile: PersonalProfile = { age:validNumber(safeProfile.age,1,120)?safeProfile.age:null,heightCm:validNumber(safeProfile.heightCm,40,250)?safeProfile.heightCm:null,weightKg:validNumber(safeProfile.weightKg,2,400)?safeProfile.weightKg:null,gender:['female','male','non-binary','self-describe','prefer-not-to-say'].includes(safeProfile.gender as string)?safeProfile.gender:null }
const normalizedHabits = validHabits(safeHabits)
const initialActivity = initialActivities.find((entry) => entry.date === today())
const initialNutrition = summarizeNutrition(initialFoodEntries.filter((entry) => entry.date === today()))
const initialRun = simulateDay(INITIAL_BODY_STATE, { ...initialInput, ...(initialActivity ? { steps: initialActivity.steps, workoutMins: initialActivity.durationMinutes, sittingHrs: initialActivity.sittingHours, exerciseFrequency: initialActivity.frequencyPerWeek, exerciseIntensity: ({ low: 0, moderate: 1, high: 2 } as const)[initialActivity.intensity], exerciseType: initialActivity.exerciseType ?? undefined } : {}), ...(initialNutrition.foodCount ? { protein: initialNutrition.protein, carbs: initialNutrition.carbohydrates, fat: initialNutrition.fat, fibre: initialNutrition.fibre, junk: Math.min(5, initialFoodEntries.filter(entry=>entry.date===today()&&(entry.tags.includes('fried')||entry.tags.includes('processed'))).length) } : {}), sleepHrs: normalizedHabits.sleepHours, sleepQuality: normalizedHabits.sleepQuality, stress: normalizedHabits.stress, screenHrs: normalizedHabits.screenHours, smokingFrequency: ({never:0,occasionally:1,frequently:2,'prefer-not-to-say':0} as const)[normalizedHabits.smoking], alcoholFrequency: ({never:0,occasionally:1,frequently:2,'prefer-not-to-say':0} as const)[normalizedHabits.alcohol], lateNightEating: Number(normalizedHabits.lateNightEating), sugaryDrinks: normalizedHabits.sugaryDrinksPerDay })

export function sanitizeLifestyleInput(updates: Partial<LifestyleInput>, base: LifestyleInput = DEFAULT_INPUT): { input: LifestyleInput; warning: string | null } {
  const next: Record<keyof typeof DEFAULT_INPUT, number> = { ...base }
  let warning: string | null = null
  for (const key of Object.keys(DEFAULT_INPUT) as (keyof typeof DEFAULT_INPUT)[]) {
    const raw = (key in updates ? updates[key] : base[key]) as number
    const bounds = lifestyleBounds[key]
    if (typeof raw !== 'number' || !Number.isFinite(raw)) { next[key] = DEFAULT_INPUT[key] as number; warning = 'Missing or invalid lifestyle values were reset to safe defaults.' }
    else if (raw < bounds.min || raw > bounds.max) { next[key] = Math.min(bounds.max, Math.max(bounds.min, raw)); warning = 'Out-of-range lifestyle values were adjusted to valid model limits.' }
    else next[key] = raw
  }
  return { input: next as unknown as LifestyleInput, warning }
}

function mergedInput(state: Pick<BodyStore, 'input' | 'activityEntries' | 'foodEntries' | 'habits'>): LifestyleInput {
  const activity = state.activityEntries.find((entry) => entry.date === today())
  const foods = state.foodEntries.filter((entry) => entry.date === today())
  const nutrition = summarizeNutrition(foods)
  const frequency = { never: 0, occasionally: 1, frequently: 2, 'prefer-not-to-say': 0 } as const
  return {
    ...state.input,
    sleepHrs: state.habits.sleepHours, sleepQuality: state.habits.sleepQuality, stress: state.habits.stress, screenHrs: state.habits.screenHours,
    ...(activity ? { steps: activity.steps, workoutMins: activity.durationMinutes, sittingHrs: activity.sittingHours, exerciseFrequency: activity.frequencyPerWeek, exerciseIntensity: ({ low: 0, moderate: 1, high: 2 } as const)[activity.intensity], exerciseType: activity.exerciseType ?? undefined } : {}),
    ...(nutrition.foodCount ? { protein: nutrition.protein, carbs: nutrition.carbohydrates, fat: foods.reduce((sum, entry) => sum + entry.nutrientsPer100g.fat * entry.amountGrams / 100, 0), fibre: nutrition.fibre, junk: Math.min(5, foods.filter((entry) => entry.tags.includes('fried') || entry.tags.includes('processed')).length) } : {}),
    smokingFrequency: frequency[state.habits.smoking], alcoholFrequency: frequency[state.habits.alcohol], lateNightEating: Number(state.habits.lateNightEating), sugaryDrinks: state.habits.sugaryDrinksPerDay,
  }
}

interface BodyStore {
  input: LifestyleInput; result: DayResult; previousResult: DayResult | null; visualizationPreview: DayResult | null; visualizationLabel: string | null; selectedSystem: SystemId | null; profileName: string; simulationError: string | null; inputWarning: string | null
  profile: PersonalProfile; activityEntries: PhysicalActivity[]; foodEntries: FoodEntry[]; habits: LifestyleHabits; habitHistory: {date:string;habits:LifestyleHabits}[]; nutritionTargets: NutritionTargets
  setInput: (updates: Partial<LifestyleInput>) => void; loadDemoPersona: () => void; resetInputs: () => void; selectSystem: (id: SystemId | null) => void; dismissWarning: () => void; setVisualizationPreview: (result: DayResult | null, label?: string | null) => void
  setProfile: (profile: PersonalProfile) => void; saveActivity: (activity: PhysicalActivity) => void; addFood: (entry: FoodEntry) => void; updateFood: (entry: FoodEntry) => void; deleteFood: (id: string) => void; setHabits: (habits: LifestyleHabits, date?: string) => void; setNutritionTargets: (targets: NutritionTargets) => void; clearUserData: () => void
}
function persist(state: BodyStore) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ profile: state.profile, activityEntries: state.activityEntries, foodEntries: state.foodEntries, habits: state.habits, habitHistory: state.habitHistory, nutritionTargets: state.nutritionTargets, input: state.input, selectedSystem: state.selectedSystem })) } catch { /* Storage can be unavailable or full; app remains usable in memory. */ } }
function refresh(state: BodyStore, updates: Partial<BodyStore>): Partial<BodyStore> {
  const next = { ...state, ...updates }
  const result = simulateDay(INITIAL_BODY_STATE, mergedInput(next))
  const patch = { ...updates, previousResult: state.result, result, visualizationPreview: null, visualizationLabel: null }
  persist({ ...next, ...patch })
  return patch
}

export const useBodyStore = create<BodyStore>((set) => ({
  input: initialInput, result: initialRun, previousResult: null, visualizationPreview: null, visualizationLabel: null, selectedSystem: safeSystem, profileName: 'Balanced starting point', simulationError: null, inputWarning: null,
  profile: normalizedProfile, activityEntries: initialActivities, foodEntries: initialFoodEntries, habits: normalizedHabits, habitHistory: initialHabitHistory, nutritionTargets: safeTargets,
  setInput: (updates) => set((state) => {
    const { input, warning } = sanitizeLifestyleInput(updates, state.input)
    const current = state.activityEntries.find((entry) => entry.date === today())
    const hasActivityEdit = ['steps','workoutMins','sittingHrs'].some((key) => key in updates)
    const activityEntries = current && hasActivityEdit ? state.activityEntries.map((entry) => entry.date !== today() ? entry : { ...entry, steps: input.steps, durationMinutes: input.workoutMins, sittingHours: input.sittingHrs }) : state.activityEntries
    const habits = { ...state.habits, ...(updates.sleepHrs !== undefined ? { sleepHours: input.sleepHrs } : {}), ...(updates.sleepQuality !== undefined ? { sleepQuality: input.sleepQuality } : {}), ...(updates.stress !== undefined ? { stress: input.stress } : {}), ...(updates.screenHrs !== undefined ? { screenHours: input.screenHrs } : {}) }
    return { ...refresh(state, { input, activityEntries, habits, profileName: 'Custom lifestyle' }), inputWarning: warning }
  }),
  loadDemoPersona: () => set((state) => { const { input } = sanitizeLifestyleInput(unhealthyPersona, DEFAULT_INPUT); return refresh(state, { input, profileName: 'Rahul - sleep-deprived student' }) }),
  resetInputs: () => set((state) => refresh(state, { input: DEFAULT_INPUT, profileName: 'Balanced starting point' })),
  selectSystem: (selectedSystem) => set((state) => { const patch={selectedSystem};persist({...state,...patch});return patch }), dismissWarning: () => set({ inputWarning: null }), setVisualizationPreview: (visualizationPreview, visualizationLabel = null) => set({ visualizationPreview, visualizationLabel }),
  setProfile: (profile) => set((state) => refresh(state, { profile })),
  saveActivity: (activity) => set((state) => refresh(state, { activityEntries: [...state.activityEntries.filter((entry) => entry.date !== activity.date), activity].sort((a, b) => a.date.localeCompare(b.date)) })),
  addFood: (entry) => set((state) => refresh(state, { foodEntries: [...state.foodEntries, entry] })),
  updateFood: (entry) => set((state) => refresh(state, { foodEntries: state.foodEntries.map((item) => item.id === entry.id ? entry : item) })),
  deleteFood: (id) => set((state) => refresh(state, { foodEntries: state.foodEntries.filter((item) => item.id !== id) })),
  setHabits: (habits, date = today()) => set((state) => refresh(state, { ...(date===today()?{habits}:{}), habitHistory: [...state.habitHistory.filter((entry) => entry.date !== date), { date, habits }].sort((a,b)=>a.date.localeCompare(b.date)) })),
  setNutritionTargets: (nutritionTargets) => set((state) => { const patch = { ...refresh(state, { nutritionTargets }), nutritionTargets }; persist({ ...state, ...patch }); return patch }),
  clearUserData: () => set((state) => { const input=DEFAULT_INPUT;const result=simulateDay(INITIAL_BODY_STATE,input);try { localStorage.removeItem(STORAGE_KEY) } catch { /* ignore unavailable storage */ } return { ...state, profile:emptyProfile,activityEntries:[],foodEntries:[],habits:emptyHabits,habitHistory:[],nutritionTargets:emptyTargets,input,result,previousResult:null,selectedSystem:'neural',profileName:'Balanced starting point',simulationError:null,inputWarning:null,visualizationPreview:null,visualizationLabel:null } }),
}))
