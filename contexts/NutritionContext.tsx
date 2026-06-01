import React, { createContext, useContext, useState, useEffect } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'

// ─── Types ────────────────────────────────────────────────────────────────────

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export interface MealLog {
  id: string
  name: string
  calories: number
  protein: number
  carbs: number
  fat: number
  mealType: MealType
  timestamp: string // ISO date string
  servings: number
  imageUrl?: string // Custom upload or mock sample image
}

export interface WeightLog {
  id: string
  weight: number
  timestamp: string
}

interface NutritionContextType {
  dailyCalorieGoal: number
  macroGoals: {
    protein: number // grams
    carbs: number // grams
    fat: number // grams
  }
  logs: MealLog[]
  waterIntake: number // ml
  weightLogs: WeightLog[]
  streak: number
  addMealLog: (meal: Omit<MealLog, 'id' | 'timestamp'> & { timestamp?: string }) => Promise<void>
  deleteMealLog: (id: string) => Promise<void>
  updateMealLog: (id: string, updates: Partial<MealLog>) => Promise<void>
  updateGoals: (calorieGoal: number, macros: { protein: number; carbs: number; fat: number }) => Promise<void>
  addWater: (amount: number) => Promise<void>
  resetWater: () => Promise<void>
  logWeight: (weight: number) => Promise<void>
  clearAllData: () => Promise<void>
}

const NutritionContext = createContext<NutritionContextType | undefined>(undefined)

// ─── Mock Starting Data ───────────────────────────────────────────────────────
// Gives the app a gorgeous visual representation on first launch rather than empty rings!
const TODAY_ISO = new Date().toISOString()
const YESTERDAY_ISO = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
const TWO_DAYS_AGO_ISO = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString()

const INITIAL_MOCK_LOGS: MealLog[] = [
  // Two days ago
  {
    id: 'mock-1',
    name: 'Egg & Avocado Toast',
    calories: 360,
    protein: 16,
    carbs: 24,
    fat: 20,
    mealType: 'breakfast',
    timestamp: TWO_DAYS_AGO_ISO,
    servings: 1,
  },
  {
    id: 'mock-2',
    name: 'Grilled Salmon Bowl',
    calories: 580,
    protein: 42,
    carbs: 45,
    fat: 22,
    mealType: 'lunch',
    timestamp: TWO_DAYS_AGO_ISO,
    servings: 1,
  },
  // Yesterday
  {
    id: 'mock-3',
    name: 'Protein Oatmeal with Berries',
    calories: 420,
    protein: 24,
    carbs: 56,
    fat: 8,
    mealType: 'breakfast',
    timestamp: YESTERDAY_ISO,
    servings: 1,
  },
  {
    id: 'mock-4',
    name: 'Chicken Caesar Salad',
    calories: 490,
    protein: 38,
    carbs: 12,
    fat: 32,
    mealType: 'lunch',
    timestamp: YESTERDAY_ISO,
    servings: 1,
  },
  {
    id: 'mock-5',
    name: 'Greek Yogurt & Honey',
    calories: 180,
    protein: 15,
    carbs: 22,
    fat: 2,
    mealType: 'snack',
    timestamp: YESTERDAY_ISO,
    servings: 1,
  },
  // Today (Pre-populate breakfast & snack so rings are partially filled)
  {
    id: 'mock-6',
    name: 'Double Egg Scramble with Spinach',
    calories: 280,
    protein: 18,
    carbs: 4,
    fat: 20,
    mealType: 'breakfast',
    timestamp: TODAY_ISO,
    servings: 1,
  },
  {
    id: 'mock-7',
    name: 'Whey Protein Shake',
    calories: 150,
    protein: 26,
    carbs: 3,
    fat: 2,
    mealType: 'snack',
    timestamp: TODAY_ISO,
    servings: 1,
  },
]

const INITIAL_WEIGHT_LOGS: WeightLog[] = [
  { id: 'w-1', weight: 81.2, timestamp: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'w-2', weight: 80.9, timestamp: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'w-3', weight: 80.5, timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'w-4', weight: 80.1, timestamp: TODAY_ISO },
]

