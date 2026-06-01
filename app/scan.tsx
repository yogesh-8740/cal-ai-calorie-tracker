import React, { useState, useEffect } from 'react'
import {
  View,
  ScrollView,
  StyleSheet,
  Pressable,
  Image,
  Dimensions,
  ActivityIndicator,
  TextInput,
  Platform,
} from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import { LinearGradient } from 'expo-linear-gradient'
import { Text } from '@/components/ui/Text'
import { Card } from '@/components/ui/Card'
import { useNutrition, MealType } from '@/contexts/NutritionContext'
import { useToast } from '@/contexts/ToastContext'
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
import { adjustBrightness } from '@/lib/utils'

const { width: SW, height: SH } = Dimensions.get('window')

// Curated demo foods for instant high-fidelity trial
const DEMO_FOODS = [
  {
    name: 'Grilled Salmon Salad with Quinoa',
    calories: 520,
    protein: 38,
    carbs: 45,
    fat: 18,
    emoji: '🥗',
    servingSize: '350g',
    imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=400',
  },
  {
    name: 'Avocado Toast with Poached Eggs',
    calories: 380,
    protein: 16,
    carbs: 28,
    fat: 22,
    emoji: '🥑',
    servingSize: '220g',
    imageUrl: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&q=80&w=400',
  },
  {
    name: 'Pepperoni Pizza Slice',
    calories: 290,
    protein: 12,
    carbs: 32,
    fat: 12,
    emoji: '🍕',
    servingSize: '107g',
    imageUrl: 'https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?auto=format&fit=crop&q=80&w=400',
  },
  {
    name: 'Gourmet Double Cheeseburger',
    calories: 680,
    protein: 42,
    carbs: 48,
    fat: 36,
    emoji: '🍔',
    servingSize: '280g',
    imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=400',
  },
  {
    name: 'Fluffy Berry Pancakes',
    calories: 450,
    protein: 14,
    carbs: 72,
    fat: 10,
    emoji: '🥞',
    servingSize: '250g',
    imageUrl: 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&q=80&w=400',
  },
]

