import React, { useMemo, useState } from 'react'
import {
  View,
  ScrollView,
  StyleSheet,
  Pressable,
  RefreshControl,
  Dimensions,
  TextInput,
} from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated'
import { useNutrition, MealLog, MealType } from '@/contexts/NutritionContext'
import { useToast } from '@/contexts/ToastContext'
import { Text } from '@/components/ui/Text'
import { Card } from '@/components/ui/Card'
import {
  ACCENT,
  ACCENT_DIM,
  BG,
  SURFACE,
  SURFACE2,
  BORDER,
  TEXT_SECONDARY,
  TEXT_TERTIARY,
  PROTEIN,
  CARBS,
  FAT,
} from '@/lib/theme'
import { TAB_BAR_CLEARANCE } from '@/components/TabBar'

const { width: SW } = Dimensions.get('window')

export default function DiaryScreen() {
  const insets = useSafeAreaInsets()
  const [refreshing, setRefreshing] = useState(false)
  const { showToast } = useToast()

  const {
    dailyCalorieGoal,
    logs,
    addMealLog,
    deleteMealLog,
  } = useNutrition()

  // Manual fast logging states
  const [showManualLog, setShowManualLog] = useState(false)
  const [manualName, setManualName] = useState('')
  const [manualCalories, setManualCalories] = useState('')
  const [manualProtein, setManualProtein] = useState('')
  const [manualCarbs, setManualCarbs] = useState('')
  const [manualFat, setManualFat] = useState('')
  const [manualMealType, setManualMealType] = useState<MealType>('breakfast')

  const onRefresh = async () => {
    setRefreshing(true)
    await new Promise((resolve) => setTimeout(resolve, 800))
    setRefreshing(false)
  }

  // ─── Filter Logs for Today ───
  const todayLogs = useMemo(() => {
    const todayStr = new Date().toDateString()
    return logs.filter((log) => new Date(log.timestamp).toDateString() === todayStr)
  }, [logs])

  // Group by Meal Type
  const groupedMeals = useMemo(() => {
    const groups: Record<MealType, { list: MealLog[]; totalCalories: number }> = {
      breakfast: { list: [], totalCalories: 0 },
      lunch: { list: [], totalCalories: 0 },
      dinner: { list: [], totalCalories: 0 },
      snack: { list: [], totalCalories: 0 },
    }

    todayLogs.forEach((log) => {
      groups[log.mealType].list.push(log)
      groups[log.mealType].totalCalories += log.calories
    })

    return groups
  }, [todayLogs])

  const totalEaten = todayLogs.reduce((acc, log) => acc + log.calories, 0)
  const activeBurn = 250
  const remaining = Math.max(0, dailyCalorieGoal - totalEaten + activeBurn)

  // Handle Manual Log Submission
  const handleManualSubmit = async () => {
    if (!manualName.trim() || !manualCalories.trim()) {
      showToast('Name and Calories are required!', 'error')
      return
    }

    const cals = Number(manualCalories)
    const prot = Number(manualProtein) || 0
    const carb = Number(manualCarbs) || 0
    const f = Number(manualFat) || 0

    await addMealLog({
      name: manualName.trim(),
      calories: cals,
      protein: prot,
      carbs: carb,
      fat: f,
      mealType: manualMealType,
      servings: 1.0,
    })

    showToast(`Logged "${manualName.trim()}" successfully!`, 'success')
    
    // Reset forms
    setManualName('')
    setManualCalories('')
    setManualProtein('')
    setManualCarbs('')
    setManualFat('')
    setShowManualLog(false)
  }

  // Visual component for meal header + logs
  const renderMealGroup = (type: MealType, title: string, emoji: string) => {
    const group = groupedMeals[type]
    
    return (
      <View key={type} style={s.mealGroupContainer}>
        {/* Category Header Row */}
        <View style={s.groupHeader}>
          <View style={s.groupHeaderLeft}>
            <View style={s.emojiIcon}>
              <Text style={{ fontSize: 16 }}>{emoji}</Text>
            </View>
            <Text style={s.groupTitle}>{title}</Text>
          </View>
          <Text style={s.groupTotalCals}>{group.totalCalories} kcal</Text>
        </View>

        {/* Meal Logs List */}
        {group.list.length === 0 ? (
          <Pressable
            onPress={() => {
              setManualMealType(type)
              setShowManualLog(true)
            }}
            style={s.emptyGroupContainer}
          >
            <Text style={s.emptyGroupText}>No meals logged. Tap to quick-log manually.</Text>
          </Pressable>
        ) : (
          group.list.map((log) => (
            <Card key={log.id} compact style={s.mealLogCard}>
              <View style={s.logCardMain}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={s.logMealName}>{log.name}</Text>
                  <Text style={s.logMealDetails}>
                    {log.servings} serving{log.servings !== 1 ? 's' : ''} ·{' '}
                    <Text style={{ color: PROTEIN }}>P: {log.protein}g</Text> ·{' '}
                    <Text style={{ color: CARBS }}>C: {log.carbs}g</Text> ·{' '}
                    <Text style={{ color: FAT }}>F: {log.fat}g</Text>
                  </Text>
                </View>
                <View style={s.logCardRight}>
                  <View style={{ alignItems: 'flex-end', gap: 1 }}>
                    <Text style={s.logCalsVal}>{log.calories}</Text>
                    <Text style={s.logCalsUnit}>kcal</Text>
                  </View>
                  <Pressable onPress={() => deleteMealLog(log.id)} style={s.deleteBtn} hitSlop={10}>
                    <Ionicons name="trash-outline" size={16} color="rgba(255,255,255,0.26)" />
                  </Pressable>
                </View>
              </View>
            </Card>
          ))
        )}
      </View>
    )
  }

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      {/* ── Header ── */}
      <View style={[s.header, { paddingTop: insets.top + 14 }]}>
        <View>
          <Text style={s.title}>Daily Food Diary</Text>
          <Text style={s.subtitle}>Review your food intake for today</Text>
        </View>
        <Pressable
          onPress={() => setShowManualLog(!showManualLog)}
          style={[s.quickLogHeaderBtn, showManualLog && { backgroundColor: ACCENT }]}
        >
          <Ionicons name="add" size={18} color={showManualLog ? '#000' : ACCENT} />
          <Text style={[s.quickLogText, { color: showManualLog ? '#000' : ACCENT }]}>Quick Log</Text>
        </Pressable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          s.scrollContent,
          { paddingBottom: TAB_BAR_CLEARANCE + 40 },
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ACCENT} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* ── Calorie Summary Budget Calculation Card ── */}
        <Animated.View entering={FadeInDown.duration(400)}>
          <Card style={s.budgetCard}>
            <View style={s.budgetStatsRow}>
              <View style={s.budgetCol}>
                <Text style={s.budgetValue}>{dailyCalorieGoal}</Text>
                <Text style={s.budgetLabel}>Goal</Text>
              </View>
              <Text style={s.budgetMathSymbol}>-</Text>
              <View style={s.budgetCol}>
                <Text style={[s.budgetValue, { color: ACCENT }]}>{totalEaten}</Text>
                <Text style={s.budgetLabel}>Food</Text>
              </View>
              <Text style={s.budgetMathSymbol}>+</Text>
              <View style={s.budgetCol}>
                <Text style={s.budgetValue}>{activeBurn}</Text>
                <Text style={s.budgetLabel}>Exercise</Text>
              </View>
              <Text style={s.budgetMathSymbol}>=</Text>
              <View style={s.budgetCol}>
                <Text style={[s.budgetValue, { fontWeight: '900' }]}>{remaining}</Text>
                <Text style={s.budgetLabel}>Remaining</Text>
              </View>
            </View>

            {/* Over budget indicator banner */}
            {totalEaten > dailyCalorieGoal + activeBurn && (
              <View style={s.overBudgetBanner}>
                <Ionicons name="warning" size={14} color="#f87171" />
                <Text style={s.overBudgetText}>You have exceeded your calorie budget today!</Text>
              </View>
            )}
          </Card>
        </Animated.View>

        {/* ── Quick Manual Logging Overlay Panel ── */}
        {showManualLog && (
          <Animated.View entering={FadeInDown.duration(300)}>
            <Card style={s.manualLogPanel}>
              <View style={s.manualHeader}>
                <Text style={s.manualHeaderText}>Quick Log Meal</Text>
                <Pressable onPress={() => setShowManualLog(false)}>
                  <Ionicons name="close" size={18} color="rgba(255,255,255,0.4)" />
                </Pressable>
              </View>

              <View style={s.manualFields}>
                <TextInput
                  value={manualName}
                  onChangeText={setManualName}
                  placeholder="Food / Meal Name (e.g. Scrambled Eggs)"
                  placeholderTextColor="rgba(255,255,255,0.2)"
                  style={s.manualInput}
                />
                
                <View style={s.manualRowFields}>
                  <TextInput
                    value={manualCalories}
                    onChangeText={setManualCalories}
                    placeholder="Calories (kcal)"
                    placeholderTextColor="rgba(255,255,255,0.2)"
                    keyboardType="numeric"
                    style={[s.manualInput, { flex: 1 }]}
                  />
                  <TextInput
                    value={manualProtein}
                    onChangeText={setManualProtein}
                    placeholder="Protein (g)"
                    placeholderTextColor="rgba(255,255,255,0.2)"
                    keyboardType="numeric"
                    style={[s.manualInput, { flex: 1 }]}
                  />
                </View>

                <View style={s.manualRowFields}>
                  <TextInput
                    value={manualCarbs}
                    onChangeText={setManualCarbs}
                    placeholder="Carbs (g)"
                    placeholderTextColor="rgba(255,255,255,0.2)"
                    keyboardType="numeric"
                    style={[s.manualInput, { flex: 1 }]}
                  />
                  <TextInput
                    value={manualFat}
                    onChangeText={setManualFat}
                    placeholder="Fat (g)"
                    placeholderTextColor="rgba(255,255,255,0.2)"
                    keyboardType="numeric"
                    style={[s.manualInput, { flex: 1 }]}
                  />
                </View>

                {/* Segmented Picker for Meal Categories */}
                <View style={s.segmentedRow}>
                  {(['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map((type) => (
                    <Pressable
                      key={type}
                      onPress={() => setManualMealType(type)}
                      style={[
                        s.segmentBtn,
                        manualMealType === type && {
                          backgroundColor: ACCENT_DIM,
                          borderColor: ACCENT,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          s.segmentBtnText,
                          manualMealType === type && { color: ACCENT, fontWeight: '700' },
                        ]}
                      >
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Pressable
                  onPress={handleManualSubmit}
                  style={({ pressed }) => [s.manualSubmitBtn, pressed && { opacity: 0.9 }]}
                >
                  <Text style={s.manualSubmitText}>Log to Diary</Text>
                </Pressable>
              </View>
            </Card>
          </Animated.View>
        )}

        {/* ── Meal Groups List ── */}
        <Animated.View entering={FadeInDown.delay(180).duration(450)} style={s.mealGroupsSection}>
          {renderMealGroup('breakfast', 'Breakfast', '🍳')}
          {renderMealGroup('lunch', 'Lunch', '🍲')}
          {renderMealGroup('dinner', 'Dinner', '🥩')}
          {renderMealGroup('snack', 'Snacks', '🍎')}
        </Animated.View>
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  title: { fontSize: 24, fontWeight: '800', color: '#fff', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: TEXT_SECONDARY },
  quickLogHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: SURFACE,
  },
  quickLogText: { fontSize: 12, fontWeight: '700' },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, gap: 16 },

  // Budget calculations
  budgetCard: { paddingVertical: 18, paddingHorizontal: 12, backgroundColor: SURFACE },
  budgetStatsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  budgetCol: { alignItems: 'center', gap: 4, flex: 1 },
  budgetValue: { fontSize: 18, fontWeight: '800', color: '#fff' },
  budgetLabel: { fontSize: 11, color: TEXT_SECONDARY, fontWeight: '600' },
  budgetMathSymbol: { fontSize: 18, color: TEXT_TERTIARY, fontWeight: '600' },
  overBudgetBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(248,113,113,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(248,113,113,0.18)',
    borderRadius: 8,
    padding: 8,
    marginTop: 14,
    justifyContent: 'center',
  },
  overBudgetText: { fontSize: 11.5, color: '#f87171', fontWeight: '600' },

  // Manual Log Overlay Panel
  manualLogPanel: { gap: 14, backgroundColor: SURFACE2, borderColor: BORDER },
  manualHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  manualHeaderText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  manualFields: { gap: 10 },
  manualInput: {
    height: 42,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: SURFACE,
    paddingHorizontal: 12,
    color: '#fff',
    fontSize: 13.5,
  },
  manualRowFields: { flexDirection: 'row', gap: 10 },
  segmentedRow: { flexDirection: 'row', gap: 6, marginTop: 4 },
  segmentBtn: {
    flex: 1,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: SURFACE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnText: { color: TEXT_SECONDARY, fontSize: 11, fontWeight: '500' },
  manualSubmitBtn: {
    height: 42,
    borderRadius: 8,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  manualSubmitText: { fontSize: 13.5, fontWeight: '800', color: '#000' },

  // Meal group listings
  mealGroupsSection: { gap: 16 },
  mealGroupContainer: { gap: 10 },
  groupHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  groupHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  emojiIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: SURFACE,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupTitle: { fontSize: 15, fontWeight: '700', color: '#fff' },
  groupTotalCals: { fontSize: 14, fontWeight: '700', color: ACCENT },
  emptyGroupContainer: {
    borderWidth: 1,
    borderColor: BORDER,
    borderStyle: 'dashed',
    borderRadius: 12,
    backgroundColor: 'transparent',
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyGroupText: { fontSize: 12, color: TEXT_TERTIARY, fontWeight: '500' },
  mealLogCard: { backgroundColor: SURFACE, paddingVertical: 10, paddingHorizontal: 12 },
  logCardMain: { flexDirection: 'row', alignItems: 'center' },
  logMealName: { fontSize: 14, fontWeight: '700', color: '#fff', maxWidth: SW * 0.54 },
  logMealDetails: { fontSize: 11, color: TEXT_SECONDARY },
  logCardRight: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  logCalsVal: { fontSize: 15, fontWeight: '800', color: '#fff' },
  logCalsUnit: { fontSize: 10, color: TEXT_TERTIARY, textAlign: 'right' },
  deleteBtn: { padding: 4 },
})
