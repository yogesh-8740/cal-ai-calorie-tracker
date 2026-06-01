import React, { useMemo, useState } from 'react'
import {
  View,
  ScrollView,
  StyleSheet,
  Pressable,
  RefreshControl,
  Dimensions,
} from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import Svg, { Circle } from 'react-native-svg'
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated'
import { LinearGradient } from 'expo-linear-gradient'
import { useNutrition } from '@/contexts/NutritionContext'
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
  WATER,
} from '@/lib/theme'
import { TAB_BAR_CLEARANCE } from '@/components/TabBar'

const { width: SW } = Dimensions.get('window')

export default function HomeScreen() {
  const insets = useSafeAreaInsets()
  const [refreshing, setRefreshing] = useState(false)
  
  const {
    dailyCalorieGoal,
    macroGoals,
    logs,
    waterIntake,
    streak,
    addWater,
    deleteMealLog,
  } = useNutrition()

  const onRefresh = async () => {
    setRefreshing(true)
    await new Promise((resolve) => setTimeout(resolve, 800))
    setRefreshing(false)
  }

  // ─── Math & Aggregates for TODAY ───
  const todayLogs = useMemo(() => {
    const todayStr = new Date().toDateString()
    return logs.filter((log) => new Date(log.timestamp).toDateString() === todayStr)
  }, [logs])

  const totals = useMemo(() => {
    return todayLogs.reduce(
      (acc, log) => {
        acc.calories += log.calories
        acc.protein += log.protein
        acc.carbs += log.carbs
        acc.fat += log.fat
        return acc
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    )
  }, [todayLogs])

  const activeBurned = 250 // Simulated activity active calories burned daily
  const caloriesRemaining = Math.max(0, dailyCalorieGoal - totals.calories + activeBurned)

  // Circular gauge calculations
  const radius = 64
  const strokeWidth = 10
  const circumference = 2 * Math.PI * radius
  const caloriePercent = Math.min(100, (totals.calories / dailyCalorieGoal) * 100 || 0)
  const strokeDashoffset = circumference - (caloriePercent / 100) * circumference

  // Macro percentages
  const proteinPercent = Math.min(100, (totals.protein / macroGoals.protein) * 100 || 0)
  const carbsPercent = Math.min(100, (totals.carbs / macroGoals.carbs) * 100 || 0)
  const fatPercent = Math.min(100, (totals.fat / macroGoals.fat) * 100 || 0)

  const greeting = (() => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  })()

  // Week Streak dots calculations
  const weekDays = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
  const weekDots = useMemo(() => {
    const now = new Date()
    const currentDayIdx = now.getDay() === 0 ? 6 : now.getDay() - 1 // Mon=0, Sun=6
    
    // Check which weekdays of the current week have logs
    return weekDays.map((_, idx) => {
      const targetDate = new Date()
      const diff = idx - currentDayIdx
      targetDate.setDate(now.getDate() + diff)
      const dateStr = targetDate.toDateString()
      
      const hasLog = logs.some((log) => new Date(log.timestamp).toDateString() === dateStr)
      const isFuture = idx > currentDayIdx
      const isToday = idx === currentDayIdx

      return { hasLog, isFuture, isToday }
    })
  }, [logs])

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      {/* Scrollable Container */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          s.container,
          { paddingTop: insets.top + 16, paddingBottom: TAB_BAR_CLEARANCE + 30 },
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ACCENT} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header Greeting */}
        <Animated.View entering={FadeInDown.duration(400)} style={s.header}>
          <View style={s.headerText}>
            <Text style={s.greeting}>{greeting} 👋</Text>
            <Text style={s.subGreeting}>Let's smash your nutritional targets today.</Text>
          </View>
          <Pressable onPress={() => router.push('/scan')} style={s.scanHeaderBtn}>
            <Ionicons name="sparkles" size={16} color="#000" />
            <Text style={s.scanHeaderBtnText}>Scan</Text>
          </Pressable>
        </Animated.View>

        {/* ── Core Circular Calories Ring Card ── */}
        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <Card style={s.mainRingCard}>
            <View style={s.ringRow}>
              {/* SVG circular progress indicator */}
              <View style={s.svgContainer}>
                <Svg width={radius * 2 + strokeWidth} height={radius * 2 + strokeWidth} style={s.svgRotate}>
                  {/* Background Track */}
                  <Circle
                    cx={radius + strokeWidth / 2}
                    cy={radius + strokeWidth / 2}
                    r={radius}
                    stroke="rgba(255,255,255,0.06)"
                    strokeWidth={strokeWidth}
                    fill="transparent"
                  />
                  {/* Glowing Accent Arc */}
                  <Circle
                    cx={radius + strokeWidth / 2}
                    cy={radius + strokeWidth / 2}
                    r={radius}
                    stroke={ACCENT}
                    strokeWidth={strokeWidth}
                    fill="transparent"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                  />
                </Svg>
                {/* Center Core Text */}
                <View style={s.ringCenterText}>
                  <Text style={s.remainingVal}>{caloriesRemaining}</Text>
                  <Text style={s.remainingLabel}>kcal left</Text>
                </View>
              </View>

              {/* Math breakdown column */}
              <View style={s.ringStatsCol}>
                {/* Budget */}
                <View style={s.statRow}>
                  <View style={[s.statDot, { backgroundColor: TEXT_SECONDARY }]} />
                  <View>
                    <Text style={s.statLabel}>Daily Goal</Text>
                    <Text style={s.statVal}>{dailyCalorieGoal} kcal</Text>
                  </View>
                </View>

                {/* Food Eaten */}
                <View style={s.statRow}>
                  <View style={[s.statDot, { backgroundColor: ACCENT }]} />
                  <View>
                    <Text style={s.statLabel}>Food Eaten</Text>
                    <Text style={s.statVal}>{totals.calories} kcal</Text>
                  </View>
                </View>

                {/* Exercise Active */}
                <View style={s.statRow}>
                  <View style={[s.statDot, { backgroundColor: WATER }]} />
                  <View>
                    <Text style={s.statLabel}>Active Burn</Text>
                    <Text style={s.statVal}>+{activeBurned} kcal</Text>
                  </View>
                </View>
              </View>
            </View>
          </Card>
        </Animated.View>

        {/* ── Macronutrients Cards Row ── */}
        <Animated.View entering={FadeInDown.delay(180).duration(400)} style={s.macrosSection}>
          <Text style={s.sectionTitle}>Macros Progress</Text>
          <View style={s.macrosGrid}>
            {/* Protein */}
            <Card style={s.macroCard}>
              <View style={s.macroCardHeader}>
                <Text style={[s.macroLabel, { color: PROTEIN }]}>Protein</Text>
                <Text style={s.macroPercent}>{Math.round(proteinPercent)}%</Text>
              </View>
              <Text style={s.macroValue}>
                {totals.protein} <Text style={{ color: TEXT_TERTIARY, fontSize: 11 }}>/ {macroGoals.protein}g</Text>
              </Text>
              {/* Modern progress track */}
              <View style={s.macroProgressTrack}>
                <View style={[s.macroProgressFill, { backgroundColor: PROTEIN, width: `${proteinPercent}%` }]} />
              </View>
            </Card>

            {/* Carbs */}
            <Card style={s.macroCard}>
              <View style={s.macroCardHeader}>
                <Text style={[s.macroLabel, { color: CARBS }]}>Carbs</Text>
                <Text style={s.macroPercent}>{Math.round(carbsPercent)}%</Text>
              </View>
              <Text style={s.macroValue}>
                {totals.carbs} <Text style={{ color: TEXT_TERTIARY, fontSize: 11 }}>/ {macroGoals.carbs}g</Text>
              </Text>
              <View style={s.macroProgressTrack}>
                <View style={[s.macroProgressFill, { backgroundColor: CARBS, width: `${carbsPercent}%` }]} />
              </View>
            </Card>

            {/* Fats */}
            <Card style={s.macroCard}>
              <View style={s.macroCardHeader}>
                <Text style={[s.macroLabel, { color: FAT }]}>Fats</Text>
                <Text style={s.macroPercent}>{Math.round(fatPercent)}%</Text>
              </View>
              <Text style={s.macroValue}>
                {totals.fat} <Text style={{ color: TEXT_TERTIARY, fontSize: 11 }}>/ {macroGoals.fat}g</Text>
              </Text>
              <View style={s.macroProgressTrack}>
                <View style={[s.macroProgressFill, { backgroundColor: FAT, width: `${fatPercent}%` }]} />
              </View>
            </Card>
          </View>
        </Animated.View>

        {/* ── Streak Tracker Card ── */}
        <Animated.View entering={FadeInDown.delay(260).duration(400)}>
          <Card style={s.streakCard}>
            <View style={s.streakHeaderRow}>
              <View style={s.streakHeaderLeft}>
                <Ionicons name="flame" size={24} color={ACCENT} />
                <View>
                  <Text style={s.streakCountText}>{streak} Day Streak</Text>
                  <Text style={s.streakSub}>Keep logging meals to stay consistent!</Text>
                </View>
              </View>
              <View style={s.streakFireBadge}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#000' }}>🔥 HOT</Text>
              </View>
            </View>

            {/* Week dots checklist */}
            <View style={s.weekRow}>
              {weekDots.map((day, idx) => (
                <View key={idx} style={s.weekDotCol}>
                  <Text style={[s.weekDayText, day.isToday && { color: ACCENT, fontWeight: '700' }]}>
                    {weekDays[idx]}
                  </Text>
                  <View
                    style={[
                      s.weekCircle,
                      day.hasLog && { backgroundColor: ACCENT, borderColor: ACCENT },
                      day.isToday && !day.hasLog && { borderColor: ACCENT, borderWidth: 1.5 },
                      day.isFuture && { opacity: 0.3 },
                    ]}
                  >
                    {day.hasLog && <Ionicons name="checkmark" size={10} color="#000" />}
                  </View>
                </View>
              ))}
            </View>
          </Card>
        </Animated.View>

        {/* ── Water Tracker Card ── */}
        <Animated.View entering={FadeInDown.delay(320).duration(400)}>
          <Card style={s.waterCard}>
            <View style={s.waterHeaderRow}>
              <View style={s.waterHeaderLeft}>
                <Ionicons name="water" size={22} color={WATER} />
                <View>
                  <Text style={s.waterTitleText}>Water Hydration</Text>
                  <Text style={s.waterSubText}>
                    {waterIntake} <Text style={{ color: TEXT_SECONDARY, fontSize: 12 }}>/ 2000 ml</Text>
                  </Text>
                </View>
              </View>
              <Ionicons name="ellipse" size={14} color={waterIntake >= 2000 ? ACCENT : 'transparent'} />
            </View>

            {/* Water progress bar */}
            <View style={s.waterProgressTrack}>
              <View
                style={[
                  s.waterProgressFill,
                  { width: `${Math.min(100, (waterIntake / 2000) * 100)}%` },
                ]}
              />
            </View>

            <View style={s.waterActionRow}>
              <Pressable
                onPress={() => addWater(250)}
                style={({ pressed }) => [s.waterBtn, pressed && { opacity: 0.75 }]}
              >
                <Ionicons name="add" size={14} color={WATER} />
                <Text style={[s.waterBtnText, { color: WATER }]}>+250ml</Text>
              </Pressable>
              <Pressable
                onPress={() => addWater(500)}
                style={({ pressed }) => [s.waterBtn, pressed && { opacity: 0.75 }]}
              >
                <Ionicons name="add" size={14} color={WATER} />
                <Text style={[s.waterBtnText, { color: WATER }]}>+500ml</Text>
              </Pressable>
              <Pressable
                onPress={() => addWater(-250)}
                style={({ pressed }) => [s.waterBtn, pressed && { opacity: 0.75 }]}
              >
                <Ionicons name="remove" size={14} color={TEXT_SECONDARY} />
                <Text style={[s.waterBtnText, { color: TEXT_SECONDARY }]}>-250ml</Text>
              </Pressable>
            </View>
          </Card>
        </Animated.View>

        {/* ── Today's Logs Quick List ── */}
        <Animated.View entering={FadeInDown.delay(380).duration(400)} style={s.todaySection}>
          <View style={s.todayHeader}>
            <Text style={s.sectionTitle}>Today's Meal Diary</Text>
            <Pressable onPress={() => router.push('/(tabs)/explore')} hitSlop={10}>
              <Text style={s.seeAllLink}>Full Diary</Text>
            </Pressable>
          </View>

          {todayLogs.length === 0 ? (
            <Card style={s.emptyTodayCard}>
              <Ionicons name="restaurant-outline" size={24} color={TEXT_TERTIARY} />
              <Text style={s.emptyTodayText}>No meals logged today yet.</Text>
              <Pressable onPress={() => router.push('/scan')} style={s.emptyTodayBtn}>
                <Text style={s.emptyTodayBtnText}>Scan Food Photo</Text>
              </Pressable>
            </Card>
          ) : (
            todayLogs.map((log) => (
              <Card key={log.id} compact style={s.todayMealCard}>
                <View style={s.todayMealMain}>
                  <View style={s.mealInitial}>
                    <Text style={s.mealEmoji}>
                      {log.mealType === 'breakfast' && '🍳'}
                      {log.mealType === 'lunch' && '🍲'}
                      {log.mealType === 'dinner' && '🥩'}
                      {log.mealType === 'snack' && '🍎'}
                    </Text>
                  </View>
                  <View style={s.mealInfo}>
                    <Text style={s.mealName} numberOfLines={1}>
                      {log.name}
                    </Text>
                    <Text style={s.mealMacros}>
                      P: {log.protein}g · C: {log.carbs}g · F: {log.fat}g
                    </Text>
                  </View>
                  <View style={s.mealCaloriesContainer}>
                    <Text style={s.mealCaloriesVal}>{log.calories}</Text>
                    <Text style={s.mealCaloriesUnit}>kcal</Text>
                  </View>
                  <Pressable onPress={() => deleteMealLog(log.id)} style={s.mealDeleteBtn} hitSlop={8}>
                    <Ionicons name="trash-outline" size={16} color="rgba(255,255,255,0.3)" />
                  </Pressable>
                </View>
              </Card>
            ))
          )}
        </Animated.View>
      </ScrollView>

      {/* Pulsing Floating Camera Scan CTA */}
      <Pressable
        onPress={() => router.push('/scan')}
        style={({ pressed }) => [s.floatingCta, pressed && { transform: [{ scale: 0.94 }] }]}
      >
        <LinearGradient
          colors={[ACCENT, adjustBrightness(ACCENT, -25)]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={s.floatingCtaGrad}
        >
          <Ionicons name="camera" size={24} color="#000" />
        </LinearGradient>
      </Pressable>
    </View>
  )
}

