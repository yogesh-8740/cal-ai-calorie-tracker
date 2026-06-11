import React, { useState } from 'react'
import {
  View,
  ScrollView,
  StyleSheet,
  Pressable,
  TextInput,
  DeviceEventEmitter,
  Dimensions,
} from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated'
import { useNutrition } from '@/contexts/NutritionContext'
import { Text } from '@/components/ui/Text'
import { Card } from '@/components/ui/Card'
import { AlertModal } from '@/components/ui/AppModal'
import SettingsRow from '@/components/ui/SettingsRow'
import { useSubscription } from '@/contexts/SubscriptionContext'
import { logoutRevenueCat } from '@/lib/purchases'
import { supabase, isSupabaseEnabled } from '@/lib/supabase'
import { track } from '@/lib/analytics'
import {
  ACCENT,
  ACCENT_BORDER,
  ACCENT_DIM,
  BG,
  SURFACE,
  SURFACE2,
  BORDER,
  TEXT_PRIMARY,
  TEXT_SECONDARY,
  TEXT_TERTIARY,
  PROTEIN,
  CARBS,
  FAT,
} from '@/lib/theme'
import { TAB_BAR_CLEARANCE } from '@/components/TabBar'
import { useToast } from '@/contexts/ToastContext'

const { width: SW } = Dimensions.get('window')

