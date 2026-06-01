import React, { useMemo, useState } from 'react'
import {
  View,
  ScrollView,
  StyleSheet,
  Pressable,
  Dimensions,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated'
import { useNutrition } from '@/contexts/NutritionContext'
import { Text } from '@/components/ui/Text'
import { Card } from '@/components/ui/Card'
import {
  ACCENT,
  ACCENT_DIM,
  BG,
  SURFACE,
  BORDER,
  TEXT_SECONDARY,
  TEXT_TERTIARY,
  PROTEIN,
  CARBS,
  FAT,
} from '@/lib/theme'
import { TAB_BAR_CLEARANCE } from '@/components/TabBar'

const { width: SW } = Dimensions.get('window')

export default function AnalyticsScreen() {
  const insets = useSafeAreaInsets()
  const { logs, dailyCalorieGoal } = useNutrition()
  const [selectedBar, setSelectedBar] = useState<number | null>(null)

  // ─── Math: Aggregate Last 7 Days ───
  const last7DaysData = useMemo(() => {
    const dataList = []
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000)
      const dateStr = d.toDateString()
      const dayLabel = d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 3)

      // Calculate total stats logged on this target day
      const dayLogs = logs.filter((log) => new Date(log.timestamp).toDateString() === dateStr)
      const calories = dayLogs.reduce((sum, log) => sum + log.calories, 0)
      const protein = dayLogs.reduce((sum, log) => sum + log.protein, 0)
      const carbs = dayLogs.reduce((sum, log) => sum + log.carbs, 0)
      const fat = dayLogs.reduce((sum, log) => sum + log.fat, 0)

      dataList.push({
        dayLabel,
        calories,
        protein,
        carbs,
        fat,
        date: d,
      })
    }
    return dataList
  }, [logs])

  // Weekly Stats Summaries
  const averages = useMemo(() => {
    let activeDaysCount = 0
    let totalCals = 0
    let totalProtein = 0
    let totalCarbs = 0
    let totalFat = 0

    last7DaysData.forEach((day) => {
      if (day.calories > 0) activeDaysCount++
      totalCals += day.calories
      totalProtein += day.protein
      totalCarbs += day.carbs
      totalFat += day.fat
    })

    const daysDivided = activeDaysCount || 1
    const avgCal = Math.round(totalCals / 7) // divide over full week
    const avgProt = Math.round(totalProtein / daysDivided)
    const avgCarb = Math.round(totalCarbs / daysDivided)
    const avgFat = Math.round(totalFat / daysDivided)

    // Goal success rate (days logged where calories are below budget)
    const successDays = last7DaysData.filter((d) => d.calories > 0 && d.calories <= dailyCalorieGoal + 250).length
    const successRate = Math.round((successDays / daysDivided) * 100) || 0

    return {
      avgCal,
      avgProt,
      avgCarb,
      avgFat,
      successRate,
      activeDays: activeDaysCount,
    }
  }, [last7DaysData, dailyCalorieGoal])

  // Macro Energy Distribution Shares
  const macroEnergyDistribution = useMemo(() => {
    let totalProtein = 0
    let totalCarbs = 0
    let totalFat = 0

    last7DaysData.forEach((day) => {
      totalProtein += day.protein
      totalCarbs += day.carbs
      totalFat += day.fat
    })

    const proteinCals = totalProtein * 4
    const carbsCals = totalCarbs * 4
    const fatCals = totalFat * 9
    const totalCals = proteinCals + carbsCals + fatCals || 1

    return {
      proteinShare: Math.round((proteinCals / totalCals) * 100),
      carbsShare: Math.round((carbsCals / totalCals) * 100),
      fatShare: Math.round((fatCals / totalCals) * 100),
    }
  }, [last7DaysData])

  // Max calorie value logged in 7 days to set graph height bounds
  const maxCalVal = useMemo(() => {
    const highest = Math.max(...last7DaysData.map((d) => d.calories))
    return Math.max(dailyCalorieGoal + 400, highest)
  }, [last7DaysData, dailyCalorieGoal])

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      {/* ── Header ── */}
      <View style={[s.header, { paddingTop: insets.top + 14 }]}>
        <Text style={s.title}>Weekly Analytics</Text>
        <Text style={s.subtitle}>Insights on calorie intake and macro balance</Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          s.scrollContent,
          { paddingBottom: TAB_BAR_CLEARANCE + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Weekly Calories Bar Chart Card ── */}
        <Animated.View entering={FadeInDown.duration(400)}>
          <Card style={s.chartCard}>
            <View style={s.chartCardHeader}>
              <Text style={s.chartCardTitle}>Weekly Calorie Intake</Text>
              <Text style={s.chartCardSub}>Tap a bar to inspect details</Text>
            </View>

            {/* Interactive Graph Plot Area */}
            <View style={s.graphPlotContainer}>
              {last7DaysData.map((day, idx) => {
                // Height calculations
                const heightPercent = Math.max(5, (day.calories / maxCalVal) * 100)
                const limitPercent = (dailyCalorieGoal / maxCalVal) * 100
                const isSelected = selectedBar === idx
                const isOverGoal = day.calories > dailyCalorieGoal + 250

                return (
                  <Pressable
                    key={idx}
                    onPress={() => setSelectedBar(isSelected ? null : idx)}
                    style={s.barColumn}
                  >
                    {/* Tooltip Popup */}
                    {isSelected && (
                      <Animated.View entering={FadeInUp.duration(200)} style={s.tooltip}>
                        <Text style={s.tooltipText}>{day.calories} kcal</Text>
                        <View style={s.tooltipArrow} />
                      </Animated.View>
                    )}

                    <View style={s.barWrapper}>
                      {/* Active Fill Column */}
                      <View
                        style={[
                          s.barFill,
                          {
                            height: `${heightPercent}%`,
                            backgroundColor: isOverGoal ? '#f87171' : ACCENT,
                          },
                          isSelected && { opacity: 0.8, shadowColor: ACCENT, shadowRadius: 8 },
                        ]}
                      />
                      {/* Budget target line overlay */}
                      <View style={[s.goalTargetLine, { bottom: `${limitPercent}%` }]} />
                    </View>
                    <Text style={[s.barLabel, day.calories > 0 && { color: '#fff', fontWeight: '700' }]}>
                      {day.dayLabel}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          </Card>
        </Animated.View>

        {/* ── Selected Day Detailed Stats Panel ── */}
        {selectedBar !== null && (
          <Animated.View entering={FadeInDown.duration(300)}>
            <Card style={s.detailsCard}>
              <View style={s.detailsHeader}>
                <Text style={s.detailsTitle}>
                  Details for {last7DaysData[selectedBar].dayLabel} (
                  {last7DaysData[selectedBar].date.toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                  })}
                  )
                </Text>
                <Pressable onPress={() => setSelectedBar(null)}>
                  <Ionicons name="close" size={16} color="rgba(255,255,255,0.4)" />
                </Pressable>
              </View>

              <View style={s.detailsGrid}>
                <View style={s.detailStatBox}>
                  <Text style={s.detailStatLabel}>Calories</Text>
                  <Text style={[s.detailStatVal, { color: ACCENT }]}>
                    {last7DaysData[selectedBar].calories} <Text style={{ fontSize: 10, color: TEXT_TERTIARY }}>kcal</Text>
                  </Text>
                </View>
                <View style={s.detailStatBox}>
                  <Text style={[s.detailStatLabel, { color: PROTEIN }]}>Protein</Text>
                  <Text style={s.detailStatVal}>{last7DaysData[selectedBar].protein}g</Text>
                </View>
                <View style={s.detailStatBox}>
                  <Text style={[s.detailStatLabel, { color: CARBS }]}>Carbs</Text>
                  <Text style={s.detailStatVal}>{last7DaysData[selectedBar].carbs}g</Text>
                </View>
                <View style={s.detailStatBox}>
                  <Text style={[s.detailStatLabel, { color: FAT }]}>Fat</Text>
                  <Text style={s.detailStatVal}>{last7DaysData[selectedBar].fat}g</Text>
                </View>
              </View>
            </Card>
          </Animated.View>
        )}

        {/* ── Weekly Summaries Grid ── */}
        <Animated.View entering={FadeInDown.delay(180).duration(400)} style={s.gridSection}>
          <Text style={s.sectionTitle}>Weekly Stats Summary</Text>
          <View style={s.summaryGrid}>
            <Card style={s.summaryCard}>
              <Ionicons name="flame-outline" size={18} color={ACCENT} />
              <Text style={s.summaryLabel}>Weekly Average</Text>
              <Text style={s.summaryValue}>{averages.avgCal} kcal</Text>
            </Card>
            <Card style={s.summaryCard}>
              <Ionicons name="checkmark-circle-outline" size={18} color={ACCENT} />
              <Text style={s.summaryLabel}>Goal Success</Text>
              <Text style={s.summaryValue}>{averages.successRate}% days</Text>
            </Card>
            <Card style={s.summaryCard}>
              <Ionicons name="calendar-outline" size={18} color={ACCENT} />
              <Text style={s.summaryLabel}>Days Logged</Text>
              <Text style={s.summaryValue}>{averages.activeDays} / 7 days</Text>
            </Card>
          </View>
        </Animated.View>

        {/* ── Macro Energy Distribution Share Segment Bar ── */}
        <Animated.View entering={FadeInDown.delay(260).duration(400)}>
          <Card style={s.shareCard}>
            <Text style={s.shareCardTitle}>Macro Energy Distribution</Text>
            <Text style={s.shareCardSub}>Percentage of weekly calories contributed by each macro</Text>

            {/* Segment Stacked Bar */}
            <View style={s.stackedBarContainer}>
              <View style={[s.stackedSegment, { flex: macroEnergyDistribution.proteinShare || 1, backgroundColor: PROTEIN }]} />
              <View style={[s.stackedSegment, { flex: macroEnergyDistribution.carbsShare || 1, backgroundColor: CARBS }]} />
              <View style={[s.stackedSegment, { flex: macroEnergyDistribution.fatShare || 1, backgroundColor: FAT }]} />
            </View>

            {/* Segment Labels Grid */}
            <View style={s.segmentLabelsGrid}>
              <View style={s.segmentLabelRow}>
                <View style={[s.segmentIndicatorDot, { backgroundColor: PROTEIN }]} />
                <Text style={s.segmentLabelText}>Protein ({macroEnergyDistribution.proteinShare}%)</Text>
              </View>
              <View style={s.segmentLabelRow}>
                <View style={[s.segmentIndicatorDot, { backgroundColor: CARBS }]} />
                <Text style={s.segmentLabelText}>Carbs ({macroEnergyDistribution.carbsShare}%)</Text>
              </View>
              <View style={s.segmentLabelRow}>
                <View style={[s.segmentIndicatorDot, { backgroundColor: FAT }]} />
                <Text style={s.segmentLabelText}>Fat ({macroEnergyDistribution.fatShare}%)</Text>
              </View>
            </View>
          </Card>
        </Animated.View>
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
    gap: 4,
  },
  title: { fontSize: 24, fontWeight: '800', color: '#fff', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: TEXT_SECONDARY },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, gap: 16 },

  // Chart
  chartCard: { padding: 18, backgroundColor: SURFACE },
  chartCardHeader: { gap: 4, marginBottom: 18 },
  chartCardTitle: { fontSize: 15, fontWeight: '700', color: '#fff' },
  chartCardSub: { fontSize: 11.5, color: TEXT_TERTIARY },
  graphPlotContainer: {
    flexDirection: 'row',
    height: 180,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 10,
  },
  barColumn: {
    alignItems: 'center',
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  barWrapper: {
    width: 14,
    height: '80%',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    position: 'relative',
  },
  barFill: {
    width: '100%',
    borderRadius: 6,
  },
  goalTargetLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderStyle: 'dashed',
  },
  barLabel: { fontSize: 10.5, color: TEXT_TERTIARY, marginTop: 8, fontWeight: '600' },

  // Tooltip
  tooltip: {
    position: 'absolute',
    top: -30,
    backgroundColor: '#fff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    zIndex: 999,
  },
  tooltipText: { color: '#000', fontSize: 10, fontWeight: '800' },
  tooltipArrow: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 4,
    borderRightWidth: 4,
    borderTopWidth: 4,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#fff',
    alignSelf: 'center',
    marginTop: 0,
  },

  // Details panel
  detailsCard: { gap: 12, backgroundColor: SURFACE },
  detailsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailsTitle: { fontSize: 13, fontWeight: '700', color: TEXT_SECONDARY },
  detailsGrid: { flexDirection: 'row', gap: 8 },
  detailStatBox: {
    flex: 1,
    padding: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    gap: 3,
  },
  detailStatLabel: { fontSize: 10.5, color: TEXT_TERTIARY, fontWeight: '600' },
  detailStatVal: { fontSize: 14, fontWeight: '800', color: '#fff' },

  // Summary Grid
  gridSection: { gap: 10 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: TEXT_TERTIARY,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  summaryGrid: { flexDirection: 'row', gap: 8 },
  summaryCard: { flex: 1, padding: 12, gap: 4, backgroundColor: SURFACE },
  summaryLabel: { fontSize: 10.5, color: TEXT_TERTIARY, fontWeight: '600' },
  summaryValue: { fontSize: 15, color: '#fff', fontWeight: '800' },

  // Energy distribution stacked bar
  shareCard: { gap: 12, backgroundColor: SURFACE },
  shareCardTitle: { fontSize: 15, fontWeight: '700', color: '#fff' },
  shareCardSub: { fontSize: 11.5, color: TEXT_SECONDARY, lineHeight: 16 },
  stackedBarContainer: {
    height: 14,
    borderRadius: 999,
    overflow: 'hidden',
    flexDirection: 'row',
    marginTop: 6,
  },
  stackedSegment: {
    height: '100%',
  },
  segmentLabelsGrid: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  segmentLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  segmentIndicatorDot: { width: 8, height: 8, borderRadius: 999 },
  segmentLabelText: { fontSize: 11, color: TEXT_SECONDARY, fontWeight: '600' },
})