const adjustBrightness = (hex: string, amount: number) => {
  const num = parseInt(hex.replace('#', ''), 16)
  const r = Math.max(0, Math.min(255, (num >> 16) + amount))
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amount))
  const b = Math.max(0, Math.min(255, (num & 0xff) + amount))
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)
}

const s = StyleSheet.create({
  container: { paddingHorizontal: 16, gap: 14 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  headerText: { flex: 1, gap: 3 },
  greeting: { fontSize: 24, fontWeight: '800', color: '#fff', letterSpacing: -0.6 },
  subGreeting: { fontSize: 13, color: TEXT_SECONDARY, lineHeight: 18 },
  scanHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: ACCENT,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  scanHeaderBtnText: { fontSize: 12.5, fontWeight: '800', color: '#000' },

  // Core Circular Card
  mainRingCard: { padding: 18, backgroundColor: SURFACE },
  ringRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  svgContainer: { position: 'relative', width: 140, height: 140, alignItems: 'center', justifyContent: 'center' },
  svgRotate: { transform: [{ rotate: '-90deg' }] },
  ringCenterText: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  remainingVal: { fontSize: 28, fontWeight: '800', color: '#fff', letterSpacing: -0.8 },
  remainingLabel: { fontSize: 11, color: TEXT_SECONDARY, fontWeight: '600', marginTop: 1 },
  ringStatsCol: { flex: 1, gap: 10 },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statDot: { width: 8, height: 8, borderRadius: 999 },
  statLabel: { fontSize: 11.5, color: TEXT_TERTIARY, fontWeight: '600' },
  statVal: { fontSize: 13.5, color: '#fff', fontWeight: '700' },

  // Macros Section
  macrosSection: { gap: 10 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: TEXT_TERTIARY,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  macrosGrid: { flexDirection: 'row', gap: 8 },
  macroCard: { flex: 1, padding: 10, gap: 6, backgroundColor: SURFACE },
  macroCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  macroLabel: { fontSize: 11, fontWeight: '700' },
  macroPercent: { fontSize: 10.5, color: TEXT_TERTIARY, fontWeight: '600' },
  macroValue: { fontSize: 14, color: '#fff', fontWeight: '800' },
  macroProgressTrack: { height: 4, backgroundColor: SURFACE2, borderRadius: 999, overflow: 'hidden' },
  macroProgressFill: { height: '100%', borderRadius: 999 },

  // Streak Card
  streakCard: { gap: 14, backgroundColor: SURFACE },
  streakHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  streakHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  streakCountText: { fontSize: 16, fontWeight: '800', color: '#fff' },
  streakSub: { fontSize: 11.5, color: TEXT_SECONDARY },
  streakFireBadge: { backgroundColor: ACCENT, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },
  weekDotCol: { alignItems: 'center', gap: 6 },
  weekDayText: { fontSize: 11, color: TEXT_TERTIARY, fontWeight: '600' },
  weekCircle: {
    width: 22,
    height: 22,
    borderRadius: 999,
    backgroundColor: SURFACE2,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: BORDER,
    borderWidth: 1,
  },

  // Water Card
  waterCard: { gap: 12, backgroundColor: SURFACE },
  waterHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  waterHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  waterTitleText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  waterSubText: { fontSize: 14, color: '#fff', fontWeight: '800', marginTop: 1 },
  waterProgressTrack: { height: 6, backgroundColor: SURFACE2, borderRadius: 999, overflow: 'hidden' },
  waterProgressFill: { height: '100%', backgroundColor: WATER, borderRadius: 999 },
  waterActionRow: { flexDirection: 'row', gap: 8 },
  waterBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 32,
    borderRadius: 8,
    backgroundColor: SURFACE2,
    borderWidth: 1,
    borderColor: BORDER,
  },
  waterBtnText: { fontSize: 11.5, fontWeight: '700' },

  // Today Section
  todaySection: { gap: 10, marginTop: 4 },
  todayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  seeAllLink: { fontSize: 12, fontWeight: '600', color: ACCENT },
  emptyTodayCard: { padding: 24, alignItems: 'center', gap: 8, backgroundColor: SURFACE },
  emptyTodayText: { fontSize: 13, color: TEXT_SECONDARY, marginTop: 2 },
  emptyTodayBtn: { backgroundColor: SURFACE2, borderWidth: 1, borderColor: BORDER, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, marginTop: 4 },
  emptyTodayBtnText: { fontSize: 12, color: ACCENT, fontWeight: '700' },
  todayMealCard: { backgroundColor: SURFACE },
  todayMealMain: { flexDirection: 'row', alignItems: 'center' },
  mealInitial: { width: 34, height: 34, borderRadius: 8, backgroundColor: SURFACE2, alignItems: 'center', justifyContent: 'center' },
  mealEmoji: { fontSize: 16 },
  mealInfo: { flex: 1, marginLeft: 12, gap: 2 },
  mealName: { fontSize: 14, fontWeight: '700', color: '#fff', maxWidth: SW * 0.44 },
  mealMacros: { fontSize: 11, color: TEXT_SECONDARY },
  mealCaloriesContainer: { alignItems: 'flex-end', marginRight: 12, gap: 1 },
  mealCaloriesVal: { fontSize: 15, fontWeight: '800', color: '#fff' },
  mealCaloriesUnit: { fontSize: 10, color: TEXT_TERTIARY },
  mealDeleteBtn: { padding: 4 },

  // Floating CTA
  floatingCta: {
    position: 'absolute',
    right: 20,
    bottom: 84, // Suspended above the float Tab bar
    borderRadius: 999,
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
    zIndex: 999,
  },
  floatingCtaGrad: {
    width: 58,
    height: 58,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