export default function ProfileScreen() {
  const insets = useSafeAreaInsets()
  const { isPremium, customerInfo } = useSubscription()
  const { showToast } = useToast()

  const {
    dailyCalorieGoal,
    macroGoals,
    weightLogs,
    streak,
    updateGoals,
    logWeight,
    clearAllData,
  } = useNutrition()

  const [signOutModal, setSignOutModal] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [errorModal, setErrorModal] = useState<string | null>(null)

  // Edit Goal states
  const [isEditingGoals, setIsEditingGoals] = useState(false)
  const [editCals, setEditCals] = useState(String(dailyCalorieGoal))
  const [editProtein, setEditProtein] = useState(String(macroGoals.protein))
  const [editCarbs, setEditCarbs] = useState(String(macroGoals.carbs))
  const [editFat, setEditFat] = useState(String(macroGoals.fat))

  // Edit Weight states
  const [inputWeight, setInputWeight] = useState('')

  const expiryMs = customerInfo?.entitlements.active['premium']?.expirationDate
  const expiryDate = expiryMs
    ? new Date(expiryMs).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    : null

  // Save modified calorie and macro targets
  const handleSaveGoals = async () => {
    const cals = Number(editCals)
    const prot = Number(editProtein)
    const carb = Number(editCarbs)
    const f = Number(editFat)

    if (isNaN(cals) || cals < 800 || cals > 8000) {
      showToast('Daily calorie budget must be between 800 and 8000 kcal!', 'error')
      return
    }
    if (isNaN(prot) || isNaN(carb) || isNaN(f)) {
      showToast('Macros must be valid numbers!', 'error')
      return
    }

    await updateGoals(cals, { protein: prot, carbs: carb, fat: f })
    setIsEditingGoals(false)
    showToast('Goals updated successfully!', 'success')
  }

  // Log weight point
  const handleLogWeight = async () => {
    const weightVal = Number(inputWeight)
    if (isNaN(weightVal) || weightVal <= 20 || weightVal > 400) {
      showToast('Please enter a valid weight between 20kg and 400kg!', 'error')
      return
    }

    await logWeight(weightVal)
    setInputWeight('')
    showToast(`Logged weight: ${weightVal} kg!`, 'success')
  }

  // Weight trend calculation
  const weightTrend = React.useMemo(() => {
    if (weightLogs.length < 2) return null
    const latest = weightLogs[0].weight
    const previous = weightLogs[1].weight
    const diff = latest - previous
    return {
      diff: Number(diff.toFixed(1)),
      direction: diff < 0 ? 'down' : diff > 0 ? 'up' : 'stable',
    }
  }, [weightLogs])

  async function handleSignOut() {
    setSigningOut(true)
    try {
      track('logout')
      await clearAllData()
      DeviceEventEmitter.emit('guest_session_changed', false)
      if (isSupabaseEnabled) {
        await logoutRevenueCat()
        await supabase.auth.signOut()
      }
    } catch (e: any) {
      setErrorModal(e?.message ?? 'Sign out failed. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  const adjustBrightness = (hex: string, amount: number) => {
    const num = parseInt(hex.replace('#', ''), 16)
    const r = Math.max(0, Math.min(255, (num >> 16) + amount))
    const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amount))
    const b = Math.max(0, Math.min(255, (num & 0xff) + amount))
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)
  }

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      {/* ── Header ── */}
      <View style={[s.header, { paddingTop: insets.top + 14 }]}>
        <Text style={s.title}>My Profile</Text>
        <Text style={s.subtitle}>Configure targets and review physical milestones</Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          s.container,
          { paddingBottom: TAB_BAR_CLEARANCE + 40 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Avatar Profile card */}
        <Animated.View entering={FadeInDown.duration(400)}>
          <Card style={s.heroCard}>
            <LinearGradient
              colors={['rgba(255,255,255,0.06)', 'rgba(255,255,255,0.01)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFillObject}
            />
            <View style={s.avatarWrap}>
              <Text style={s.avatarText}>AQ</Text>
              <View style={s.premiumBadgeDot}>
                <Ionicons name="sparkles" size={10} color="#000" />
              </View>
            </View>
            <Text style={s.name}>Avery Quinn</Text>
            <Text style={s.email}>avery.quinn@calai.co</Text>
            <View style={s.streakRow}>
              <Ionicons name="flame" size={16} color={ACCENT} />
              <Text style={s.streakText}>{streak} Day Logging Streak</Text>
            </View>
          </Card>
        </Animated.View>

        {/* Upgrade Premium Card */}
        {isPremium ? (
          <Animated.View entering={FadeInDown.delay(100).duration(400)}>
            <Card style={[s.planCard, { borderColor: ACCENT_BORDER }]}>
              <View style={s.planTop}>
                <View style={s.planBadge}>
                  <Ionicons name="sparkles" size={11} color="#000" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.planTitle}>Premium Lifetime Member</Text>
                  <Text style={s.planSub}>Unlimited AI food recognition scans active</Text>
                </View>
              </View>
            </Card>
          </Animated.View>
        ) : (
          <Animated.View entering={FadeInDown.delay(100).duration(400)}>
            <Pressable onPress={() => router.push('/upgrade')} style={s.upgradeCard}>
              <LinearGradient
                colors={[ACCENT, adjustBrightness(ACCENT, -25)]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFillObject}
              />
              <Ionicons name="sparkles" size={16} color="#000" />
              <View style={{ flex: 1 }}>
                <Text style={s.upgradeTitle}>Upgrade to Cal.AI Pro</Text>
                <Text style={s.upgradeSub}>Get 100% accurate AI food segmentations and zero limits.</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#000" />
            </Pressable>
          </Animated.View>
        )}

        {/* ── Goals Settings Configuration Panel ── */}
        <Animated.View entering={FadeInDown.delay(180).duration(400)}>
          <Card style={s.goalsCard}>
            <View style={s.goalsHeader}>
              <View style={{ gap: 2 }}>
                <Text style={s.goalsTitle}>Nutrition Goals</Text>
                <Text style={s.goalsSub}>Your daily caloric and macronutrient budgets</Text>
              </View>
              <Pressable
                onPress={() => {
                  if (isEditingGoals) {
                    handleSaveGoals()
                  } else {
                    setEditCals(String(dailyCalorieGoal))
                    setEditProtein(String(macroGoals.protein))
                    setEditCarbs(String(macroGoals.carbs))
                    setEditFat(String(macroGoals.fat))
                    setIsEditingGoals(true)
                  }
                }}
                style={[s.editGoalsBtn, isEditingGoals && { backgroundColor: ACCENT }]}
              >
                <Text style={[s.editGoalsBtnText, isEditingGoals && { color: '#000' }]}>
                  {isEditingGoals ? 'Save' : 'Edit'}
                </Text>
              </Pressable>
            </View>

            {isEditingGoals ? (
              <View style={s.goalsForm}>
                <View style={s.formField}>
                  <Text style={s.fieldLabel}>Daily Calorie Budget (kcal)</Text>
                  <TextInput
                    value={editCals}
                    onChangeText={setEditCals}
                    keyboardType="numeric"
                    style={s.formInput}
                  />
                </View>

                <View style={s.formMacroRow}>
                  <View style={[s.formField, { flex: 1 }]}>
                    <Text style={[s.fieldLabel, { color: PROTEIN }]}>Protein (g)</Text>
                    <TextInput
                      value={editProtein}
                      onChangeText={setEditProtein}
                      keyboardType="numeric"
                      style={s.formInput}
                    />
                  </View>
                  <View style={[s.formField, { flex: 1 }]}>
                    <Text style={[s.fieldLabel, { color: CARBS }]}>Carbs (g)</Text>
                    <TextInput
                      value={editCarbs}
                      onChangeText={setEditCarbs}
                      keyboardType="numeric"
                      style={s.formInput}
                    />
                  </View>
                  <View style={[s.formField, { flex: 1 }]}>
                    <Text style={[s.fieldLabel, { color: FAT }]}>Fat (g)</Text>
                    <TextInput
                      value={editFat}
                      onChangeText={setEditFat}
                      keyboardType="numeric"
                      style={s.formInput}
                    />
                  </View>
                </View>
              </View>
            ) : (
              <View style={s.goalsDisplayRow}>
                <View style={s.displayBox}>
                  <Text style={s.displayLabel}>Calories</Text>
                  <Text style={[s.displayVal, { color: ACCENT }]}>{dailyCalorieGoal}</Text>
                  <Text style={s.displaySub}>kcal / day</Text>
                </View>
                <View style={s.displayBox}>
                  <Text style={[s.displayLabel, { color: PROTEIN }]}>Protein</Text>
                  <Text style={s.displayVal}>{macroGoals.protein}g</Text>
                  <Text style={s.displaySub}>{macroGoals.protein * 4} kcal</Text>
                </View>
                <View style={s.displayBox}>
                  <Text style={[s.displayLabel, { color: CARBS }]}>Carbs</Text>
                  <Text style={s.displayVal}>{macroGoals.carbs}g</Text>
                  <Text style={s.displaySub}>{macroGoals.carbs * 4} kcal</Text>
                </View>
                <View style={s.displayBox}>
                  <Text style={[s.displayLabel, { color: FAT }]}>Fats</Text>
                  <Text style={s.displayVal}>{macroGoals.fat}g</Text>
                  <Text style={s.displaySub}>{macroGoals.fat * 9} kcal</Text>
                </View>
              </View>
            )}
          </Card>
        </Animated.View>

        {/* ── Weight Logger & History Card ── */}
        <Animated.View entering={FadeInDown.delay(260).duration(400)}>
          <Card style={s.weightCard}>
            <View style={s.weightCardHeader}>
              <View style={{ gap: 2 }}>
                <Text style={s.weightCardTitle}>Weight Log Tracker</Text>
                {weightTrend ? (
                  <Text style={s.weightTrendText}>
                    Trend:{' '}
                    <Text style={{ fontWeight: '700', color: weightTrend.direction === 'down' ? ACCENT : '#f87171' }}>
                      {weightTrend.direction === 'down' ? 'Dropped ' : 'Gained '}
                      {Math.abs(weightTrend.diff)} kg
                    </Text>{' '}
                    since last entry
                  </Text>
                ) : (
                  <Text style={s.weightCardSub}>Log your weight points to chart consistency</Text>
                )}
              </View>
            </View>

            {/* Quick Log Row */}
            <View style={s.weightInputRow}>
              <TextInput
                value={inputWeight}
                onChangeText={setInputWeight}
                placeholder="Log Weight (e.g. 78.5)"
                placeholderTextColor="rgba(255,255,255,0.2)"
                keyboardType="numeric"
                style={s.weightInput}
              />
              <Pressable
                onPress={handleLogWeight}
                style={({ pressed }) => [s.weightBtn, pressed && { opacity: 0.85 }]}
              >
                <Text style={s.weightBtnText}>Add</Text>
              </Pressable>
            </View>

            {/* Weight history table list */}
            <View style={s.weightHistorySection}>
              <Text style={s.historyTitle}>Weight Logs History</Text>
              {weightLogs.length === 0 ? (
                <Text style={s.emptyHistoryText}>No weight logs recorded yet.</Text>
              ) : (
                <View style={s.historyTable}>
                  {weightLogs.slice(0, 3).map((w, index) => (
                    <View key={w.id} style={[s.historyRow, index < 2 && s.historyDivider]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Ionicons name="scale-outline" size={14} color={ACCENT} />
                        <Text style={s.historyWeightVal}>{w.weight} kg</Text>
                      </View>
                      <Text style={s.historyDate}>
                        {new Date(w.timestamp).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </Card>
        </Animated.View>

        {/* Legal Options Settings Card */}
        <Animated.View entering={FadeInDown.delay(320).duration(400)}>
          <Text style={s.legalSectionTitle}>Legal & Options</Text>
          <Card compact style={s.sectionCard}>
            <SettingsRow icon="help-buoy-outline" label="Support Services" onPress={() => router.push('/support')} />
            <SettingsRow icon="document-text-outline" label="Privacy Agreement" onPress={() => router.push('/privacy')} />
            <SettingsRow icon="shield-checkmark-outline" label="Terms of Service" onPress={() => router.push('/terms')} last={true} />
          </Card>
        </Animated.View>

        {/* Sign Out Action Button */}
        <Pressable
          onPress={() => setSignOutModal(true)}
          disabled={signingOut}
          style={({ pressed }) => [s.signOutBtn, (pressed || signingOut) && { opacity: 0.72 }]}
        >
          <Ionicons name="log-out-outline" size={17} color="rgba(255,255,255,0.4)" />
          <Text style={s.signOutText}>{signingOut ? 'Signing out…' : 'Reset / Sign Out'}</Text>
        </Pressable>

        <AlertModal
          visible={signOutModal}
          title="Sign out"
          message="This will clear your local logs and reset your Guest Session."
          buttons={[
            { text: 'Cancel', style: 'cancel', onPress: () => setSignOutModal(false) },
            { text: 'Reset Session', style: 'destructive', onPress: () => { setSignOutModal(false); handleSignOut() } },
          ]}
          onDismiss={() => setSignOutModal(false)}
        />

        <AlertModal
          visible={!!errorModal}
          title="Error"
          message={errorModal ?? ''}
          buttons={[{ text: 'OK', onPress: () => setErrorModal(null) }]}
          onDismiss={() => setErrorModal(null)}
        />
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
  container: { paddingHorizontal: 16, paddingTop: 16, gap: 16 },

  // Hero Card
  heroCard: {
    overflow: 'hidden',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 20,
    backgroundColor: SURFACE,
  },
  avatarWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginBottom: 4,
    position: 'relative',
  },
  avatarText: { fontSize: 22, fontWeight: '800', color: '#fff' },
  premiumBadgeDot: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 20, fontWeight: '800', color: TEXT_PRIMARY, letterSpacing: -0.4 },
  email: { fontSize: 12.5, color: TEXT_SECONDARY },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, backgroundColor: SURFACE2, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  streakText: { fontSize: 11.5, color: ACCENT, fontWeight: '700' },

  // Lifetime Pro Plan
  planCard: {
    borderWidth: 1,
    paddingVertical: 12,
    backgroundColor: SURFACE,
  },
  planTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  planBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ACCENT,
  },
  planTitle: { color: ACCENT, fontSize: 14, fontWeight: '700' },
  planSub: { color: TEXT_SECONDARY, fontSize: 11.5, marginTop: 1 },

  upgradeCard: {
    height: 66,
    borderRadius: 16,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
  },
  upgradeTitle: { color: '#000', fontSize: 14.5, fontWeight: '800' },
  upgradeSub: { color: 'rgba(0,0,0,0.6)', fontSize: 11.5, marginTop: 1, fontWeight: '600', maxWidth: SW * 0.7 },

  // Goals
  goalsCard: { gap: 14, backgroundColor: SURFACE },
  goalsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  goalsTitle: { fontSize: 15, fontWeight: '700', color: '#fff' },
  goalsSub: { fontSize: 11.5, color: TEXT_SECONDARY },
  editGoalsBtn: {
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: SURFACE2,
  },
  editGoalsBtnText: { color: ACCENT, fontSize: 11.5, fontWeight: '700' },
  goalsDisplayRow: { flexDirection: 'row', gap: 6 },
  displayBox: { flex: 1, backgroundColor: SURFACE2, padding: 8, borderRadius: 10, alignItems: 'center', gap: 3 },
  displayLabel: { fontSize: 10.5, color: TEXT_TERTIARY, fontWeight: '700', textTransform: 'uppercase' },
  displayVal: { fontSize: 16, fontWeight: '800', color: '#fff' },
  displaySub: { fontSize: 10, color: TEXT_TERTIARY },

  // Goals Form
  goalsForm: { gap: 10 },
  formField: { gap: 6 },
  fieldLabel: { fontSize: 10.5, fontWeight: '700', color: TEXT_SECONDARY },
  formInput: {
    height: 38,
    backgroundColor: SURFACE2,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 8,
    paddingHorizontal: 10,
    color: '#fff',
    fontSize: 13.5,
  },
  formMacroRow: { flexDirection: 'row', gap: 8 },

  // Weight
  weightCard: { gap: 12, backgroundColor: SURFACE },
  weightCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  weightCardTitle: { fontSize: 15, fontWeight: '700', color: '#fff' },
  weightCardSub: { fontSize: 11.5, color: TEXT_SECONDARY },
  weightTrendText: { fontSize: 11.5, color: TEXT_SECONDARY },
  weightInputRow: { flexDirection: 'row', gap: 8 },
  weightInput: {
    flex: 1,
    height: 38,
    backgroundColor: SURFACE2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 12,
    color: '#fff',
    fontSize: 13.5,
  },
  weightBtn: {
    backgroundColor: ACCENT,
    width: 68,
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weightBtnText: { fontSize: 13, fontWeight: '800', color: '#000' },
  weightHistorySection: { gap: 8, marginTop: 4 },
  historyTitle: { fontSize: 11, fontWeight: '700', color: TEXT_TERTIARY, textTransform: 'uppercase', letterSpacing: 0.5 },
  emptyHistoryText: { fontSize: 12, color: TEXT_TERTIARY, fontStyle: 'italic' },
  historyTable: { backgroundColor: SURFACE2, borderRadius: 10, paddingVertical: 4, overflow: 'hidden' },
  historyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 9 },
  historyDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: BORDER },
  historyWeightVal: { fontSize: 13.5, fontWeight: '700', color: '#fff' },
  historyDate: { fontSize: 11, color: TEXT_TERTIARY },

  // Legal
  legalSectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: TEXT_TERTIARY,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 6,
    marginBottom: -4,
  },
  sectionCard: { padding: 0, overflow: 'hidden' },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    marginTop: 8,
  },
  signOutText: { color: 'rgba(255,255,255,0.4)', fontSize: 13.5, fontWeight: '600' },
})