export function NutritionProvider({ children }: { children: React.ReactNode }) {
  const [dailyCalorieGoal, setDailyCalorieGoal] = useState<number>(2000)
  const [macroGoals, setMacroGoals] = useState({ protein: 130, carbs: 220, fat: 70 })
  const [logs, setLogs] = useState<MealLog[]>([])
  const [waterIntake, setWaterIntake] = useState<number>(0)
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([])
  const [streak, setStreak] = useState<number>(0)
  const [isLoaded, setIsLoaded] = useState(false)

  // ─── Load Initial State ───
  useEffect(() => {
    async function loadData() {
      try {
        const storedGoal = await AsyncStorage.getItem('cal_ai_calorie_goal')
        const storedMacros = await AsyncStorage.getItem('cal_ai_macro_goals')
        const storedLogs = await AsyncStorage.getItem('cal_ai_meal_logs')
        const storedWater = await AsyncStorage.getItem('cal_ai_water_intake')
        const storedWeight = await AsyncStorage.getItem('cal_ai_weight_logs')
        const storedWaterDate = await AsyncStorage.getItem('cal_ai_water_date')

        if (storedGoal) setDailyCalorieGoal(Number(storedGoal))
        if (storedMacros) setMacroGoals(JSON.parse(storedMacros))

        // Set or initialize food logs
        if (storedLogs) {
          setLogs(JSON.parse(storedLogs))
        } else {
          // Pre-populate with beautiful demo data so it's ready out-of-the-box
          setLogs(INITIAL_MOCK_LOGS)
          await AsyncStorage.setItem('cal_ai_meal_logs', JSON.stringify(INITIAL_MOCK_LOGS))
        }

        // Handle water reset if it is a new day
        const todayStr = new Date().toDateString()
        if (storedWaterDate === todayStr) {
          if (storedWater) setWaterIntake(Number(storedWater))
        } else {
          setWaterIntake(0)
          await AsyncStorage.setItem('cal_ai_water_intake', '0')
          await AsyncStorage.setItem('cal_ai_water_date', todayStr)
        }

        // Set or initialize weight logs
        if (storedWeight) {
          setWeightLogs(JSON.parse(storedWeight))
        } else {
          setWeightLogs(INITIAL_WEIGHT_LOGS)
          await AsyncStorage.setItem('cal_ai_weight_logs', JSON.stringify(INITIAL_WEIGHT_LOGS))
        }

        setIsLoaded(true)
      } catch (e) {
        console.error('Error loading nutrition data', e)
        setIsLoaded(true)
      }
    }
    loadData()
  }, [])

  // ─── Compute Streak Dynamically ───
  useEffect(() => {
    if (!isLoaded) return

    function calculateStreak() {
      if (logs.length === 0) {
        setStreak(0)
        return
      }

      // Extract unique dates of food logging sorted descending
      const loggedDates = Array.from(
        new Set(
          logs.map((log) => new Date(log.timestamp).toDateString())
        )
      ).map((d) => new Date(d))
      
      loggedDates.sort((a, b) => b.getTime() - a.getTime())

      if (loggedDates.length === 0) {
        setStreak(0)
        return
      }

      const today = new Date()
      today.setHours(0, 0, 0, 0)

      const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000)

      // If the latest logged date is before yesterday, the streak is broken
      const latestLogDate = loggedDates[0]
      latestLogDate.setHours(0, 0, 0, 0)

      if (latestLogDate.getTime() < yesterday.getTime()) {
        setStreak(0)
        return
      }

      // Count consecutive days going backwards
      let currentStreak = 1
      let testDate = latestLogDate

      for (let i = 1; i < loggedDates.length; i++) {
        const nextDate = loggedDates[i]
        nextDate.setHours(0, 0, 0, 0)

        const expectedDate = new Date(testDate.getTime() - 24 * 60 * 60 * 1000)
        expectedDate.setHours(0, 0, 0, 0)

        if (nextDate.getTime() === expectedDate.getTime()) {
          currentStreak++
          testDate = nextDate
        } else if (nextDate.getTime() < expectedDate.getTime()) {
          break // Gap detected, streak breaks here
        }
      }

      setStreak(currentStreak)
    }

    calculateStreak()
  }, [logs, isLoaded])

  // ─── Actions ───

  const addMealLog = async (meal: Omit<MealLog, 'id' | 'timestamp'> & { timestamp?: string }) => {
    const newLog: MealLog = {
      ...meal,
      id: `meal-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: meal.timestamp ?? new Date().toISOString(),
    }
    const updated = [newLog, ...logs]
    setLogs(updated)
    await AsyncStorage.setItem('cal_ai_meal_logs', JSON.stringify(updated))
  }

  const deleteMealLog = async (id: string) => {
    const updated = logs.filter((log) => log.id !== id)
    setLogs(updated)
    await AsyncStorage.setItem('cal_ai_meal_logs', JSON.stringify(updated))
  }

  const updateMealLog = async (id: string, updates: Partial<MealLog>) => {
    const updated = logs.map((log) => (log.id === id ? { ...log, ...updates } : log))
    setLogs(updated)
    await AsyncStorage.setItem('cal_ai_meal_logs', JSON.stringify(updated))
  }

  const updateGoals = async (calorieGoal: number, macros: { protein: number; carbs: number; fat: number }) => {
    setDailyCalorieGoal(calorieGoal)
    setMacroGoals(macros)
    await AsyncStorage.setItem('cal_ai_calorie_goal', String(calorieGoal))
    await AsyncStorage.setItem('cal_ai_macro_goals', JSON.stringify(macros))
  }

  const addWater = async (amount: number) => {
    const updated = Math.max(0, waterIntake + amount)
    setWaterIntake(updated)
    await AsyncStorage.setItem('cal_ai_water_intake', String(updated))
    await AsyncStorage.setItem('cal_ai_water_date', new Date().toDateString())
  }

  const resetWater = async () => {
    setWaterIntake(0)
    await AsyncStorage.setItem('cal_ai_water_intake', '0')
  }

  const logWeight = async (weight: number) => {
    const newWeight: WeightLog = {
      id: `w-${Date.now()}`,
      weight,
      timestamp: new Date().toISOString(),
    }
    const updated = [newWeight, ...weightLogs]
    setWeightLogs(updated)
    await AsyncStorage.setItem('cal_ai_weight_logs', JSON.stringify(updated))
  }

  const clearAllData = async () => {
    setLogs([])
    setWaterIntake(0)
    setWeightLogs([])
    setStreak(0)
    await AsyncStorage.removeItem('cal_ai_meal_logs')
    await AsyncStorage.removeItem('cal_ai_water_intake')
    await AsyncStorage.removeItem('cal_ai_weight_logs')
    await AsyncStorage.removeItem('guest_session')
  }

  return (
    <NutritionContext.Provider
      value={{
        dailyCalorieGoal,
        macroGoals,
        logs,
        waterIntake,
        weightLogs,
        streak,
        addMealLog,
        deleteMealLog,
        updateMealLog,
        updateGoals,
        addWater,
        resetWater,
        logWeight,
        clearAllData,
      }}
    >
      {children}
    </NutritionContext.Provider>
  )
}

export function useNutrition() {
  const context = useContext(NutritionContext)
  if (context === undefined) {
    throw new Error('useNutrition must be used within a NutritionProvider')
  }
  return context
}
