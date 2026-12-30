import type { TrackCode } from "@/lib/constants/artifacts";

export interface SimulatorTimelineOption {
  days: 21 | 35 | 54;
  severityLevel: "minor" | "moderate" | "severe";
  severityScore: number;
  label: string;
}

export const SIMULATOR_TIMELINES: SimulatorTimelineOption[] = [
  { days: 21, severityLevel: "minor", severityScore: 3.0, label: "21 Days (Minor)" },
  { days: 35, severityLevel: "moderate", severityScore: 5.5, label: "35 Days (Moderate)" },
  { days: 54, severityLevel: "severe", severityScore: 8.5, label: "54 Days (Severe)" },
];

export interface SimulatorPhasePlan {
  phase: 1 | 2 | 3;
  phaseLabel: string;
  mission: string;
  tasks: string[];
  dietTip: string;
  exerciseTip: string;
  mentalAnchor: string;
}

export const SIMULATOR_TRACK_LABELS: Record<TrackCode, string> = {
  sm: "Mobile & Screen Detox",
  sa: "Smoking & Alcohol Recovery",
  gm: "Compulsive Gaming Reset",
  jf: "Junk Food & Sugar Freedom",
};

const PRESETS: Record<TrackCode, Record<1 | 2 | 3, SimulatorPhasePlan>> = {
  sm: {
    1: {
      phase: 1,
      phaseLabel: "Acute Stabilization",
      mission:
        "Enforce a 60-minute morning screen blackout and place your phone charger outside the bedroom.",
      tasks: [
        "Drink 500ml water immediately on waking before unlocking any screen",
        "Switch display color profile to high-contrast Grayscale",
        "Mute all non-human push notifications across social apps",
        "Complete a 20-minute outdoor walk without earbuds or phone checks",
        "Initiate digital sunset 45 minutes before sleep",
      ],
      dietTip: "High-fiber oats with almonds & chia to blunt morning cortisol spikes.",
      exerciseTip: "20 min Zone 2 nasal-breathing walk in natural morning daylight.",
      mentalAnchor: "Pause 10 seconds and touch a physical object before picking up your phone.",
    },
    2: {
      phase: 2,
      phaseLabel: "Dopamine Rewiring",
      mission:
        "Batch message checks into two 15-minute daytime windows and replace late scrolling with analog reading.",
      tasks: [
        "Complete a 90-minute deep work block with phone stored in another room",
        "Remove infinite-scroll entertainment apps from your home dock",
        "Eat breakfast, lunch, and dinner completely screen-free",
        "Replace task-switch phone checks with 2 minutes of spinal mobility",
        "Read 15 pages of a physical book under warm evening light",
        "Complete 10 minutes of 4-7-8 down-regulation breathwork",
      ],
      dietTip: "Whole wheat rotis + thick dal + steamed greens for steady afternoon focus.",
      exerciseTip: "30 min brisk Zone 2 cardio to elevate baseline endorphins.",
      mentalAnchor: "Label boredom as neutral space for prefrontal recovery.",
    },
    3: {
      phase: 3,
      phaseLabel: "Stress Inoculation",
      mission:
        "Host a high-stress afternoon with zero reactionary scrolling and log one reclaimed real-world win.",
      tasks: [
        "Audit weekly screen-time pickups and lower yesterday's threshold by 10%",
        "Spend 30 minutes outdoors completely offline and device-free",
        "Hold an uninterrupted conversation with devices placed out of sight",
        "Complete a 2-hour distraction-free creative or career sprint",
        "Practice 12 minutes of non-visual binaural calm meditation",
      ],
      dietTip: "Light vegetable soup + tofu/paneer to support restorative REM sleep.",
      exerciseTip: "35 min progressive mobility + steady aerobic recovery session.",
      mentalAnchor: "Reaffirm identity: deliberate attention is your default state.",
    },
  },
  sa: {
    1: {
      phase: 1,
      phaseLabel: "Acute Stabilization",
      mission:
        "Replace every smoking or drinking urge today with 200ml cold water and 3 physiological sighs.",
      tasks: [
        "Drink 500ml water with electrolytes within 15 minutes of waking",
        "Keep cold water, cloves, or sugar-free mints within arm's reach",
        "Clear lighters, ashtrays, and alcohol bottles from living spaces",
        "Replace your post-meal habit cue with a 10-minute walk outdoors",
        "Complete 10 minutes of 4-7-8 breathwork during evening craving peaks",
      ],
      dietTip: "Vitamin C-rich citrus + oats with flaxseeds to support detox clearance.",
      exerciseTip: "20 min gentle aerobic walking strictly using nasal breathing.",
      mentalAnchor: "Craving waves peak and fade in under 3 minutes — surf the wave.",
    },
    2: {
      phase: 2,
      phaseLabel: "Dopamine Rewiring",
      mission:
        "Disrupt your strongest environment cue by switching post-meal and social beverage rituals.",
      tasks: [
        "Maintain extra hydration baseline (+0.4L above standard daily target)",
        "Swap evening trigger drinks for sparkling mineral water with lemon",
        "Use a grip ball or tactile fidget during restless craving spikes",
        "Complete 25 minutes of brisk walking to restore lung capacity",
        "Practice 10 minutes of somatic urge-surfing mindfulness",
        "Go to sleep 30 minutes earlier to cut late-night vulnerability",
      ],
      dietTip: "Moong dal + leafy greens + antioxidant salad to steady blood sugar.",
      exerciseTip: "25–30 min steady Zone 2 walk; monitor smooth respiratory pace.",
      mentalAnchor: "Notice cleaner breathing and calmer resting pulse after meals.",
    },
    3: {
      phase: 3,
      phaseLabel: "Stress Inoculation",
      mission:
        "Navigate a typical social or stress cue cleanly using pre-planned exit and breath anchors.",
      tasks: [
        "Pre-commit a non-alcoholic beverage order before entering social settings",
        "Run 3 cycles of box breathing (4-4-4-4) during any tense moment",
        "Complete 30 minutes of aerobic conditioning outdoors",
        "Journal 3 tangible energy or financial wins since Day 1",
        "Close the night with 12 minutes of calm binaural rest audio",
      ],
      dietTip: "High-protein turmeric tofu/paneer soup for overnight hepatic recovery.",
      exerciseTip: "30 min endurance walk + thoracic spine expansion stretches.",
      mentalAnchor: "You no longer suppress urges — you have outgrown the cue.",
    },
  },
  gm: {
    1: {
      phase: 1,
      phaseLabel: "Acute Stabilization",
      mission:
        "Close all game launchers during daytime focus blocks and store controllers out of sight.",
      tasks: [
        "Drink 500ml water on waking before launching PC or console",
        "Sign out of your highest-compulsion game launcher for the day",
        "Use a 25/5 focus timer and stand up away from the desk every break",
        "Complete 20 minutes of spine and hip-flexor decompression",
        "Power down gaming hardware 60 minutes before bedtime",
      ],
      dietTip: "Oatmeal with walnuts & banana for steady executive-function fuel.",
      exerciseTip: "20 min posture decompression + brisk outdoor horizon walk.",
      mentalAnchor: "Restlessness after logging off is normal dopamine recalibration.",
    },
    2: {
      phase: 2,
      phaseLabel: "Dopamine Rewiring",
      mission:
        "Channel competitive drive into one concrete offline skill milestone before any screen leisure.",
      tasks: [
        "Complete a 90-minute offline skill or study sprint",
        "Take a 25-minute outdoor Zone 2 walk to discharge restless energy",
        "Replace one evening gaming match with a hands-on hobby",
        "Stretch wrists, neck, and shoulders every 90 minutes",
        "Eliminate sugary energy drinks and ultra-processed desk snacks",
        "Log 10 minutes of non-visual calming audio before sleep",
      ],
      dietTip: "Rajma/dal + whole grains + dark greens to avoid crash-gaming dips.",
      exerciseTip: "30 min Zone 2 walking + bodyweight posture alignment.",
      mentalAnchor: "Real-world progress compounds permanently; virtual ranks reset.",
    },
    3: {
      phase: 3,
      phaseLabel: "Stress Inoculation",
      mission:
        "Protect your full evening routine from sunk-cost relapse urges by ending sessions on a hard timer.",
      tasks: [
        "Deliver a complete real-world milestone project block before evening",
        "Spend 30 minutes engaging socially or outdoors without screens",
        "Complete 35 minutes of functional strength or Zone 2 conditioning",
        "Review reclaimed hours this phase and schedule next week's anchor",
        "Power down monitors 60 minutes prior to sleep",
      ],
      dietTip: "Balanced khichdi or vegetable soup with healthy fats for deep rest.",
      exerciseTip: "35 min steady outdoor conditioning + shoulder mobility.",
      mentalAnchor: "Your drive belongs to your life goals, not synthetic loops.",
    },
  },
  jf: {
    1: {
      phase: 1,
      phaseLabel: "Acute Stabilization",
      mission:
        "Move ultra-processed snacks out of sight and drink 300ml water 15 minutes before every main meal.",
      tasks: [
        "Drink 300ml water 15 minutes before breakfast, lunch, and dinner",
        "Clear chips, sweets, and packaged snacks off your desk and counter",
        "Pair every carbohydrate source with fiber-rich greens and protein",
        "Take a gentle 15-minute walk after lunch to flatten glucose spikes",
        "Close the kitchen 2 hours before bedtime with warm herbal tea",
      ],
      dietTip: "Besan chilla or high-fiber oats to prevent mid-morning sugar crashes.",
      exerciseTip: "15–20 min conversational post-meal walking.",
      mentalAnchor: "Pause 10 minutes and hydrate to separate real hunger from cravings.",
    },
    2: {
      phase: 2,
      phaseLabel: "Dopamine Rewiring",
      mission:
        "Maintain a zero-liquid-sugar day and keep whole-food backups prepped before afternoon dips.",
      tasks: [
        "Replace all sodas, juices, and sweet drinks with water or herbal tea",
        "Prep sliced cucumber, carrots, or roasted almonds as quick snacks",
        "Mute or uninstall food-delivery promo notifications",
        "Fill at least half your lunch and dinner plates with vegetables",
        "Chew slowly without screens for at least one main meal today",
        "Practice 10 minutes of diaphragmatic breathwork before dinner",
      ],
      dietTip: "2 whole wheat rotis + thick dal/chole + crunchy fiber salad.",
      exerciseTip: "25 min steady Zone 2 walk or post-dinner mobility flow.",
      mentalAnchor: "Ask: 'Am I biologically hungry, or just stressed and tired?'",
    },
    3: {
      phase: 3,
      phaseLabel: "Stress Inoculation",
      mission:
        "Navigate an evening stress craving without ordering delivery by choosing a nourishing home ritual.",
      tasks: [
        "Stick strictly to a pre-written whole-food grocery list",
        "Check ingredient labels and reject added high-fructose syrups",
        "Complete 30 minutes of brisk walking or functional resistance",
        "Cook one colorful whole-food meal to celebrate stable energy",
        "Go to bed on a light stomach for restorative metabolic repair",
      ],
      dietTip: "Light vegetable soup + grilled paneer, tofu, or sprouted lentils.",
      exerciseTip: "30 min low-impact functional movement + post-meal walk.",
      mentalAnchor: "Clean energy feels quieter and steadier than a sugar spike.",
    },
  },
};

export function getSimulatorPreset(
  track: TrackCode,
  dayNumber: number,
  targetDays: number
): SimulatorPhasePlan {
  const safeTarget = Math.max(1, targetDays || 35);
  const ratio = Math.max(0, dayNumber) / safeTarget;
  const phase: 1 | 2 | 3 = ratio <= 0.33 ? 1 : ratio <= 0.67 ? 2 : 3;
  return PRESETS[track][phase];
}