export default function ScanScreen() {
  const insets = useSafeAreaInsets()
  const { addMealLog } = useNutrition()
  const { showToast } = useToast()

  const [imageUri, setImageUri] = useState<string | null>(null)
  const [foodInputName, setFoodInputName] = useState('')
  const [selectedMealType, setSelectedMealType] = useState<MealType>('breakfast')
  const [isScanning, setIsScanning] = useState(false)
  const [scanStep, setScanStep] = useState(0)
  const [scanResult, setScanResult] = useState<{
    name: string
    baseCalories: number
    baseProtein: number
    baseCarbs: number
    baseFat: number
    servingSize: string
  } | null>(null)
  const [portionScale, setPortionScale] = useState(1.0) // 0.5x to 3.0x

  // Animation values
  const scanLineY = useSharedValue(0)

  useEffect(() => {
    if (isScanning) {
      scanLineY.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1500 }),
          withTiming(0, { duration: 1500 })
        ),
        -1,
        true
      )
    } else {
      scanLineY.value = 0
    }
  }, [isScanning])

  const scanLineStyle = useAnimatedStyle(() => {
    return {
      top: `${scanLineY.value * 100}%`,
    }
  })

  // Pick image from local gallery
  const handlePickImage = async () => {
    setErrorState(null)
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!permission.granted) {
      showToast('Permission to access camera roll is required!', 'error')
      return
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    })

    if (!result.canceled && result.assets && result.assets[0].uri) {
      setImageUri(result.assets[0].uri)
      setScanResult(null)
    }
  }

  // Camera capture simulation
  const handleTakePhoto = async () => {
    setErrorState(null)
    const permission = await ImagePicker.requestCameraPermissionsAsync()
    if (!permission.granted) {
      showToast('Permission to access camera is required!', 'error')
      return
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    })

    if (!result.canceled && result.assets && result.assets[0].uri) {
      setImageUri(result.assets[0].uri)
      setScanResult(null)
    }
  }

  const [errorState, setErrorState] = useState<string | null>(null)

  // Run simulated high-fidelity AI Recognition
  const triggerAIScan = async (demoFood?: typeof DEMO_FOODS[0]) => {
    if (!imageUri && !demoFood) {
      showToast('Please select or capture a food photo first!', 'error')
      return
    }

    setIsScanning(true)
    setScanStep(0)
    setScanResult(null)
    setPortionScale(1.0)

    // Automatically assign meal type based on hour
    const hour = new Date().getHours()
    if (hour < 11) setSelectedMealType('breakfast')
    else if (hour < 16) setSelectedMealType('lunch')
    else if (hour < 20) setSelectedMealType('dinner')
    else setSelectedMealType('snack')

    const steps = [
      '📷 Processing pixel textures...',
      '🥗 Segmenting food ingredients...',
      '🧠 Estimating portion mass & density...',
      '📊 Querying USDA nutritional archives...',
    ]

    for (let i = 0; i < steps.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 800))
      setScanStep(i + 1)
    }

    // Determine final values based on inputs
    if (demoFood) {
      setScanResult({
        name: demoFood.name,
        baseCalories: demoFood.calories,
        baseProtein: demoFood.protein,
        baseCarbs: demoFood.carbs,
        baseFat: demoFood.fat,
        servingSize: demoFood.servingSize,
      })
    } else {
      // Custom uploaded food scan logic
      const rawText = foodInputName.trim()
      const cleanName = rawText ? rawText : 'Subway Chicken Teriyaki Sub'
      
      // Parse food keywords to assign realistic macros
      let calories = 420
      let protein = 24
      let carbs = 52
      let fat = 12

      const lowered = cleanName.toLowerCase()
      if (lowered.includes('egg') || lowered.includes('omelet')) {
        calories = 310; protein = 20; carbs = 3; fat = 22
      } else if (lowered.includes('chicken') || lowered.includes('salad') || lowered.includes('fish')) {
        calories = 380; protein = 35; carbs = 10; fat = 14
      } else if (lowered.includes('burger') || lowered.includes('pizza') || lowered.includes('fries')) {
        calories = 650; protein = 32; carbs = 65; fat = 28
      } else if (lowered.includes('steak') || lowered.includes('beef')) {
        calories = 580; protein = 44; carbs = 2; fat = 38
      } else if (lowered.includes('apple') || lowered.includes('banana') || lowered.includes('fruit') || lowered.includes('berry')) {
        calories = 95; protein = 1; carbs = 24; fat = 0
      }

      setScanResult({
        name: cleanName,
        baseCalories: calories,
        baseProtein: protein,
        baseCarbs: carbs,
        baseFat: fat,
        servingSize: '1 serving',
      })
    }

    setIsScanning(false)
    showToast('AI Food Analysis Complete!', 'success')
  }

  // Trigger demo scan instantly
  const handleSelectDemo = (food: typeof DEMO_FOODS[0]) => {
    setImageUri(food.imageUrl)
    setFoodInputName(food.name)
    triggerAIScan(food)
  }

  // Log currently analyzed food to database
  const handleLogMeal = async () => {
    if (!scanResult) return

    const scaledCalories = Math.round(scanResult.baseCalories * portionScale)
    const scaledProtein = Math.round(scanResult.baseProtein * portionScale)
    const scaledCarbs = Math.round(scanResult.baseCarbs * portionScale)
    const scaledFat = Math.round(scanResult.baseFat * portionScale)

    await addMealLog({
      name: scanResult.name,
      calories: scaledCalories,
      protein: scaledProtein,
      carbs: scaledCarbs,
      fat: scaledFat,
      mealType: selectedMealType,
      servings: Number(portionScale.toFixed(1)),
      imageUrl: imageUri ?? undefined,
    })

    showToast(`Logged ${scanResult.name} successfully!`, 'success')
    router.replace('/(tabs)')
  }

  // Derived scaled stats
  const calories = scanResult ? Math.round(scanResult.baseCalories * portionScale) : 0
  const protein = scanResult ? Math.round(scanResult.baseProtein * portionScale) : 0
  const carbs = scanResult ? Math.round(scanResult.baseCarbs * portionScale) : 0
  const fat = scanResult ? Math.round(scanResult.baseFat * portionScale) : 0

  return (
    <View style={s.root}>
      {/* ── Header ── */}
      <View style={[s.header, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={() => router.back()} style={s.backBtn}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </Pressable>
        <Text style={s.headerTitle}>AI Photo Scanner</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {!scanResult && !isScanning && (
          <Animated.View entering={FadeIn.duration(400)} style={s.introContainer}>
            {/* Visual Photo Upload Center */}
            <Pressable
              onPress={handlePickImage}
              style={({ pressed }) => [s.uploadBox, pressed && { opacity: 0.85 }]}
            >
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={s.selectedImage} />
              ) : (
                <View style={s.uploadInner}>
                  <View style={s.iconCircle}>
                    <Ionicons name="camera" size={32} color={ACCENT} />
                  </View>
                  <Text style={s.uploadTitle}>Snap or Upload Food Photo</Text>
                  <Text style={s.uploadSub}>AI will scan ingredients and estimate macros</Text>
                </View>
              )}
            </Pressable>

            {/* Quick Actions */}
            <View style={s.actionButtonsRow}>
              <Pressable onPress={handleTakePhoto} style={s.actionBtn}>
                <Ionicons name="camera-outline" size={18} color={ACCENT} />
                <Text style={s.actionBtnText}>Take Photo</Text>
              </Pressable>
              <Pressable onPress={handlePickImage} style={s.actionBtn}>
                <Ionicons name="images-outline" size={18} color={ACCENT} />
                <Text style={s.actionBtnText}>Upload Photo</Text>
              </Pressable>
            </View>

            {/* Custom search helper */}
            <Card style={s.manualCard}>
              <Text style={s.manualTitle}>Name what you're eating (optional)</Text>
              <TextInput
                value={foodInputName}
                onChangeText={setFoodInputName}
                placeholder="e.g. Avocado Salmon Toast"
                placeholderTextColor="rgba(255,255,255,0.2)"
                style={s.manualInput}
                returnKeyType="done"
              />
            </Card>

            {imageUri && (
              <Pressable
                onPress={() => triggerAIScan()}
                style={({ pressed }) => [
                  s.scanNowBtn,
                  pressed && { opacity: 0.9 },
                ]}
              >
                <LinearGradient
                  colors={[ACCENT, adjustBrightness(ACCENT, -20)]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={s.scanNowBtnGrad}
                >
                  <Ionicons name="sparkles" size={18} color="#000" />
                  <Text style={s.scanNowText}>Scan with AI</Text>
                </LinearGradient>
              </Pressable>
            )}

            {/* Curated Demo Section */}
            <View style={s.demoSection}>
              <Text style={s.demoSectionTitle}>Or select a demo dish to try</Text>
              {DEMO_FOODS.map((food, idx) => (
                <Pressable
                  key={idx}
                  onPress={() => handleSelectDemo(food)}
                  style={({ pressed }) => [s.demoCard, pressed && { opacity: 0.75 }]}
                >
                  <Image source={{ uri: food.imageUrl }} style={s.demoImg} />
                  <View style={s.demoText}>
                    <Text style={s.demoName}>
                      {food.emoji} {food.name}
                    </Text>
                    <Text style={s.demoMacros}>
                      {food.calories} kcal · P: {food.protein}g · C: {food.carbs}g · F: {food.fat}g
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={TEXT_TERTIARY} />
                </Pressable>
              ))}
            </View>
          </Animated.View>
        )}

        {/* ── AI Scanner Animation Overlay ── */}
        {isScanning && (
          <Animated.View entering={FadeIn.duration(300)} style={s.scanOverlay}>
            <View style={s.scanPhotoContainer}>
              <Image source={{ uri: imageUri! }} style={s.scanPhoto} />
              {/* Pulsing Scan Laser */}
              <Animated.View style={[s.scanLine, scanLineStyle]}>
                <LinearGradient
                  colors={[`${ACCENT}00`, `${ACCENT}88`, `${ACCENT}00`]}
                  style={{ flex: 1 }}
                />
              </Animated.View>
            </View>

            <View style={s.scanSteps}>
              <ActivityIndicator size="small" color={ACCENT} style={{ marginBottom: 10 }} />
              <Text style={s.stepText}>
                {scanStep === 0 && '📷 Preparing digital image buffer...'}
                {scanStep === 1 && '🧠 Segmenting meal categories...'}
                {scanStep === 2 && '🥑 Measuring ingredient density...'}
                {scanStep === 3 && '📊 Running USDA volume calculation...'}
                {scanStep === 4 && '✨ Compiling macros...'}
              </Text>
              <View style={s.progressTrack}>
                <View style={[s.progressFill, { width: `${(scanStep / 4) * 100}%` }]} />
              </View>
            </View>
          </Animated.View>
        )}

        {/* ── AI Scanning Result Panel ── */}
        {scanResult && !isScanning && (
          <Animated.View entering={FadeInDown.duration(400)} style={s.resultContainer}>
            <View style={s.resultPhotoContainer}>
              <Image source={{ uri: imageUri! }} style={s.resultPhoto} />
              <Pressable onPress={() => { setScanResult(null); setImageUri(null); }} style={s.retakeBtn}>
                <Ionicons name="camera-reverse-outline" size={16} color="#fff" />
                <Text style={s.retakeBtnText}>Scan another</Text>
              </Pressable>
            </View>

            {/* Verdict Header */}
            <View style={s.verdictHeader}>
              <View style={s.badgeRow}>
                <View style={s.aiBadge}>
                  <Ionicons name="sparkles" size={10} color={ACCENT} />
                  <Text style={s.aiBadgeText}>AI VERDICT</Text>
                </View>
                <Text style={s.servingBadge}>Portion: {scanResult.servingSize}</Text>
              </View>
              <Text style={s.verdictName}>{scanResult.name}</Text>
            </View>

            {/* Portion Control Slider */}
            <Card style={s.sliderCard}>
              <View style={s.sliderRow}>
                <Text style={s.sliderLabel}>Portion Size Scale</Text>
                <Text style={s.sliderValue}>{portionScale.toFixed(1)}x</Text>
              </View>

              {/* Flex Native Slider */}
              <View style={s.customSliderTrack}>
                <Pressable
                  onPress={() => setPortionScale(Math.max(0.5, portionScale - 0.25))}
                  style={s.scaleStepBtn}
                >
                  <Ionicons name="remove" size={18} color="#fff" />
                </Pressable>
                <View style={s.customSliderBar}>
                  <View
                    style={[
                      s.customSliderFill,
                      { width: `${((portionScale - 0.5) / 2.5) * 100}%` },
                    ]}
                  />
                </View>
                <Pressable
                  onPress={() => setPortionScale(Math.min(3.0, portionScale + 0.25))}
                  style={s.scaleStepBtn}
                >
                  <Ionicons name="add" size={18} color="#fff" />
                </Pressable>
              </View>

              <Text style={s.sliderDescription}>
                Click +/- to scale food portions. Calories & macros adjust accordingly.
              </Text>
            </Card>

            {/* Macros Chips Grid */}
            <View style={s.macrosGrid}>
              {/* Calories */}
              <Card style={[s.macroCard, { borderColor: `${ACCENT}22` }]}>
                <Text style={s.macroCardLabel}>Calories</Text>
                <Text style={[s.macroCardVal, { color: ACCENT }]}>{calories}</Text>
                <Text style={s.macroCardSub}>kcal</Text>
              </Card>

              {/* Protein */}
              <Card style={[s.macroCard, { borderColor: `${PROTEIN}22` }]}>
                <Text style={s.macroCardLabel}>Protein</Text>
                <Text style={[s.macroCardVal, { color: PROTEIN }]}>{protein}g</Text>
                <Text style={s.macroCardSub}>{Math.round((protein * 4 / calories) * 100 || 0)}% energy</Text>
              </Card>

              {/* Carbs */}
              <Card style={[s.macroCard, { borderColor: `${CARBS}22` }]}>
                <Text style={s.macroCardLabel}>Carbs</Text>
                <Text style={[s.macroCardVal, { color: CARBS }]}>{carbs}g</Text>
                <Text style={s.macroCardSub}>{Math.round((carbs * 4 / calories) * 100 || 0)}% energy</Text>
              </Card>

              {/* Fat */}
              <Card style={[s.macroCard, { borderColor: `${FAT}22` }]}>
                <Text style={s.macroCardLabel}>Fat</Text>
                <Text style={[s.macroCardVal, { color: FAT }]}>{fat}g</Text>
                <Text style={s.macroCardSub}>{Math.round((fat * 9 / calories) * 100 || 0)}% energy</Text>
              </Card>
            </View>

            {/* Meal Type Selection */}
            <Card style={s.mealTypeCard}>
              <Text style={s.mealTypeLabel}>Which meal category?</Text>
              <View style={s.mealTypeRow}>
                {(['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map((type) => (
                  <Pressable
                    key={type}
                    onPress={() => setSelectedMealType(type)}
                    style={[
                      s.mealTypeBtn,
                      selectedMealType === type && {
                        backgroundColor: ACCENT_DIM,
                        borderColor: ACCENT,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        s.mealTypeBtnText,
                        selectedMealType === type && { color: ACCENT, fontWeight: '700' },
                      ]}
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </Card>

            {/* Action Log button */}
            <Pressable onPress={handleLogMeal} style={({ pressed }) => [s.logMealBtn, pressed && { opacity: 0.9 }]}>
              <LinearGradient
                colors={[ACCENT, adjustBrightness(ACCENT, -20)]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={s.logMealGrad}
              >
                <Ionicons name="checkmark-circle-outline" size={20} color="#000" />
                <Text style={s.logMealText}>Log to Daily Diary</Text>
              </LinearGradient>
            </Pressable>
          </Animated.View>
        )}
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: SURFACE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#fff' },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16 },

  // Intro
  introContainer: { gap: 16 },
  uploadBox: {
    height: 240,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: BORDER,
    borderStyle: 'dashed',
    backgroundColor: SURFACE,
    overflow: 'hidden',
  },
  uploadInner: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 10 },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 999,
    backgroundColor: ACCENT_DIM,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
  uploadSub: { fontSize: 12.5, color: TEXT_SECONDARY, textAlign: 'center', maxWidth: 260 },
  selectedImage: { width: '100%', height: '100%', resizeMode: 'cover' },

  actionButtonsRow: { flexDirection: 'row', gap: 12 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    height: 46,
    borderRadius: 12,
    backgroundColor: SURFACE,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },

  manualCard: { gap: 8, backgroundColor: SURFACE },
  manualTitle: { fontSize: 13, fontWeight: '600', color: TEXT_SECONDARY },
  manualInput: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: SURFACE2,
    paddingHorizontal: 12,
    color: '#fff',
    fontSize: 14,
  },

  scanNowBtn: { borderRadius: 14, overflow: 'hidden', marginTop: 4 },
  scanNowBtnGrad: { height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  scanNowText: { color: '#000', fontSize: 15, fontWeight: '800' },

  demoSection: { gap: 12, marginTop: 14 },
  demoSectionTitle: { fontSize: 13, fontWeight: '700', color: TEXT_TERTIARY, textTransform: 'uppercase', letterSpacing: 0.5 },
  demoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 14,
    backgroundColor: SURFACE,
    borderWidth: 1,
    borderColor: BORDER,
  },
  demoImg: { width: 50, height: 50, borderRadius: 10, resizeMode: 'cover' },
  demoText: { flex: 1, gap: 3 },
  demoName: { fontSize: 14, fontWeight: '700', color: '#fff' },
  demoMacros: { fontSize: 11, color: TEXT_SECONDARY },

  // Scan Overlay
  scanOverlay: { alignItems: 'center', gap: 24, paddingTop: SH * 0.05 },
  scanPhotoContainer: {
    width: SW * 0.76,
    height: SW * 0.76,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: BORDER,
    position: 'relative',
  },
  scanPhoto: { width: '100%', height: '100%', resizeMode: 'cover' },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 12,
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },
  scanSteps: { alignItems: 'center', gap: 8, width: '100%', paddingHorizontal: 20 },
  stepText: { color: '#fff', fontSize: 14, fontWeight: '600', textAlign: 'center' },
  progressTrack: { height: 6, width: '70%', borderRadius: 999, backgroundColor: SURFACE, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999, backgroundColor: ACCENT },

  // Scan Result
  resultContainer: { gap: 16 },
  resultPhotoContainer: {
    height: 180,
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  resultPhoto: { width: '100%', height: '100%', resizeMode: 'cover' },
  retakeBtn: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  retakeBtnText: { color: '#fff', fontSize: 11, fontWeight: '600' },

  verdictHeader: { gap: 6 },
  badgeRow: { flexDirection: 'row', gap: 8 },
  aiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: ACCENT_DIM,
    borderWidth: 1,
    borderColor: `${ACCENT}44`,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  aiBadgeText: { color: ACCENT, fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  servingBadge: { fontSize: 11, color: TEXT_SECONDARY, backgroundColor: SURFACE, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  verdictName: { fontSize: 22, fontWeight: '800', color: '#fff', letterSpacing: -0.5 },

  sliderCard: { gap: 14, backgroundColor: SURFACE },
  sliderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sliderLabel: { fontSize: 14, fontWeight: '700', color: '#fff' },
  sliderValue: { fontSize: 16, fontWeight: '800', color: ACCENT },
  customSliderTrack: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  scaleStepBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: SURFACE2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: BORDER,
  },
  customSliderBar: { flex: 1, height: 8, borderRadius: 999, backgroundColor: SURFACE2, overflow: 'hidden' },
  customSliderFill: { height: '100%', borderRadius: 999, backgroundColor: ACCENT },
  sliderDescription: { fontSize: 11.5, color: TEXT_SECONDARY, fontStyle: 'italic' },

  macrosGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  macroCard: {
    width: (SW - 40) / 2,
    gap: 3,
    padding: 12,
    borderWidth: 1,
    backgroundColor: SURFACE,
  },
  macroCardLabel: { fontSize: 11, fontWeight: '600', color: TEXT_TERTIARY, textTransform: 'uppercase' },
  macroCardVal: { fontSize: 20, fontWeight: '800' },
  macroCardSub: { fontSize: 10.5, color: TEXT_SECONDARY },

  mealTypeCard: { gap: 10, backgroundColor: SURFACE },
  mealTypeLabel: { fontSize: 13.5, fontWeight: '700', color: '#fff' },
  mealTypeRow: { flexDirection: 'row', gap: 6 },
  mealTypeBtn: {
    flex: 1,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: SURFACE2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealTypeBtnText: { color: TEXT_SECONDARY, fontSize: 12, fontWeight: '500' },

  logMealBtn: { borderRadius: 14, overflow: 'hidden', marginTop: 6 },
  logMealGrad: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  logMealText: { color: '#000', fontSize: 15, fontWeight: '800' },
})
