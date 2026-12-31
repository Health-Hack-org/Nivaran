"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Menu,
  AlertTriangle,
  Flame,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ExternalLink,
  HeartPulse,
  Lock,
  Clock,
  History,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

import { SpringCheck } from "@/components/ui/SpringCheck";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { UrgeSOSModal } from "@/components/dashboard/UrgeSOSModal";
import { TrophyProgress } from "@/components/dashboard/TrophyProgress";
import {
  SparkFlightOverlay,
  type SparkFlight,
} from "@/components/dashboard/SparkFlightOverlay";
import { SanctuaryVaultModal } from "@/components/artifacts/SanctuaryVaultModal";
import {
  RelicUnlockToast,
  type RelicRevealPayload,
} from "@/components/artifacts/RelicUnlockToast";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

import {
  UserProfile,
  TrackType,
  PrescriptionResponse,
  BiometricInput,
  UserRelicRow,
} from "@/types";
import { generatePrescription, recalculateProfilePrescription } from "@/lib/api";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
  isPlaceholderUsername,
  isValidUuid,
  sanitizeProfileForDb,
  sanitizeTrackProgressForDb,
} from "@/lib/supabase/client";
import {
  calculateShieldGrant,
  checkKintsugiShieldOnLoad,
  evaluateDailyUnlocks,
  getArtifactStage,
} from "@/lib/gamification/evaluateRelics";
import type { RelicKey } from "@/lib/constants/artifacts";

// Track-specific fallback prescriptions if backend is initializing or unreachable
const TRACK_FALLBACK_CONTENT: Record<
  TrackType,
  Pick<
    PrescriptionResponse,
    "special_mission" | "routine_tasks" | "diet_protocol" | "exercise_protocol" | "mental_protocol" | "why_this_works"
  >
> = {
  sm: {
    special_mission:
      "Implement a strict 90-minute morning digital blackout. Do not view any notification or feed before 9:00 AM.",
    routine_tasks: [
      "Turn off all non-human push notifications for social media applications",
      "Switch mobile display color profile to high-contrast Grayscale",
      "Complete 20-minute morning natural light walk to anchor circadian cortisol rhythm",
      "Place charging station outside of the bedroom for overnight recovery",
      "Practice 10-second urge pause: touch a physical object before unlocking device",
      "Initiate digital sunset: shut down all recreational screens 45 minutes before sleep",
    ],
    diet_protocol: {
      short_summary: "High-protein neuro-stabilization with slow-release complex carbohydrates.",
      calorie_target: 2050,
      hydration_liters: 2.5,
      breakfast: "Oatmeal with roasted almonds, chia seeds & berries (High fiber, steady glucose).",
      lunch: "2 whole wheat rotis + mixed dal + steamed green vegetable bowl.",
      dinner: "Light vegetable soup + grilled paneer or organic tofu.",
      avoid_list: [
        "Ultra-processed packaged snacks and refined flour (maida)",
        "Sugary sodas, energy drinks, and artificial syrups",
        "Heavy caffeine after 2:00 PM",
      ],
      clinical_rationale:
        "Prevents reactive hypoglycemia dips that trigger impulsive dopamine-seeking craving loops.",
    },
    exercise_protocol: {
      summary: "25 minutes of steady-state aerobic Zone 2 nasal breathing walking.",
      duration_mins: 25,
      intensity: "low_impact",
      routines: [
        {
          title: "Posture Reset & Hip Flexor Decompression",
          url: "https://www.youtube.com/watch?v=g_tea8ZNk5A",
        },
        {
          title: "Zone 2 Low-Impact Brisk Walking",
          url: "https://www.youtube.com/watch?v=enYITYwvPAQ",
        },
      ],
      safety_note: "Keep breathing strictly nasal; heart rate under 125 bpm to avoid acute sympathetic stress.",
    },
    mental_protocol: {
      summary: "10 minutes of box-breathing and non-visual audio therapy.",
      duration_mins: 10,
      mindfulness_tip: "Observe cravings as physical sensations in the chest without reacting.",
      meditation_url: "https://www.youtube.com/watch?v=inpok4MKVLM",
      music_type: "Binaural Dopamine Restoration (432Hz)",
      music_url: "https://www.youtube.com/watch?v=1ZYbU82GVz4",
      lifestyle_tip: "Initiate digital sunset at 9:00 PM. No blue light in the final hour before bed.",
    },
    why_this_works:
      "Early recovery requires reducing neurochemical volatility. Stabilizing blood sugar and capping cardio intensity prevents the adrenal surges that trigger compulsive relapses.",
  },
  sa: {
    special_mission:
      "Replace every smoking or drinking cue today with 200ml of cold water and 3 slow physiological sighs (double inhale, long exhale).",
    routine_tasks: [
      "Drink 500ml water with electrolytes within 15 minutes of waking to support detoxification",
      "Keep cold water, cloves, cinnamon sticks, or sugar-free mints within immediate reach",
      "Complete 25 minutes of brisk nasal-breathing walking to clear lungs and steady mood",
      "Remove lighters, ashtrays, and alcohol bottles from immediate living spaces",
      "Replace the usual post-meal habit cue with a 10-minute walk outdoors",
      "Practice 10 minutes of 4-7-8 breathwork during your highest evening craving window",
    ],
    diet_protocol: {
      short_summary: "Antioxidant-rich pulmonary and hepatic recovery nutrition.",
      calorie_target: 2050,
      hydration_liters: 2.9,
      breakfast: "Warm oats with flaxseeds, berries, and citrus fruit (vitamin C support).",
      lunch: "2 whole wheat rotis + moong dal + leafy greens and carrot-cucumber salad.",
      dinner: "Light lentil-vegetable soup + grilled paneer or tofu with turmeric.",
      avoid_list: [
        "Alcohol, nicotine products, and trigger social-pairing drinks",
        "Excess caffeine which amplifies withdrawal jitteriness",
        "Deep-fried, heavy greasy foods late at night",
      ],
      clinical_rationale:
        "Extra hydration and vitamin C accelerate clearance while steady glucose blunts acute withdrawal irritability.",
    },
    exercise_protocol: {
      summary: "25 minutes of low-impact aerobic walking to promote pulmonary recovery.",
      duration_mins: 25,
      intensity: "low_impact",
      routines: [
        {
          title: "Zone 2 Low-Impact Brisk Walking",
          url: "https://www.youtube.com/watch?v=enYITYwvPAQ",
        },
        {
          title: "Box Breathing & Lung Reset",
          url: "https://www.youtube.com/watch?v=tEmt1Znux58",
        },
      ],
      safety_note: "Prioritize smooth nasal breathing; stop immediately if you feel dizzy or short of breath.",
    },
    mental_protocol: {
      summary: "10 minutes of urge-surfing breathwork and autonomic calming audio.",
      duration_mins: 10,
      mindfulness_tip: "Craving waves peak and fade within 3 minutes—surf the sensation without acting on it.",
      meditation_url: "https://www.youtube.com/watch?v=6p_yaNFSYao",
      music_type: "Binaural 432Hz Calm Mind Recovery",
      music_url: "https://www.youtube.com/watch?v=1ZYbU82GVz4",
      lifestyle_tip: "Change your post-meal routine location today to break automatic craving associations.",
    },
    why_this_works:
      "Combining extra fluid clearance with oral substitution and slow exhalation activates the parasympathetic nervous system, blunting acute nicotine and alcohol craving spikes.",
  },
  gm: {
    special_mission:
      "Unplug controllers or close gaming launchers for a strict 90-minute focus block, then reward yourself with a 20-minute outdoor walk.",
    routine_tasks: [
      "Drink 500ml water immediately after waking before launching any console or PC",
      "Uninstall or sign out of your highest-compulsion game launcher during work hours",
      "Complete 25 minutes of posture decompression and Zone 2 brisk walking",
      "Replace one habitual gaming session with an offline skill or hands-on hobby",
      "Use a 25/5 focus timer and step away from the desk during every break",
      "Power down gaming hardware at least 60 minutes before sleep",
    ],
    diet_protocol: {
      short_summary: "Sustained executive-focus nutrition without energy crashes.",
      calorie_target: 2050,
      hydration_liters: 2.5,
      breakfast: "High-protein oatmeal with roasted almonds, walnuts, and banana.",
      lunch: "Whole grain rice or rotis + rajma/dal + steamed broccoli and spinach.",
      dinner: "Balanced vegetable khichdi or soup with tofu/paneer and healthy fats.",
      avoid_list: [
        "Sugary energy drinks and high-caffeine gaming sodas",
        "Chips, instant noodles, and salty ultra-processed desk snacks",
        "Heavy refined-carb meals that cause afternoon crash-gaming",
      ],
      clinical_rationale:
        "Stable glucose and omega-rich fats support prefrontal cortex focus so real-world tasks feel rewarding again.",
    },
    exercise_protocol: {
      summary: "25 minutes of spine decompression and outdoor Zone 2 walking.",
      duration_mins: 25,
      intensity: "low_impact",
      routines: [
        {
          title: "Posture Reset & Hip Flexor Decompression",
          url: "https://www.youtube.com/watch?v=g_tea8ZNk5A",
        },
        {
          title: "Zone 2 Low-Impact Brisk Walking",
          url: "https://www.youtube.com/watch?v=enYITYwvPAQ",
        },
      ],
      safety_note: "Stretch wrists, shoulders, and neck gently every hour away from the chair.",
    },
    mental_protocol: {
      summary: "12 minutes of non-visual decompression audio and eye-horizon rest.",
      duration_mins: 12,
      mindfulness_tip: "Notice restlessness after stopping a session as temporary dopamine recalibration.",
      meditation_url: "https://www.youtube.com/watch?v=inpok4MKVLM",
      music_type: "Calm Focus Lo-Fi & Ambient Recovery",
      music_url: "https://www.youtube.com/watch?v=jfKfPfyJRdk",
      lifestyle_tip: "Keep controllers and headsets stored out of sight in a drawer after your session.",
    },
    why_this_works:
      "Reducing hyper-stimulating reward loops alongside spinal mobility and sustained physical effort restores baseline dopamine sensitivity and real-world motivation.",
  },
  jf: {
    special_mission:
      "Clear ultra-processed trigger snacks from arm's reach and drink 300ml of water 15 minutes before every main meal today.",
    routine_tasks: [
      "Hydration Anchor: Drink 300ml of water 15 minutes before breakfast, lunch, and dinner",
      "Pantry Defense: Move chips, sweets, and packaged snacks out of immediate sight and desk reach",
      "Glycemic Shield: Pair every carb source today with high-fiber vegetables and lean protein",
      "Post-Meal Walk: Take a gentle 15–20 minute walk after lunch or dinner to flatten glucose spikes",
      "Sugar-Free Beverages: Replace sodas, sweet juices, and energy drinks with water or herbal tea",
      "Mindful Eating & Kitchen Curfew: Chew slowly without distractions and close the kitchen 2 hours before sleep",
    ],
    diet_protocol: {
      short_summary: "High-satiety whole-food nutrition for blood glucose stability.",
      calorie_target: 1950,
      hydration_liters: 2.5,
      breakfast: "Vegetable besan chilla or oatmeal with chia seeds, almonds, and berries.",
      lunch: "2 whole wheat rotis + thick dal/chole + large fiber-rich salad and steamed greens.",
      dinner: "Warm vegetable soup + grilled paneer, tofu, or sprouted lentils (light & early).",
      avoid_list: [
        "Ultra-processed packaged snacks, chips, and refined flour (maida)",
        "Sugary sodas, packaged fruit juices, and artificial syrups",
        "Late-night desserts and impulsive food-delivery orders",
      ],
      clinical_rationale:
        "High fiber and protein blunt post-meal glucose crashes that trigger sudden cravings for sugar and junk food.",
    },
    exercise_protocol: {
      summary: "20–25 minutes of gentle post-meal walking to improve insulin sensitivity.",
      duration_mins: 25,
      intensity: "low_impact",
      routines: [
        {
          title: "Zone 2 Low-Impact Brisk Walking",
          url: "https://www.youtube.com/watch?v=enYITYwvPAQ",
        },
        {
          title: "Posture Reset & Hip Flexor Decompression",
          url: "https://www.youtube.com/watch?v=g_tea8ZNk5A",
        },
      ],
      safety_note: "Keep pace conversational after meals; avoid intense jumping or straining right after eating.",
    },
    mental_protocol: {
      summary: "10 minutes of mindful urge-surfing breathwork to separate physical hunger from cravings.",
      duration_mins: 10,
      mindfulness_tip: "When a sweet or junk craving hits, drink a glass of water, pause 10 minutes, and check if it's real hunger or stress.",
      meditation_url: "https://www.youtube.com/watch?v=6p_yaNFSYao",
      music_type: "Binaural 432Hz Calm Mind Recovery",
      music_url: "https://www.youtube.com/watch?v=1ZYbU82GVz4",
      lifestyle_tip: "Keep sliced cucumber, carrots, or roasted almonds prepped as easy whole-food backups.",
    },
    why_this_works:
      "Preventing sharp blood-sugar spikes and crashes reduces reactive hunger hormones while mindful pauses weaken automatic stress-eating loops.",
  },
};

// Day-progressive 7-day rotating fallback pool per track (mirrors API synthesizer cycle)
// Ensures Day 2 never repeats Day 1's tasks even before AI generation finishes or when offline.
const TRACK_DAY_CYCLE_MISSIONS: Record<TrackType, Record<number, string>> = {
  sm: {
    1: "The Sensory Sunset: Enforce zero non-work screen time after 9:00 PM and place phone in another room.",
    2: "Friction Engineering: Convert phone display to Grayscale and remove social apps from the primary home screen.",
    3: "Deep Flow Block: Complete a 90-minute uninterrupted work or reading block with zero digital notifications.",
    4: "Notification Quarantine: Batch all messaging into two 20-minute daily windows; disable lock-screen previews.",
    5: "Sensory Realignment: Take a 45-minute outdoor walk without headphones or device checks.",
    6: "Digital Declutter Audit: Delete 5 unnecessary apps, unfollow trigger accounts, and clear browser tabs.",
    7: "Weekly Milestone Reflection: Keep devices in another room during all meals; journal your cognitive clarity.",
  },
  sa: {
    1: "The Oral Anchor: Replace every cigarette or drink urge with 5 slow sips of ice-cold water or a clove.",
    2: "Trigger Circuit Breaker: Shift your post-dinner habit loop into a 15-minute brisk walk outdoors.",
    3: "Social Shield Inoculation: Rehearse saying 'I am in physiological training right now' when offered triggers.",
    4: "Vagus Nerve Urge Surfing: Set a 5-minute timer during peak craving spikes and use 4-7-8 breathing.",
    5: "Environment Purge: Remove ashtrays, lighters, bottles, and sensory triggers from your living space.",
    6: "Endorphin Restoration: Complete a 30-minute steady-state walk or cardio session to lift baseline dopamine.",
    7: "Pulmonary Renewal Milestone: Take 10 deep belly breaths outdoors and journal your physical vitality shifts.",
  },
  gm: {
    1: "The Console Lockout: Power down gaming rigs completely and store controllers out of arm's reach.",
    2: "Tactile Reality Quest: Dedicate 30 minutes to a real-world physical hobby, instrument, or hands-on craft.",
    3: "Dopamine Threshold Reset: Zero gaming streams, highlight videos, or forums during work or study hours.",
    4: "Friction Multiplier: Unplug gaming peripherals after each session and store them in a closed drawer.",
    5: "Real-World Fellowship: Spend 45 minutes connecting with family or friends offline today.",
    6: "Physical Exertion Quest: Channel hyper-focus into 40 minutes of athletic movement or resistance training.",
    7: "Master of Reality Review: Audit reclaimed hours from this week and dedicate them to a real-world goal.",
  },
  jf: {
    1: "The Pantry Purge: Clear ultra-processed snacks from your desk and prep fresh cucumber or carrot sticks.",
    2: "Pre-Meal Hydration Protocol: Drink 400ml water 15 minutes before lunch and dinner; chew each bite slowly.",
    3: "Glycemic Shielding: Pair every carbohydrate serving with equal portions of fiber and lean protein.",
    4: "Craving Deconstruction: Drink 250ml water and wait 10 minutes on sugar urges to identify fatigue triggers.",
    5: "Whole-Food Culinary Art: Cook dinner completely from unrefined whole ingredients with zero added sugars.",
    6: "Sweet Tooth Extinction: Replace late-night snacking with spiced cinnamon-chamomile tea and 10 pages of reading.",
    7: "Metabolic Autonomy Milestone: Track afternoon energy steadiness and note your digestive improvements.",
  },
};

const TRACK_DAY_CYCLE_TASKS: Record<TrackType, Record<number, string[]>> = {
  sm: {
    1: [
      "Turn off all non-human push notifications for social media applications",
      "Switch mobile display color profile to high-contrast Grayscale",
      "Complete 20-minute morning natural light walk to anchor circadian cortisol rhythm",
      "Place charging station outside of the bedroom for overnight recovery",
      "Practice 10-second urge pause: touch a physical object before unlocking device",
      "Initiate digital sunset: shut down recreational screens 45 minutes before sleep",
    ],
    2: [
      "Keep phone outside arm's reach for the first 60 minutes after waking",
      "Move communication and feed apps into secondary folders off the home dock",
      "Take a 20-minute morning outdoor walk without looking at any screens",
      "Use a physical notepad or timer instead of unlocking your phone for notes",
      "Batch casual checking to two scheduled 15-minute windows today",
      "Complete 10 minutes of somatic down-regulation audio before bedtime",
    ],
    3: [
      "Complete a 90-minute deep-focus block with all notifications silenced",
      "Check messages only during two planned daytime batch windows",
      "Step outside for 25 minutes of brisk nasal-breathing walking",
      "Read an analog book under warm light instead of evening scrolling",
      "Leave your phone in another room during lunch and dinner",
      "Finish with 12 minutes of 4-7-8 breathwork and 432Hz calm audio",
    ],
    4: [
      "Log out of desktop social media portals and clear saved tabs",
      "Replace boredom phone-checks with 10 slow diaphragmatic breaths",
      "Keep breakfast, lunch, and dinner entirely screen-free today",
      "Complete 25 minutes of steady Zone 2 walking or mobility work",
      "Disable lock-screen previews so badges stop pulling attention",
      "Close the evening with 10 minutes of parasympathetic breathing",
    ],
    5: [
      "Spend 30 minutes outdoors with zero headphones or screen checks",
      "Replace micro-break scrolling with 2 minutes of shoulder/neck mobility",
      "Keep sleeping quarters free of phones, tablets, and laptops",
      "Hydrate steadily (2.5L target) to stabilize afternoon focus",
      "Write down the top 2 triggers that prompted impulsive unlocking",
      "Unwind with 10 minutes of non-visual vagus-nerve relaxation audio",
    ],
    6: [
      "Uninstall 3 non-essential entertainment or infinite-scroll apps",
      "Turn off auto-play across video and streaming platforms",
      "Complete 25 minutes of outdoor brisk walking and posture reset",
      "Replace pre-sleep browsing with 15 minutes of gentle stretching",
      "Unfollow accounts that amplify comparison or compulsive checking",
      "Complete 10 minutes of guided craving mindfulness meditation",
    ],
    7: [
      "Review weekly screen-time analytics and log reclaimed hours",
      "Write down 3 real-world goals advanced during screen-free blocks",
      "Enjoy an uninterrupted offline conversation with someone you trust",
      "Complete 25 minutes of restorative mobility and core stabilization",
      "Plan next week's device curfew and morning anchor routine",
      "Close the week with 15 minutes of calm gratitude contemplation",
    ],
  },
  sa: {
    1: [
      "Drink 500ml water with electrolytes within 15 minutes of waking",
      "Keep cold water, cloves, cinnamon sticks, or sugar-free mints within reach",
      "Complete 25 minutes of brisk nasal-breathing walking to clear lungs",
      "Remove lighters, ashtrays, and alcohol bottles from immediate living spaces",
      "Replace the usual post-meal habit cue with a 10-minute walk outdoors",
      "Practice 10 minutes of 4-7-8 breathwork during peak evening cravings",
    ],
    2: [
      "Hydrate with 500ml water early to accelerate metabolic clearance",
      "Take a 20-minute brisk morning walk to stimulate natural dopamine",
      "Use a tactile anchor or cold sip whenever hand-to-mouth urges appear",
      "Avoid high-trigger venues or social pairings during today's break",
      "Swap evening drinks for sparkling mineral water with fresh lemon",
      "Complete 10 minutes of box breathing to quiet acute jitteriness",
    ],
    3: [
      "Maintain steady electrolyte hydration across all meals today",
      "Rehearse your calm refusal line for social trigger moments",
      "Write down the 2 strongest emotional triggers behind cravings",
      "Cut caffeine after 2:00 PM to blunt evening withdrawal tension",
      "Complete 25 minutes of low-impact aerobic lung recovery walking",
      "Practice 12 minutes of autonomic calm meditation tonight",
    ],
    4: [
      "Drink 300ml cold water and enforce a 15-minute pause on every urge",
      "Wash smoke-exposed fabrics and air out your living/sleeping rooms",
      "Complete 30 minutes of progressive walking or gentle mobility",
      "Use a cool wrist splash or physiological sigh during spike waves",
      "Pair meals with vitamin-C-rich citrus and leafy greens",
      "End the evening with 10 minutes of slow parasympathetic audio",
    ],
    5: [
      "Prioritize L-tyrosine whole foods (oats, beans, nuts) for steady mood",
      "Check in briefly with a supportive friend or accountability partner",
      "Complete a light strength and mobility session for physical vitality",
      "Take a warm shower followed by a cool facial splash to reset cravings",
      "Keep water bottle filled and visible in every workspace",
      "Listen to 10 minutes of alpha-wave calm recovery audio",
    ],
    6: [
      "Do a final sweep removing any leftover paraphernalia or trigger drinks",
      "Log the exact duration of any craving wave without acting on it",
      "Complete 30 minutes of brisk outdoor walking or cycling",
      "Brew hot herbal tea with calming audio during your evening cue hour",
      "Hydrate early and cut heavy greasy foods after sunset",
      "Run 10 minutes of physiological-sigh breathwork before sleep",
    ],
    7: [
      "Calculate your first week's financial savings and clean-air hours",
      "Reward today's milestone with a healthy meal or restorative activity",
      "Complete 25 minutes of full-body restorative stretching",
      "Write one short affirmation locking in your smoke/alcohol-free identity",
      "Take 10 slow deep breaths outdoors noticing airway openness",
      "Close with 15 minutes of restful evening mindfulness",
    ],
  },
  gm: {
    1: [
      "Drink 500ml water immediately after waking before launching any PC/console",
      "Sign out of your highest-compulsion game launcher during work hours",
      "Complete 25 minutes of posture decompression and Zone 2 brisk walking",
      "Replace one habitual gaming session with an offline hands-on hobby",
      "Use a 25/5 focus timer and step away from the desk every break",
      "Power down gaming hardware at least 60 minutes before sleep",
    ],
    2: [
      "Complete a 25-minute outdoor walk to clear excess restlessness",
      "Spend 20 minutes on a tactile offline craft, instrument, or reading",
      "Log out of game stores and mute promotional sale notifications",
      "Drink 500ml water before opening any desktop workstation",
      "Shut off computer displays 60 minutes before your sleep window",
      "Complete 10 minutes of box breathing to settle dopamine agitation",
    ],
    3: [
      "Finish 2 important work or study tasks before 4:00 PM today",
      "Unsubscribe from gaming highlight channels and noisy chat servers",
      "Complete 25 minutes of spine mobility and brisk outdoor walking",
      "Spend 30 minutes talking with friends or family outside gaming",
      "Avoid all gameplay videos or streams during daytime focus blocks",
      "Finish with 12 minutes of calm 432Hz non-visual recovery audio",
    ],
    4: [
      "Reset desk layout so work posture feels distinct from gaming posture",
      "Do 20 bodyweight reps and sip cold water when grind urges spike",
      "Listen to an audiobook or educational podcast in evening downtime",
      "Complete 30 minutes of functional mobility or light resistance work",
      "Store headsets and controllers out of sight inside a closed drawer",
      "Close with 10 minutes of guided vagus-nerve decompression audio",
    ],
    5: [
      "Set a strong friction passcode or timer lock on gaming launchers",
      "Create something tangible (sketch, notes, plan) for 30 minutes",
      "Take 30 minutes of low-impact walking or cycling in fresh air",
      "Read 15 pages of print fiction before sleep with zero screens",
      "Hydrate consistently to prevent late-afternoon energy crash gaming",
      "Practice 10 minutes of mindfulness breathing meditation",
    ],
    6: [
      "Declutter your physical desk and remove decorative gaming triggers",
      "Redirect competitive energy into 30 minutes of brisk cardio",
      "Reframe one virtual goal into a measurable real-world milestone",
      "Turn off bright monitor LEDs and RGB lighting in your bedroom",
      "Enjoy an unhurried whole-food dinner away from the desk",
      "Complete 10 minutes of evening craving-awareness reflection",
    ],
    7: [
      "Audit hours reclaimed from gaming across this full week",
      "Allocate 2 reclaimed evening blocks to a real skill or project",
      "Complete 25 minutes of restorative stretching and core stability",
      "Reconnect offline with a friend, family member, or teammate",
      "Backup work priorities and lock next week's gaming boundary",
      "Close with 15 minutes of calm gratitude and rest audio",
    ],
  },
  jf: {
    1: [
      "Drink 300ml water 15 minutes before breakfast, lunch, and dinner",
      "Move chips, sweets, and packaged snacks out of desk and kitchen sight",
      "Pair every carbohydrate serving with high-fiber greens and protein",
      "Take a gentle 15–20 minute walk after lunch or dinner",
      "Replace sodas and sweet juices with water or unsweetened herbal tea",
      "Close the kitchen 2 hours before sleep and eat without distractions",
    ],
    2: [
      "Pre-load 400ml water before your two largest meals today",
      "Chew each bite slowly and put utensils down between mouthfuls",
      "Prep sliced fruit, cucumber, or roasted almonds as default backups",
      "Walk gently for 15 minutes post-lunch to flatten glucose spikes",
      "Delete or log out of impulsive late-night food delivery apps",
      "Complete 10 minutes of mindful urge-surfing breathwork tonight",
    ],
    3: [
      "Anchor breakfast with high-protein whole foods before midday",
      "Include colorful vegetables at both lunch and dinner plates",
      "Replace afternoon sugar dips with nuts, water, and a 5-minute walk",
      "Read ingredient labels and skip hidden added syrups today",
      "Hydrate steadily (2.5L target) across waking hours",
      "Finish with 10 minutes of calm evening breathing therapy",
    ],
    4: [
      "Pause 10 minutes with a glass of water before any sweet craving",
      "Write whether today's urge came from hunger, stress, or boredom",
      "Eat dinner on a proper table with zero phone or TV distraction",
      "Complete 20 minutes of steady post-meal walking",
      "Swap refined white flour sides for whole oats, dal, or millets",
      "Unwind with unsweetened chamomile or cinnamon herbal tea",
    ],
    5: [
      "Prepare one main meal completely from unrefined whole ingredients",
      "Batch-chop salad vegetables to lower friction for tomorrow",
      "Keep coffee and tea unsweetened or lightly spiced with cinnamon",
      "Take a 20-minute outdoor brisk walk during peak craving hours",
      "Stop eating at 80% fullness and check hunger cues 20 minutes later",
      "Close with 10 minutes of relaxing parasympathetic audio",
    ],
    6: [
      "Replace post-dinner dessert habit with hot spiced herbal tea",
      "Pack a clean whole-food snack before leaving home or desk",
      "Avoid ultra-processed fried desk snacks throughout the afternoon",
      "Complete 25 minutes of Zone 2 walking and hip mobility",
      "Notice and journal how steady energy feels without sugar spikes",
      "Finish with 10 minutes of guided mindful eating reflection",
    ],
    7: [
      "Review weekly meal consistency and energy levels in a short note",
      "Restock kitchen staples (oats, lentils, greens, nuts, fruit)",
      "Complete 25 minutes of restorative stretching and light walking",
      "Celebrate one whole-food recipe you genuinely enjoyed this week",
      "Set a clear hydration and dinner-curfew anchor for next week",
      "Close the week with 15 minutes of calm rest meditation",
    ],
  },
};

const ALL_FALLBACK_MISSIONS: Set<string> = new Set(
  (["sm", "sa", "gm", "jf"] as TrackType[]).flatMap((t) => [
    TRACK_FALLBACK_CONTENT[t].special_mission,
    ...Object.values(TRACK_DAY_CYCLE_MISSIONS[t]),
  ])
);

function getFallbackPrescription(track: TrackType, day: number = 1): PrescriptionResponse {
  const safeTrack: TrackType = ["sm", "sa", "gm", "jf"].includes(track) ? track : "sm";
  const safeDay = Math.max(1, Number(day) || 1);
  const dayCycle = ((safeDay - 1) % 7) + 1;
  const content = TRACK_FALLBACK_CONTENT[safeTrack];
  const cycleMission = TRACK_DAY_CYCLE_MISSIONS[safeTrack][dayCycle] || content.special_mission;
  const cycleTasks = TRACK_DAY_CYCLE_TASKS[safeTrack][dayCycle] || content.routine_tasks;
  const phase = safeDay <= 7 ? 1 : safeDay <= 21 ? 2 : safeDay <= 60 ? 3 : 4;
  const phaseName =
    phase === 1
      ? "Phase 1 · Acute Stabilization"
      : phase === 2
        ? "Phase 2 · Dopamine Rewiring"
        : phase === 3
          ? "Phase 3 · Stress Inoculation"
          : "Phase 4 · Neuroplastic Maintenance";

  return {
    track: safeTrack,
    day_number: safeDay,
    phase,
    phase_name: phaseName,
    computed_metrics: {
      bmi: 22.9,
      bmi_category: "normal",
      bmr: 1680,
      tdee: 2310,
      target_calories: content.diet_protocol.calorie_target,
      hydration_liters: content.diet_protocol.hydration_liters,
      phase,
      phase_name: phaseName,
    },
    ...content,
    special_mission: cycleMission,
    routine_tasks: cycleTasks,
  };
}

// Legacy alias kept for reference checks
const DEFAULT_PRESCRIPTION: PrescriptionResponse = getFallbackPrescription("sm", 1);

function createEmptyPrescriptionShell(track: TrackType, day: number): PrescriptionResponse {
  const base = getFallbackPrescription(track, day);
  return {
    ...base,
    track,
    day_number: day,
    special_mission: "",
    routine_tasks: [],
  };
}

const DEFAULT_PROFILE: UserProfile = {
  id: "local-user-default",
  username: "Seeker",
  gender: "male",
  age: 24,
  height_cm: 175,
  weight_kg: 70,
  activity_level: "light",
  active_track: "sm",
  medical_flags: [],
  medical_notes: "",
  dietary_preference: "vegetarian",
  avatar_url: null,
};

interface TaskState {
  specialMission: boolean;
  routineTasks: Record<number, boolean>;
  nutritionAdherence: boolean;
  mindMovement: boolean;
}

/**
 * Converts TaskState object to array of completed task identifier strings
 * to persist in Supabase daily_logs.tasks_completed JSONB column.
 */
function getCompletedTaskIds(state: TaskState): string[] {
  const ids: string[] = [];
  if (state.specialMission) ids.push("special_mission");
  Object.entries(state.routineTasks).forEach(([idx, done]) => {
    if (done) ids.push(`routine_${idx}`);
  });
  if (state.nutritionAdherence) ids.push("nutrition");
  if (state.mindMovement) ids.push("mind_movement");
  return ids;
}

/**
 * Restores checkbox states from daily_logs.tasks_completed (array or object).
 */
function restoreTaskStateFromCompletedIds(data: any): TaskState {
  const result: TaskState = {
    specialMission: false,
    routineTasks: {},
    nutritionAdherence: false,
    mindMovement: false,
  };
  if (!data) return result;

  if (Array.isArray(data)) {
    data.forEach((id: string) => {
      if (id === "special_mission") result.specialMission = true;
      else if (id === "nutrition") result.nutritionAdherence = true;
      else if (id === "mind_movement") result.mindMovement = true;
      else if (typeof id === "string" && id.startsWith("routine_")) {
        const idx = parseInt(id.replace("routine_", ""), 10);
        if (!isNaN(idx)) result.routineTasks[idx] = true;
      }
    });
    return result;
  }

  if (typeof data === "object") {
    result.specialMission = Boolean(data.specialMission);
    result.nutritionAdherence = Boolean(data.nutritionAdherence);
    result.mindMovement = Boolean(data.mindMovement);
    if (data.routineTasks && typeof data.routineTasks === "object") {
      Object.entries(data.routineTasks).forEach(([k, v]) => {
        const idx = parseInt(k, 10);
        if (!isNaN(idx)) result.routineTasks[idx] = Boolean(v);
      });
    }
    return result;
  }

  return result;
}

/**
 * Merges two TaskState objects with logical OR so no checked items are lost between layers
 */
function mergeTaskStates(
  a: TaskState | null | undefined,
  b: TaskState | null | undefined
): TaskState {
  const result: TaskState = {
    specialMission: Boolean(a?.specialMission || b?.specialMission),
    routineTasks: {},
    nutritionAdherence: Boolean(a?.nutritionAdherence || b?.nutritionAdherence),
    mindMovement: Boolean(a?.mindMovement || b?.mindMovement),
  };
  const allIndices = new Set([
    ...Object.keys(a?.routineTasks || {}),
    ...Object.keys(b?.routineTasks || {}),
  ]);
  allIndices.forEach((k) => {
    const idx = parseInt(k, 10);
    if (!isNaN(idx)) {
      result.routineTasks[idx] = Boolean(a?.routineTasks?.[idx] || b?.routineTasks?.[idx]);
    }
  });
  return result;
}

/**
 * Dual-layer reader: Retrieves saved TaskState across all known user/guest key patterns
 */
function getSavedTaskState(
  userId: string | null | undefined,
  track: TrackType,
  day: number
): TaskState | null {
  if (typeof window === "undefined") return null;
  const candidateKeys = [
    `nivaran_tasks_${userId || "guest"}_${track}_day_${day}`,
    `nivaran_tasks_${userId || "guest"}_${track}_${day}`,
    `nivaran_tasks_${track}_day_${day}`,
    `nivaran_tasks_${track}_${day}`,
  ];
  for (const key of candidateKeys) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return restoreTaskStateFromCompletedIds(parsed);
        }
      }
    } catch { }
  }
  return null;
}

/**
 * Dual-layer reader: Checks whether a specific day is marked completed
 */
function getSavedDayComplete(
  userId: string | null | undefined,
  track: TrackType,
  day: number
): boolean {
  if (typeof window === "undefined") return false;
  const candidateKeys = [
    `nivaran_day_done_${userId || "guest"}_${track}_day_${day}`,
    `nivaran_day_done_${userId || "guest"}_${track}_${day}`,
    `nivaran_day_done_${track}_day_${day}`,
    `nivaran_day_done_${track}_${day}`,
  ];
  for (const key of candidateKeys) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === "true") return true;
    } catch { }
  }
  return false;
}

/**
 * Dual-layer writer: Atomically persists TaskState to all standard localStorage keys
 */
function persistTaskStateToStorage(
  userId: string | null | undefined,
  track: TrackType,
  day: number,
  state: TaskState,
  isDone?: boolean
) {
  if (typeof window === "undefined") return;
  const keys = [
    `nivaran_tasks_${userId || "guest"}_${track}_day_${day}`,
    `nivaran_tasks_${track}_day_${day}`,
  ];
  const jsonStr = JSON.stringify(state);
  for (const key of keys) {
    try {
      localStorage.setItem(key, jsonStr);
    } catch { }
  }
  if (isDone !== undefined) {
    const doneKeys = [
      `nivaran_day_done_${userId || "guest"}_${track}_day_${day}`,
      `nivaran_day_done_${userId || "guest"}_${track}_${day}`,
      `nivaran_day_done_${track}_day_${day}`,
      `nivaran_day_done_${track}_${day}`,
    ];
    for (const dKey of doneKeys) {
      try {
        if (isDone) {
          localStorage.setItem(dKey, "true");
        } else {
          localStorage.removeItem(dKey);
        }
      } catch { }
    }
  }
}

/**
 * Dual-layer reader: Retrieves late-completed task IDs for a specific track and day.
 * Reads the highest-priority existing key so unchecked tasks aren't resurrected from stale keys.
 */
function getSavedLateTasks(
  userId: string | null | undefined,
  track: TrackType,
  day: number
): string[] {
  if (typeof window === "undefined") return [];
  const candidateKeys = [
    `nivaran_late_tasks_${userId || "guest"}_${track}_day_${day}`,
    `nivaran_late_tasks_${userId || "guest"}_${track}_${day}`,
    `nivaran_late_tasks_${track}_day_${day}`,
    `nivaran_late_tasks_${track}_${day}`,
  ];
  for (const key of candidateKeys) {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return Array.from(
            new Set(parsed.filter((id): id is string => typeof id === "string" && Boolean(id.trim())))
          );
        }
      }
    } catch { }
  }
  return [];
}

/**
 * Dual-layer writer: Persists late-completed task IDs to all standard localStorage keys
 */
function persistLateTasksToStorage(
  userId: string | null | undefined,
  track: TrackType,
  day: number,
  lateTasks: string[]
) {
  if (typeof window === "undefined") return;
  const unique = Array.from(new Set(lateTasks.filter((id) => typeof id === "string" && id.trim())));
  const jsonStr = JSON.stringify(unique);
  const keys = [
    `nivaran_late_tasks_${userId || "guest"}_${track}_day_${day}`,
    `nivaran_late_tasks_${userId || "guest"}_${track}_${day}`,
    `nivaran_late_tasks_${track}_day_${day}`,
    `nivaran_late_tasks_${track}_${day}`,
  ];
  for (const key of keys) {
    try {
      localStorage.setItem(key, jsonStr);
    } catch { }
  }
}

/**
 * Tracks whether local late_tasks changes haven't been confirmed by Supabase yet
 * so unchecking a late task won't be overwritten by stale remote data after a quick refresh.
 */
function getLateTasksDirtyKey(
  userId: string | null | undefined,
  track: TrackType,
  day: number
): string {
  return `nivaran_late_tasks_dirty_${userId || "guest"}_${track}_day_${day}`;
}

function isLateTasksDirty(
  userId: string | null | undefined,
  track: TrackType,
  day: number
): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(getLateTasksDirtyKey(userId, track, day)) === "true";
  } catch {
    return false;
  }
}

function setLateTasksDirty(
  userId: string | null | undefined,
  track: TrackType,
  day: number,
  dirty: boolean
) {
  if (typeof window === "undefined") return;
  try {
    const key = getLateTasksDirtyKey(userId, track, day);
    if (dirty) {
      localStorage.setItem(key, "true");
    } else {
      localStorage.removeItem(key);
    }
  } catch { }
}

interface TaskMetaEntry {
  isLateCompletion: boolean;
  isLocked: boolean;
}

/**
 * Dual-layer reader/writer for draft (unlocked/unsaved) late-completed task IDs
 */
function getSavedDraftLateTasks(
  userId: string | null | undefined,
  track: TrackType,
  day: number
): string[] {
  if (typeof window === "undefined") return [];
  const keys = [
    `nivaran_draft_late_tasks_${userId || "guest"}_${track}_day_${day}`,
    `nivaran_draft_late_tasks_${track}_day_${day}`,
  ];
  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return Array.from(
            new Set(parsed.filter((id): id is string => typeof id === "string" && Boolean(id.trim())))
          );
        }
      }
    } catch { }
  }
  return [];
}

function persistDraftLateTasksToStorage(
  userId: string | null | undefined,
  track: TrackType,
  day: number,
  draftLateIds: string[]
) {
  if (typeof window === "undefined") return;
  const unique = Array.from(new Set(draftLateIds.filter((id) => typeof id === "string" && id.trim())));
  const keys = [
    `nivaran_draft_late_tasks_${userId || "guest"}_${track}_day_${day}`,
    `nivaran_draft_late_tasks_${track}_day_${day}`,
  ];
  for (const key of keys) {
    try {
      if (unique.length > 0) {
        localStorage.setItem(key, JSON.stringify(unique));
      } else {
        localStorage.removeItem(key);
      }
    } catch { }
  }
}

/**
 * Persists explicit per-task { isLateCompletion, isLocked } metadata map for inspection & reload consistency
 */
function persistTaskMetaToStorage(
  userId: string | null | undefined,
  track: TrackType,
  day: number,
  onTimeState: TaskState,
  lockedLateIds: string[],
  draftLateIds: string[]
) {
  if (typeof window === "undefined") return;
  const meta: Record<string, TaskMetaEntry> = {};
  getCompletedTaskIds(onTimeState).forEach((id) => {
    meta[id] = { isLateCompletion: false, isLocked: true };
  });
  draftLateIds.forEach((id) => {
    if (!meta[id]) {
      meta[id] = { isLateCompletion: true, isLocked: false };
    }
  });
  lockedLateIds.forEach((id) => {
    if (!meta[id] || meta[id].isLateCompletion) {
      meta[id] = { isLateCompletion: true, isLocked: true };
    }
  });
  const jsonStr = JSON.stringify(meta);
  const keys = [
    `nivaran_task_meta_${userId || "guest"}_${track}_day_${day}`,
    `nivaran_task_meta_${track}_day_${day}`,
  ];
  for (const key of keys) {
    try {
      localStorage.setItem(key, jsonStr);
    } catch { }
  }
}

function filterOutLockedTasks(
  draftIds: string[] | null | undefined,
  onTimeState: TaskState,
  lockedLateIds: string[] | null | undefined
): string[] {
  const blocked = new Set([...getCompletedTaskIds(onTimeState), ...(lockedLateIds || [])]);
  return Array.from(
    new Set(
      (draftIds || []).filter(
        (id): id is string => typeof id === "string" && Boolean(id.trim()) && !blocked.has(id)
      )
    )
  );
}

function filterOutOnTimeTasks(
  lateIds: string[] | null | undefined,
  onTimeState: TaskState
): string[] {
  const onTimeIds = new Set(getCompletedTaskIds(onTimeState));
  return Array.from(
    new Set(
      (lateIds || []).filter(
        (id): id is string => typeof id === "string" && Boolean(id.trim()) && !onTimeIds.has(id)
      )
    )
  );
}

/**
 * Merges local and remote late task IDs while excluding any task already completed on time
 */
function mergeLateTasks(
  localLate: string[] | null | undefined,
  remoteLate: string[] | null | undefined,
  onTimeState: TaskState
): string[] {
  const onTimeIds = new Set(getCompletedTaskIds(onTimeState));
  const merged = new Set<string>();
  (localLate || []).forEach((id) => {
    if (typeof id === "string" && id.trim() && !onTimeIds.has(id)) merged.add(id);
  });
  (remoteLate || []).forEach((id) => {
    if (typeof id === "string" && id.trim() && !onTimeIds.has(id)) merged.add(id);
  });
  return Array.from(merged);
}

/**
 * Dual-layer reader/writer for a day's completed_at ISO timestamp
 */
function getSavedCompletedAt(
  userId: string | null | undefined,
  track: TrackType,
  day: number
): string | null {
  if (typeof window === "undefined") return null;
  const keys = [
    `nivaran_day_done_at_${userId || "guest"}_${track}_day_${day}`,
    `nivaran_day_done_at_${track}_day_${day}`,
  ];
  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);
      if (raw && raw.trim()) return raw;
    } catch { }
  }
  return null;
}

function persistCompletedAtToStorage(
  userId: string | null | undefined,
  track: TrackType,
  day: number,
  completedAt: string | null
) {
  if (typeof window === "undefined") return;
  const keys = [
    `nivaran_day_done_at_${userId || "guest"}_${track}_day_${day}`,
    `nivaran_day_done_at_${track}_day_${day}`,
  ];
  for (const key of keys) {
    try {
      if (completedAt) {
        localStorage.setItem(key, completedAt);
      } else {
        localStorage.removeItem(key);
      }
    } catch { }
  }
}

/**
 * Checks whether a prescription contains placeholder default fallback tasks
 * (including any previously poisoned cross-track cache where `sm` defaults leaked into another track).
 */
function isDefaultFallbackTasks(rx: PrescriptionResponse | null | undefined): boolean {
  if (!rx) return true;
  if (!Array.isArray(rx.routine_tasks) || rx.routine_tasks.length === 0) return true;

  if (ALL_FALLBACK_MISSIONS.has(rx.special_mission)) {
    return true;
  }

  // Detect any track's static fallback content OR legacy `sm` fallback leaked onto another track
  const tracks: TrackType[] = ["sm", "sa", "gm", "jf"];
  for (const t of tracks) {
    const content = TRACK_FALLBACK_CONTENT[t];
    if (
      rx.special_mission === content.special_mission &&
      rx.routine_tasks[0] === content.routine_tasks[0] &&
      rx.routine_tasks[1] === content.routine_tasks[1]
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Returns true if two prescriptions have identical mission and routine task text.
 * Used to detect stale previous-day payloads before accepting Day X+1 cache entries.
 */
function isSameTaskSet(
  a: PrescriptionResponse | null | undefined,
  b: PrescriptionResponse | null | undefined
): boolean {
  if (!a || !b) return false;
  if (a.special_mission !== b.special_mission) return false;
  const tasksA = Array.isArray(a.routine_tasks) ? a.routine_tasks : [];
  const tasksB = Array.isArray(b.routine_tasks) ? b.routine_tasks : [];
  if (tasksA.length !== tasksB.length) return false;
  return tasksA.every((t, i) => t === tasksB[i]);
}

/**
 * Retrieves cached prescription from localStorage strictly keyed by (userId, track, day).
 * Checks explicit `refinedTasks_${track}_day_${day}` plus namespaced `nivaran_rx_*` keys.
 */
function getValidCachedPrescription(
  userId: string | null | undefined,
  track: TrackType,
  day: number,
  options?: { allowFallback?: boolean }
): PrescriptionResponse | null {
  if (typeof window === "undefined") return null;
  const uid = userId || "guest";
  const allowFallback = Boolean(options?.allowFallback);
  const candidateKeys = [
    `refinedTasks_${uid}_${track}_day_${day}`,
    `nivaran_rx_${uid}_${track}_day_${day}`,
    `nivaran_rx_${uid}_${track}_${day}`,
    `refinedTasks_${track}_day_${day}`,
  ];

  for (const key of candidateKeys) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          parsed.track === track &&
          Number(parsed.day_number) === Number(day) &&
          Array.isArray(parsed.routine_tasks) &&
          parsed.routine_tasks.length > 0 &&
          (allowFallback || !isDefaultFallbackTasks(parsed))
        ) {
          return parsed;
        }
      }
    } catch { }
  }
  return null;
}

/**
 * Atomically writes prescription to strictly day-keyed (userId, track, day) localStorage keys.
 * Never writes un-namespaced global keys to prevent cross-day/track bleed.
 */
function persistPrescriptionToStorage(
  userId: string | null | undefined,
  rx: PrescriptionResponse,
  force: boolean = false
) {
  if (typeof window === "undefined" || !rx) return;
  const track = rx.track as TrackType;
  const day = Number(rx.day_number);
  const uid = userId || "guest";

  if (!force && isDefaultFallbackTasks(rx)) {
    const existing = getValidCachedPrescription(uid, track, day);
    if (existing && !isDefaultFallbackTasks(existing)) {
      console.warn("Blocked fallback prescription from overwriting valid AI tasks in localStorage");
      return;
    }
  }

  const jsonStr = JSON.stringify(rx);
  const keys = [
    `refinedTasks_${uid}_${track}_day_${day}`,
    `nivaran_rx_${uid}_${track}_day_${day}`,
    `nivaran_rx_${uid}_${track}_${day}`,
  ];
  for (const key of keys) {
    try {
      localStorage.setItem(key, jsonStr);
    } catch { }
  }
}

function getRelicsStorageKey(userId: string | null | undefined): string {
  return `nivaran_relics_${userId || "guest"}`;
}

function loadRelicsFromStorage(userId: string | null | undefined): UserRelicRow[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getRelicsStorageKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as UserRelicRow[];
    }
  } catch { }
  return [];
}

function saveRelicsToStorage(userId: string | null | undefined, rows: UserRelicRow[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getRelicsStorageKey(userId), JSON.stringify(rows));
  } catch { }
}

function clearTrackProofStorage(userId: string | null | undefined, track: TrackType) {
  if (typeof window === "undefined") return;
  const uid = userId || "guest";
  try {
    localStorage.removeItem(`proofCard_${track}`);
    localStorage.removeItem(`vaultProof_${track}`);
    localStorage.removeItem(`nivaran_proof_card_${uid}_${track}`);
    localStorage.removeItem(`nivaran_proof_card_${track}`);
  } catch { }
}

interface DashboardTrackProgress {
  currentDay: number;
  streak: number;
  shields: number;
  targetDays?: number;
  severityScore?: number;
  severityLevel?: "minor" | "moderate" | "severe";
  surveyResponses?: any[];
  startedDate?: string;
  timezone?: string;
  lastUpdatedAt?: string;
}

const ALL_TRACK_IDS: TrackType[] = ["sm", "sa", "gm", "jf"];

function createDefaultTrackProgressMap(): Record<TrackType, DashboardTrackProgress> {
  return {
    sm: { currentDay: 1, streak: 0, shields: 1, targetDays: 28 },
    sa: { currentDay: 1, streak: 0, shields: 1, targetDays: 28 },
    gm: { currentDay: 1, streak: 0, shields: 1, targetDays: 28 },
    jf: { currentDay: 1, streak: 0, shields: 1, targetDays: 28 },
  };
}

function getPerTrackProgressKey(userId: string | null | undefined, track: TrackType): string {
  return `nivaran_track_progress_${userId || "guest"}_${track}`;
}

function getAllTracksProgressKey(userId: string | null | undefined): string {
  return `nivaran_all_tracks_progress_${userId || "guest"}`;
}

function getPerTrackViewingDayKey(userId: string | null | undefined, track: TrackType): string {
  return `nivaran_viewing_day_${userId || "guest"}_${track}`;
}

/**
 * Merges an incoming progress object into an existing entry without ever regressing currentDay to a stale 1.
 */
function mergeTrackProgressEntry(
  base: DashboardTrackProgress,
  incoming: any
): DashboardTrackProgress {
  if (!incoming || typeof incoming !== "object") return base;
  const incomingDay = Number(incoming.currentDay ?? incoming.current_day);
  const baseDay = Number(base.currentDay) || 1;
  const mergedDay =
    Number.isFinite(incomingDay) && incomingDay >= 1
      ? Math.max(baseDay, incomingDay)
      : baseDay;

  const incomingStreak = incoming.streak !== undefined ? Number(incoming.streak) : NaN;
  const baseStreak = Number(base.streak) || 0;
  const mergedStreak = Number.isFinite(incomingStreak)
    ? Math.max(baseStreak, incomingStreak)
    : baseStreak;

  const incomingTarget = Number(incoming.targetDays ?? incoming.target_days);
  const mergedTarget =
    Number.isFinite(incomingTarget) && incomingTarget >= 1
      ? incomingTarget
      : base.targetDays || 28;

  return {
    ...base,
    currentDay: mergedDay,
    streak: mergedStreak,
    shields:
      incoming.shields !== undefined && incoming.shields !== null
        ? Number(incoming.shields)
        : base.shields ?? 1,
    targetDays: mergedTarget,
    severityScore:
      incoming.severityScore !== undefined && incoming.severityScore !== null
        ? Number(incoming.severityScore)
        : incoming.severity_score !== undefined && incoming.severity_score !== null
          ? Number(incoming.severity_score)
          : base.severityScore,
    severityLevel: incoming.severityLevel || incoming.severity_level || base.severityLevel,
    surveyResponses: incoming.surveyResponses || incoming.survey_responses || base.surveyResponses,
    startedDate: incoming.startedDate || incoming.started_date || base.startedDate,
    timezone: incoming.timezone || base.timezone,
    lastUpdatedAt: incoming.lastUpdatedAt || incoming.updated_at || base.lastUpdatedAt,
  };
}

/**
 * Reads all tracks' progress from namespaced per-user/per-track localStorage keys
 * (plus legacy summary keys as fallback) with zero cross-track collision.
 */
function readAllSavedTracksProgress(
  userId: string | null | undefined
): Record<TrackType, DashboardTrackProgress> {
  const map = createDefaultTrackProgressMap();
  if (typeof window === "undefined") return map;

  const mapKeys = [getAllTracksProgressKey(userId), "nivaran_all_tracks_progress"];
  for (const key of mapKeys) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          ALL_TRACK_IDS.forEach((t) => {
            if (parsed[t]) {
              map[t] = mergeTrackProgressEntry(map[t], parsed[t]);
            }
          });
        }
      }
    } catch { }
  }

  // Per-track namespaced keys take highest fidelity (merged safely without regressing currentDay)
  ALL_TRACK_IDS.forEach((t) => {
    try {
      const raw = localStorage.getItem(getPerTrackProgressKey(userId, t));
      if (raw) {
        const parsed = JSON.parse(raw);
        map[t] = mergeTrackProgressEntry(map[t], parsed);
      }
    } catch { }
  });

  // Legacy single key (only merged into its own track)
  try {
    const singleRaw = localStorage.getItem("nivaran_track_progress");
    if (singleRaw) {
      const parsed = JSON.parse(singleRaw);
      const t = parsed?.track as TrackType;
      if (t && ALL_TRACK_IDS.includes(t)) {
        map[t] = mergeTrackProgressEntry(map[t], parsed);
      }
    }
  } catch { }

  return map;
}

function persistTrackProgressToStorage(
  userId: string | null | undefined,
  track: TrackType,
  entry: DashboardTrackProgress,
  allMap?: Record<TrackType, DashboardTrackProgress>
) {
  if (typeof window === "undefined") return;
  const payload = {
    track,
    current_day: entry.currentDay || 1,
    streak: entry.streak || 0,
    shields: entry.shields ?? 1,
    target_days: entry.targetDays || 28,
    severity_score: entry.severityScore,
    severity_level: entry.severityLevel,
    survey_responses: entry.surveyResponses,
    started_date: entry.startedDate,
    timezone: entry.timezone,
    updated_at: entry.lastUpdatedAt,
  };
  try {
    localStorage.setItem(getPerTrackProgressKey(userId, track), JSON.stringify(payload));
    localStorage.setItem("nivaran_track_progress", JSON.stringify(payload));
    if (allMap) {
      const serialized = JSON.stringify(allMap);
      localStorage.setItem(getAllTracksProgressKey(userId), serialized);
      localStorage.setItem("nivaran_all_tracks_progress", serialized);
    }
  } catch { }
}

function persistViewingDayToStorage(
  userId: string | null | undefined,
  track: TrackType,
  day: number
) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getPerTrackViewingDayKey(userId, track), String(Math.max(1, day)));
  } catch { }
}

function readSavedViewingDay(
  userId: string | null | undefined,
  track: TrackType,
  maxDay: number
): number {
  const safeMax = Math.max(1, maxDay || 1);
  if (typeof window === "undefined") return safeMax;
  try {
    const raw = localStorage.getItem(getPerTrackViewingDayKey(userId, track));
    if (raw) {
      const parsed = parseInt(raw, 10);
      if (Number.isFinite(parsed) && parsed >= 1 && parsed <= safeMax) {
        return parsed;
      }
    }
  } catch { }
  return safeMax;
}

export default function DashboardPage() {
  const router = useRouter();

  // Core State - initialized lazily from localStorage so page reload preserves active track & progress instantly
  const [profile, setProfile] = useState<UserProfile>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("nivaran_profile");
        if (saved) return { ...DEFAULT_PROFILE, ...JSON.parse(saved) };
      } catch { }
    }
    return DEFAULT_PROFILE;
  });

  const [currentTrack, setCurrentTrack] = useState<TrackType>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("nivaran_profile");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.active_track && ["sm", "sa", "gm", "jf"].includes(parsed.active_track)) {
            return parsed.active_track as TrackType;
          }
        }
        const savedProgress = localStorage.getItem("nivaran_track_progress");
        if (savedProgress) {
          const parsed = JSON.parse(savedProgress);
          if (parsed.track && ["sm", "sa", "gm", "jf"].includes(parsed.track)) {
            return parsed.track as TrackType;
          }
        }
      } catch { }
    }
    return "sm";
  });

  const [allTracksProgress, setAllTracksProgress] = useState<
    Record<TrackType, DashboardTrackProgress>
  >(() => readAllSavedTracksProgress(profile.id));

  const [isMounted, setIsMounted] = useState<boolean>(false);
  const [prescription, setPrescription] = useState<PrescriptionResponse>(() => {
    if (typeof window !== "undefined") {
      try {
        const savedProfile = localStorage.getItem("nivaran_profile");
        const parsedProfile = savedProfile ? JSON.parse(savedProfile) : null;
        const activeTrack: TrackType = parsedProfile?.active_track || "sm";
        const activeUserId: string | null = parsedProfile?.id || null;
        const allMap = readAllSavedTracksProgress(activeUserId);
        const activeDay = allMap[activeTrack]?.currentDay || 1;
        const targetViewDay = readSavedViewingDay(activeUserId, activeTrack, activeDay);
        const cached = getValidCachedPrescription(activeUserId, activeTrack, targetViewDay);
        if (cached) return cached;
        return createEmptyPrescriptionShell(activeTrack, targetViewDay);
      } catch { }
    }
    return createEmptyPrescriptionShell("sm", 1);
  });

  const [isLoadingPrescription, setIsLoadingPrescription] = useState<boolean>(false);
  const activeReqRef = React.useRef<string>("");
  const activeDayViewReqRef = React.useRef<string>("");
  const lockedPrescriptionRef = React.useRef<{
    track: TrackType;
    day: number;
    isAiGenerated: boolean;
  }>({
    track: "sm",
    day: 1,
    isAiGenerated: false,
  });
  const lateTasksRef = React.useRef<string[]>([]);
  const draftLateTasksRef = React.useRef<string[]>([]);
  const completedAtRef = React.useRef<string | null>(null);
  // Refs for instant optimistic day advancement, prefetch caching, and safe cleanup
  const completingDayRef = React.useRef<boolean>(false);
  const skipNextDayHydrateRef = React.useRef<boolean>(false);
  const prefetchedRxMapRef = React.useRef<Record<string, PrescriptionResponse>>({});
  const prefetchedKeysRef = React.useRef<Set<string>>(new Set());
  const pulseTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const advanceFeedbackTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const daysScrollRef = React.useRef<HTMLDivElement | null>(null);
  const completeDayBtnRef = React.useRef<HTMLButtonElement | null>(null);
  const lastCompleteBtnRectRef = React.useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  const artifactTargetRef = React.useRef<HTMLDivElement | null>(null);
  const artifactPulseTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const sparkSeqRef = React.useRef<number>(0);
  const taskStateRef = React.useRef<TaskState>({
    specialMission: false,
    routineTasks: {},
    nutritionAdherence: false,
    mindMovement: false,
  });
  const viewingDayRef = React.useRef<number>(1);
  const currentTrackRef = React.useRef<TrackType>("sm");

  const setGuardedPrescription = useCallback(
    (
      newRxOrUpdater: PrescriptionResponse | ((prev: PrescriptionResponse) => PrescriptionResponse),
      force: boolean = false
    ) => {
      setPrescription((prev) => {
        const next = typeof newRxOrUpdater === "function" ? newRxOrUpdater(prev) : newRxOrUpdater;
        // Only guard against downgrading the *same* (track, day_number) — NEVER block Day X -> Day X+1
        // or Track A -> Track B transitions!
        const sameTrackAndDay =
          prev.track === next.track && Number(prev.day_number) === Number(next.day_number);
        if (
          !force &&
          sameTrackAndDay &&
          !isDefaultFallbackTasks(prev) &&
          isDefaultFallbackTasks(next)
        ) {
          console.warn("Blocked fallback tasks from overwriting valid AI tasks in state");
          return prev;
        }
        return next;
      });
    },
    []
  );

  // Daily Tasks Checklist State (Stored per track and day)
  const [taskState, setTaskState] = useState<TaskState>({
    specialMission: false,
    routineTasks: {},
    nutritionAdherence: false,
    mindMovement: false,
  });
  // Saved/locked late-completed task IDs for the currently viewed past day
  const [lateTasks, setLateTasks] = useState<string[]>([]);
  // Draft (editable/unsaved) late-completed task IDs awaiting Save & Lock
  const [draftLateTasks, setDraftLateTasks] = useState<string[]>([]);
  const [savingLateTasks, setSavingLateTasks] = useState<boolean>(false);

  const [isDayCompleted, setIsDayCompleted] = useState<boolean>(false);
  const [advancingDay, setAdvancingDay] = useState<boolean>(false);
  const [isRefiningNextDayRx, setIsRefiningNextDayRx] = useState<boolean>(false);
  const [daySyncError, setDaySyncError] = useState<string | null>(null);
  const [isMandalaPulsing, setIsMandalaPulsing] = useState<boolean>(false);
  const [sparkFlights, setSparkFlights] = useState<SparkFlight[]>([]);
  const [isArtifactPulsing, setIsArtifactPulsing] = useState<boolean>(false);
  const [isBtnAnticipating, setIsBtnAnticipating] = useState<boolean>(false);
  const btnAnticipateTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  // Modals & Drawer State
  const [sidebarDrawerOpen, setSidebarDrawerOpen] = useState<boolean>(false);
  const [isSOSOpen, setIsSOSOpen] = useState<boolean>(false);

  // Guest Seeker & Login Restriction Modal State
  const [isGuest, setIsGuest] = useState<boolean>(false);
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);

  // Forged Artifacts, Kintsugi Shields & Sanctuary Vault State
  const [userRelics, setUserRelics] = useState<UserRelicRow[]>([]);
  const [isVaultOpen, setIsVaultOpen] = useState<boolean>(false);
  const [revealPayload, setRevealPayload] = useState<RelicRevealPayload | null>(null);
  const [kintsugiRepaired, setKintsugiRepaired] = useState<boolean>(false);
  const shownRelicKeysRef = React.useRef<Set<string>>(new Set());
  const revealSeqRef = React.useRef<number>(0);

  // Active track progress & target days calculation
  const activeTrackProgress = allTracksProgress[currentTrack] || {
    currentDay: 1,
    streak: 0,
    shields: 1,
    targetDays: 28,
  };
  const targetDays = Math.max(1, Number(activeTrackProgress.targetDays) || 28);
  const rawCurrentDay = Math.max(1, Number(activeTrackProgress.currentDay) || 1);
  const currentDayNumber = Math.min(rawCurrentDay, targetDays);
  const [viewingDay, setViewingDay] = useState<number>(() => currentDayNumber);
  const isPastDay = viewingDay < currentDayNumber;
  const isViewingCurrentDay = viewingDay === currentDayNumber;
  const progressPercent = Math.min(100, Math.round((currentDayNumber / targetDays) * 100));
  // Strict upper bound: timeline never exceeds the active track's totalDays
  const timelineDayCount = useMemo(() => Math.max(1, targetDays), [targetDays]);
  const timelineDays = useMemo(
    () => Array.from({ length: timelineDayCount }, (_, idx) => idx + 1),
    [timelineDayCount]
  );

  // Snap viewingDay cleanly inside [1, targetDays] if loaded/saved state ever overran
  useEffect(() => {
    const clamped = Math.min(Math.max(1, viewingDay), targetDays);
    if (clamped !== viewingDay) {
      setViewingDay(clamped);
      persistViewingDayToStorage(profile.id, currentTrack, clamped);
    }
  }, [viewingDay, targetDays, profile.id, currentTrack]);

  // Smoothly auto-scroll the Recovery Days chip bar to keep the active/viewing day in view
  useEffect(() => {
    if (!isMounted) return;
    const container = daysScrollRef.current;
    if (!container) return;
    const chip = container.querySelector<HTMLButtonElement>(`[data-day="${viewingDay}"]`);
    if (!chip) return;
    const chipLeft = chip.offsetLeft;
    const chipRight = chipLeft + chip.offsetWidth;
    const targetLeft = chipLeft - (container.clientWidth - chip.offsetWidth) / 2;
    if (chipLeft < container.scrollLeft || chipRight > container.scrollLeft + container.clientWidth) {
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
    }
  }, [viewingDay, currentTrack, timelineDayCount, isMounted]);

  const scrollTimelineBy = useCallback((direction: "left" | "right") => {
    const container = daysScrollRef.current;
    if (!container) return;
    const amount = Math.max(180, Math.round(container.clientWidth * 0.65));
    container.scrollBy({ left: direction === "left" ? -amount : amount, behavior: "smooth" });
  }, []);

  // Check if profile was updated more than 30 days ago (or has no timestamp)
  const isProfileStale = useMemo(() => {
    if (!profile || !profile.updated_at) return false;
    const diffDays = (Date.now() - new Date(profile.updated_at).getTime()) / (1000 * 60 * 60 * 24);
    return diffDays > 30;
  }, [profile]);

  const taskStorageKey = `nivaran_tasks_${currentTrack}_day_${viewingDay}`;

  // ========================================================
  // 1. INITIAL MOUNT: AUTH CHECK & FULL DATA FLOW PERSISTENCE
  // ========================================================
  useEffect(() => {
    setIsMounted(true);
    let isSubscribed = true;

    async function initializeDashboard() {
      if (typeof window === "undefined") return;

      const supabase = getSupabaseBrowserClient();
      let activeUserId: string | null = null;

      // 1. Check for active session in Supabase Auth or local guest seeker session
      let isGuestUser = false;
      let authMetaUsername = "";
      let authEmail = "";
      if (supabase && isSupabaseConfigured()) {
        try {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            activeUserId = user.id;
            isGuestUser = false;
            authMetaUsername = typeof user.user_metadata?.username === "string"
              ? user.user_metadata.username.trim()
              : "";
            authEmail = user.email || "";
          }
        } catch (authErr) {
          console.warn("Supabase auth query error on dashboard mount:", authErr);
        }
      }

      // If no active Supabase session, verify local storage (guest seeker or local session)
      if (!activeUserId) {
        const localUserStr = localStorage.getItem("nivaran_auth_user");
        const localProfileStr = localStorage.getItem("nivaran_profile");

        if (localUserStr) {
          try {
            const localUser = JSON.parse(localUserStr);
            activeUserId = localUser.id || localUser.user_id;
            isGuestUser = Boolean(localUser.isGuest ?? true);
          } catch { }
        }

        if (!activeUserId && localProfileStr) {
          try {
            const localProfile = JSON.parse(localProfileStr);
            activeUserId = localProfile.id;
            isGuestUser = true;
          } catch { }
        }

        // If neither Supabase user nor local profile exists, redirect to auth
        if (!activeUserId) {
          router.push("/auth");
          return;
        }
      }

      setIsGuest(isGuestUser);

      if (!isSubscribed) return;

      // 2. Fetch Profile from Supabase (authoritative when present) or fall back to localStorage
      let loadedProfile = DEFAULT_PROFILE;
      let hasSupabaseProfile = false;
      if (supabase && isSupabaseConfigured() && isValidUuid(activeUserId)) {
        try {
          const { data: profRow } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", activeUserId)
            .maybeSingle();

          if (profRow) {
            hasSupabaseProfile = true;
            loadedProfile = {
              ...DEFAULT_PROFILE,
              ...profRow,
              selected_tracks: [profRow.active_track || "sm"],
            };
          }
        } catch (e) {
          console.warn("Error querying profile from Supabase:", e);
        }
      }

      // Only use localStorage profile when no Supabase profile row was found (guest / offline mode)
      if (!hasSupabaseProfile) {
        const savedProfile = localStorage.getItem("nivaran_profile");
        if (savedProfile) {
          try {
            const parsed = JSON.parse(savedProfile);
            loadedProfile = {
              ...loadedProfile,
              ...parsed,
              active_track: parsed.active_track || loadedProfile.active_track || "sm",
            };
          } catch { }
        }
      }

      if (activeUserId && loadedProfile.id === DEFAULT_PROFILE.id) {
        loadedProfile.id = activeUserId;
      }

      // Self-heal placeholder "Seeker" usernames for authenticated users using their real signup name
      if (!isGuestUser && isPlaceholderUsername(loadedProfile.username)) {
        let localAuthName = "";
        try {
          const rawAuth = localStorage.getItem("nivaran_auth_user");
          if (rawAuth) localAuthName = JSON.parse(rawAuth)?.username || "";
        } catch { }
        const emailHandle = authEmail ? authEmail.split("@")[0] : "";
        const realName =
          (!isPlaceholderUsername(authMetaUsername) ? authMetaUsername : "") ||
          (!isPlaceholderUsername(localAuthName) ? localAuthName.trim() : "") ||
          (emailHandle ? emailHandle.trim() : "");

        if (realName) {
          loadedProfile = { ...loadedProfile, username: realName };
          if (supabase && isSupabaseConfigured() && isValidUuid(activeUserId)) {
            try {
              const dbProfile = sanitizeProfileForDb(loadedProfile);
              await supabase.from("profiles").update({ username: realName }).eq("id", activeUserId);
              // Ensure profile row exists if it was missing
              if (!dbProfile.username) {
                await supabase.from("profiles").upsert({ ...dbProfile, username: realName });
              }
            } catch (healErr) {
              console.warn("Username sync warning:", healErr);
            }
          }
        }
      }

      if (isSubscribed) {
        setProfile(loadedProfile);
        localStorage.setItem("nivaran_profile", JSON.stringify(loadedProfile));
      }

      const activeTrack: TrackType = loadedProfile.active_track || "sm";
      if (isSubscribed) {
        setCurrentTrack(activeTrack);
      }

      // 3. Seed per-track progress from namespaced localStorage first, then merge authoritative Supabase rows per track
      const progressMap: Record<TrackType, DashboardTrackProgress> =
        readAllSavedTracksProgress(activeUserId);

      if (supabase && isSupabaseConfigured() && isValidUuid(activeUserId)) {
        try {
          const [trkRes, completedLogsRes] = await Promise.all([
            supabase
              .from("track_progress")
              .select(
                "id, track, current_day, streak, shields, severity_score, severity_level, target_days, survey_responses, started_date, timezone, updated_at"
              )
              .eq("user_id", activeUserId),
            supabase
              .from("daily_logs")
              .select("track, day_number, completed_at")
              .eq("user_id", activeUserId)
              .not("completed_at", "is", null),
          ]);

          const trkRows = trkRes?.data;
          const completedLogs = completedLogsRes?.data;
          const tracksWithCompletedLogs = new Set<TrackType>();
          if (completedLogs && completedLogs.length > 0) {
            completedLogs.forEach((log: any) => {
              const t = log.track as TrackType;
              if (t in progressMap) tracksWithCompletedLogs.add(t);
            });
          }

          if (trkRows && trkRows.length > 0) {
            trkRows.forEach((row: any) => {
              const t = row.track as TrackType;
              if (t in progressMap) {
                const remoteDay = Number(row.current_day) || 1;
                const remoteStreak = Number(row.streak) || 0;
                const remoteUpdatedMs = row.updated_at ? new Date(row.updated_at).getTime() : 0;
                const localUpdatedMs = progressMap[t].lastUpdatedAt
                  ? new Date(progressMap[t].lastUpdatedAt!).getTime()
                  : 0;
                const isAuthoritativeRemoteReset =
                  remoteDay <= 1 &&
                  remoteStreak === 0 &&
                  !tracksWithCompletedLogs.has(t) &&
                  remoteUpdatedMs > localUpdatedMs;
                if (isAuthoritativeRemoteReset) {
                  progressMap[t] = {
                    ...progressMap[t],
                    currentDay: 1,
                    streak: 0,
                    shields: row.shields ?? 1,
                    targetDays: Number(row.target_days) || 28,
                    lastUpdatedAt: row.updated_at,
                  };
                } else {
                  progressMap[t] = mergeTrackProgressEntry(progressMap[t], row);
                }
              }
            });

            if (trkRows[0]?.track && !loadedProfile.active_track) {
              loadedProfile.active_track = trkRows[0].track as TrackType;
            }
          }

          // Reconcile against completed daily_logs per track so a stale current_day: 1 never masks completed days,
          // while strictly clamping currentDay <= targetDays (never allowing Day totalDays + 1).
          if (completedLogs && completedLogs.length > 0) {
            completedLogs.forEach((log: any) => {
              const t = log.track as TrackType;
              const completedDay = Number(log.day_number) || 0;
              if (t in progressMap) {
                const tTotal = Math.max(1, Number(progressMap[t].targetDays) || 28);
                if (completedDay >= tTotal) {
                  progressMap[t] = {
                    ...progressMap[t],
                    currentDay: tTotal,
                    streak: Math.max(progressMap[t].streak || 0, Math.min(completedDay, tTotal)),
                  };
                  const existingFinalState = getSavedTaskState(activeUserId, t, tTotal);
                  if (existingFinalState) {
                    persistTaskStateToStorage(activeUserId, t, tTotal, existingFinalState, true);
                  }
                } else if (completedDay >= progressMap[t].currentDay) {
                  progressMap[t] = {
                    ...progressMap[t],
                    currentDay: Math.min(completedDay + 1, tTotal),
                    streak: Math.max(progressMap[t].streak || 0, completedDay),
                  };
                }
              }
            });
          }
          // Also clamp any already-overrun saved currentDay values cleanly back to targetDays
          ALL_TRACK_IDS.forEach((t) => {
            const tTotal = Math.max(1, Number(progressMap[t].targetDays) || 28);
            if ((progressMap[t].currentDay || 1) > tTotal) {
              progressMap[t] = { ...progressMap[t], currentDay: tTotal };
            }
          });
        } catch (trkErr) {
          console.warn("Error fetching track_progress from Supabase:", trkErr);
        }
      }

      if (isSubscribed) {
        setAllTracksProgress(progressMap);
        ALL_TRACK_IDS.forEach((t) => {
          persistTrackProgressToStorage(activeUserId, t, progressMap[t]);
        });
        persistTrackProgressToStorage(activeUserId, activeTrack, progressMap[activeTrack], progressMap);
      }

      const activeDayNumber = progressMap[activeTrack]?.currentDay || 1;
      const initialViewingDay = readSavedViewingDay(activeUserId, activeTrack, activeDayNumber);
      if (isSubscribed) {
        setViewingDay(initialViewingDay);
      }

      // 4. Fetch prescription for the actual viewed day: Check valid cache first across all localStorage keys
      let activeRx: PrescriptionResponse | null = getValidCachedPrescription(activeUserId, activeTrack, initialViewingDay);

      if (!activeRx && supabase && isSupabaseConfigured() && isValidUuid(activeUserId)) {
        try {
          const { data: rxRows } = await supabase
            .from("daily_prescriptions")
            .select("*")
            .eq("user_id", activeUserId)
            .eq("track", activeTrack)
            .eq("day_number", initialViewingDay)
            .limit(1);

          if (rxRows && rxRows.length > 0) {
            const row = rxRows[0];
            const parsedRx: PrescriptionResponse = {
              track: row.track,
              day_number: row.day_number,
              phase: row.phase,
              phase_name:
                row.phase === 1
                  ? "Acute Withdrawal & Stabilization"
                  : row.phase === 2
                    ? "Dopamine Rewiring & Habit Substitution"
                    : row.phase === 3
                      ? "Stress Inoculation & Trigger Mastery"
                      : "Neuroplastic Maintenance & Identity",
              computed_metrics: {
                bmi: 22.0,
                bmi_category: "normal",
                bmr: 1600,
                tdee: 2200,
                target_calories: row.diet_protocol?.calorie_target || 2050,
                hydration_liters: row.diet_protocol?.hydration_liters || 2.5,
                phase: row.phase,
                phase_name: "Phase " + row.phase,
              },
              special_mission: row.special_mission,
              routine_tasks: row.routine_tasks || [],
              diet_protocol: row.diet_protocol,
              exercise_protocol: row.exercise_protocol,
              mental_protocol: row.mental_protocol,
              why_this_works:
                row.why_this_works ||
                "Clinical behavioral activation protocol rewiring prefrontal dopamine circuits.",
            };
            if (!isDefaultFallbackTasks(parsedRx)) {
              activeRx = parsedRx;
            }
          }
        } catch (rxErr) {
          console.warn("Error querying daily_prescriptions from Supabase:", rxErr);
        }
      }

      if (activeRx && !isDefaultFallbackTasks(activeRx)) {
        if (isSubscribed) {
          setGuardedPrescription(activeRx);
          persistPrescriptionToStorage(activeUserId, activeRx);
          lockedPrescriptionRef.current = {
            track: activeTrack,
            day: initialViewingDay,
            isAiGenerated: true,
          };
          setIsLoadingPrescription(false);
        }
      } else {
        setIsLoadingPrescription(true);
        const genPayload: BiometricInput = {
          user_id: activeUserId,
          username: loadedProfile.username,
          age: loadedProfile.age,
          gender: loadedProfile.gender,
          height_cm: loadedProfile.height_cm,
          weight_kg: loadedProfile.weight_kg,
          activity_level: loadedProfile.activity_level,
          track: activeTrack,
          day_number: initialViewingDay,
          medical_flags: loadedProfile.medical_flags || [],
          medical_notes: loadedProfile.medical_notes || "",
          dietary_preference: loadedProfile.dietary_preference || "vegetarian",
          target_days: progressMap[activeTrack]?.targetDays || 28,
          severity_score: progressMap[activeTrack]?.severityScore,
          severity_level: progressMap[activeTrack]?.severityLevel,
          survey_responses: progressMap[activeTrack]?.surveyResponses,
        };
        try {
          const generatedRx = await generatePrescription(genPayload);
          if (isSubscribed && generatedRx) {
            setGuardedPrescription(generatedRx, true);
            persistPrescriptionToStorage(activeUserId, generatedRx);
            lockedPrescriptionRef.current = {
              track: activeTrack,
              day: initialViewingDay,
              isAiGenerated: !isDefaultFallbackTasks(generatedRx),
            };
          }
        } catch (genErr) {
          console.warn("Generate prescription fallback:", genErr);
          const fallbackRx = getFallbackPrescription(activeTrack, initialViewingDay);
          if (isSubscribed) {
            setGuardedPrescription(fallbackRx, true);
          }
        } finally {
          if (isSubscribed) {
            setIsLoadingPrescription(false);
          }
        }
      }

      // 5. Fetch viewed day's completed task IDs & late tasks: Dual-layer read (localStorage immediate + Supabase sync)
      const localTaskState = getSavedTaskState(activeUserId, activeTrack, initialViewingDay);
      const localLateTasks = getSavedLateTasks(activeUserId, activeTrack, initialViewingDay);
      const localDraftLate = getSavedDraftLateTasks(activeUserId, activeTrack, initialViewingDay);
      const localDayDone = getSavedDayComplete(activeUserId, activeTrack, initialViewingDay);
      const localCompletedAt = getSavedCompletedAt(activeUserId, activeTrack, initialViewingDay);
      const baseLocalState: TaskState = localTaskState || {
        specialMission: false,
        routineTasks: {},
        nutritionAdherence: false,
        mindMovement: false,
      };

      if (localTaskState && isSubscribed) {
        setTaskState(localTaskState);
      }
      if (isSubscribed) {
        const cleanLocalLate = mergeLateTasks(localLateTasks, [], baseLocalState);
        const cleanLocalDraft = filterOutLockedTasks(localDraftLate, baseLocalState, cleanLocalLate);
        lateTasksRef.current = cleanLocalLate;
        draftLateTasksRef.current = cleanLocalDraft;
        setLateTasks(cleanLocalLate);
        setDraftLateTasks(cleanLocalDraft);
        completedAtRef.current = localCompletedAt;
      }
      if (localDayDone && isSubscribed) {
        setIsDayCompleted(true);
      }

      if (supabase && isSupabaseConfigured() && isValidUuid(activeUserId)) {
        try {
          const { data: logRow } = await supabase
            .from("daily_logs")
            .select("tasks_completed, late_tasks, completed_at")
            .eq("user_id", activeUserId)
            .eq("track", activeTrack)
            .eq("day_number", initialViewingDay)
            .maybeSingle();

          if (logRow && isSubscribed) {
            const remoteState = restoreTaskStateFromCompletedIds(logRow.tasks_completed);
            const remoteLate = Array.isArray(logRow.late_tasks) ? logRow.late_tasks : [];
            const mergedState = mergeTaskStates(localTaskState, remoteState);
            const dirtyLocalLate = isLateTasksDirty(activeUserId, activeTrack, initialViewingDay);
            const resolvedLate = dirtyLocalLate
              ? filterOutOnTimeTasks(localLateTasks, mergedState)
              : mergeLateTasks(localLateTasks, remoteLate, mergedState);
            const resolvedDraft = filterOutLockedTasks(localDraftLate, mergedState, resolvedLate);
            const resolvedCompletedAt = logRow.completed_at || localCompletedAt || null;
            const mergedDone = localDayDone || Boolean(logRow.completed_at);

            lateTasksRef.current = resolvedLate;
            draftLateTasksRef.current = resolvedDraft;
            completedAtRef.current = resolvedCompletedAt;
            setTaskState(mergedState);
            setLateTasks(resolvedLate);
            setDraftLateTasks(resolvedDraft);
            setIsDayCompleted(mergedDone);
            persistTaskStateToStorage(activeUserId, activeTrack, initialViewingDay, mergedState, mergedDone);
            persistLateTasksToStorage(activeUserId, activeTrack, initialViewingDay, resolvedLate);
            persistDraftLateTasksToStorage(activeUserId, activeTrack, initialViewingDay, resolvedDraft);
            persistTaskMetaToStorage(activeUserId, activeTrack, initialViewingDay, mergedState, resolvedLate, resolvedDraft);
            persistCompletedAtToStorage(activeUserId, activeTrack, initialViewingDay, resolvedCompletedAt);

            if (dirtyLocalLate) {
              supabase
                .from("daily_logs")
                .upsert(
                  {
                    user_id: activeUserId,
                    track: activeTrack,
                    day_number: initialViewingDay,
                    tasks_completed: getCompletedTaskIds(mergedState),
                    late_tasks: resolvedLate,
                    completed_at: resolvedCompletedAt,
                  },
                  { onConflict: "user_id,track,day_number" }
                )
                .then(({ error }: { error: any }) => {
                  if (!error) setLateTasksDirty(activeUserId, activeTrack, initialViewingDay, false);
                });
            }
          } else if ((localTaskState || localLateTasks.length > 0) && isSubscribed) {
            // Local state has completed tasks not yet in Supabase - sync to cloud in background
            const completedIds = localTaskState ? getCompletedTaskIds(localTaskState) : [];
            const cleanLate = mergeLateTasks(
              localLateTasks,
              [],
              localTaskState || {
                specialMission: false,
                routineTasks: {},
                nutritionAdherence: false,
                mindMovement: false,
              }
            );
            lateTasksRef.current = cleanLate;
            completedAtRef.current = localCompletedAt || (localDayDone ? new Date().toISOString() : null);
            persistCompletedAtToStorage(activeUserId, activeTrack, initialViewingDay, completedAtRef.current);
            supabase
              .from("daily_logs")
              .upsert(
                {
                  user_id: activeUserId,
                  track: activeTrack,
                  day_number: initialViewingDay,
                  tasks_completed: completedIds,
                  late_tasks: cleanLate,
                  completed_at: completedAtRef.current,
                },
                { onConflict: "user_id,track,day_number" }
              )
              .then(({ error }: { error: any }) => {
                if (error) console.warn("Background daily_logs sync warning:", error);
              });
          }
        } catch (logErr) {
          console.warn("Error querying daily_logs from Supabase:", logErr);
        }
      }

      // 6. Load unlocked relics (Supabase primary + localStorage fallback) & evaluate Kintsugi Shield
      let loadedRelics: UserRelicRow[] = loadRelicsFromStorage(activeUserId);
      if (supabase && isSupabaseConfigured() && isValidUuid(activeUserId)) {
        try {
          const { data: relicRows } = await supabase
            .from("user_relics")
            .select("id, user_id, track, relic_key, stage, metadata, unlocked_at")
            .eq("user_id", activeUserId);

          if (relicRows && Array.isArray(relicRows)) {
            loadedRelics = relicRows as UserRelicRow[];
            saveRelicsToStorage(activeUserId, loadedRelics);
          }
        } catch (relicErr) {
          console.warn("Error fetching user_relics:", relicErr);
        }
      }

      // Drop stale Consistency Relics, proof state, and toast tracking for any track reset back to Day 1
      // (or any relic unlocked before the track's recorded reset timestamp).
      const resetTrackIds = (["sm", "sa", "gm", "jf"] as TrackType[]).filter((t) => {
        const prog = progressMap[t];
        if (!prog) return false;
        const tDays = Math.max(1, prog.targetDays || 28);
        const isResetToStart = (prog.currentDay || 1) <= 1 && (prog.streak || 0) === 0;
        return isResetToStart && !getSavedDayComplete(activeUserId, t, tDays);
      });
      const resetAtByTrack: Partial<Record<TrackType, number>> = {};
      if (typeof window !== "undefined") {
        (["sm", "sa", "gm", "jf"] as TrackType[]).forEach((t) => {
          try {
            const raw =
              localStorage.getItem(`nivaran_relic_reset_at_${activeUserId}_${t}`) ||
              localStorage.getItem(`nivaran_relic_reset_at_guest_${t}`);
            if (raw) {
              const ms = new Date(raw).getTime();
              if (Number.isFinite(ms)) resetAtByTrack[t] = ms;
            }
          } catch { }
        });
      }
      const prevRelicsLen = loadedRelics.length;
      const staleRelicRows = loadedRelics.filter((r) => {
        const rt = r.track as TrackType;
        if (resetTrackIds.includes(rt)) return true;
        const cutoff = resetAtByTrack[rt];
        if (cutoff && r.unlocked_at) {
          const unlockedMs = new Date(r.unlocked_at).getTime();
          if (Number.isFinite(unlockedMs) && unlockedMs < cutoff) return true;
        }
        return false;
      });
      resetTrackIds.forEach((t) => {
        clearTrackProofStorage(activeUserId, t);
        Array.from(shownRelicKeysRef.current).forEach((shownKey) => {
          if (shownKey.startsWith(`${t}:`)) {
            shownRelicKeysRef.current.delete(shownKey);
          }
        });
      });
      if (staleRelicRows.length > 0) {
        const staleSet = new Set(staleRelicRows);
        loadedRelics = loadedRelics.filter((r) => !staleSet.has(r));
      }
      if (loadedRelics.length !== prevRelicsLen) {
        saveRelicsToStorage(activeUserId, loadedRelics);
        if (supabase && isSupabaseConfigured() && isValidUuid(activeUserId)) {
          resetTrackIds.forEach((t) => {
            supabase
              .from("user_relics")
              .delete()
              .eq("user_id", activeUserId)
              .eq("track", t)
              .then(() => { }, () => { });
          });
          staleRelicRows
            .filter((r) => !resetTrackIds.includes(r.track as TrackType) && isValidUuid(r.id))
            .forEach((r) => {
              supabase
                .from("user_relics")
                .delete()
                .eq("id", r.id)
                .eq("user_id", activeUserId)
                .then(() => { }, () => { });
            });
        }
      }

      const activeProgOnLoad = progressMap[activeTrack];
      const shieldCheck = checkKintsugiShieldOnLoad({
        lastUpdatedAt: activeProgOnLoad?.lastUpdatedAt,
        currentStreak: activeProgOnLoad?.streak || 0,
        shields: activeProgOnLoad?.shields ?? 1,
        timezone: activeProgOnLoad?.timezone || "Asia/Kolkata",
      });

      if (shieldCheck.action === "repaired" || shieldCheck.action === "reset") {
        const nowIsoLoad = new Date().toISOString();
        progressMap[activeTrack] = {
          ...activeProgOnLoad,
          streak: shieldCheck.newStreak,
          shields: shieldCheck.newShields,
          lastUpdatedAt: nowIsoLoad,
        };
        if (isSubscribed) {
          setAllTracksProgress({ ...progressMap });
          localStorage.setItem("nivaran_all_tracks_progress", JSON.stringify(progressMap));
        }

        if (supabase && isSupabaseConfigured() && isValidUuid(activeUserId)) {
          try {
            await supabase.from("track_progress").upsert(
              sanitizeTrackProgressForDb({
                user_id: activeUserId,
                track: activeTrack,
                current_day: activeProgOnLoad.currentDay,
                streak: shieldCheck.newStreak,
                shields: shieldCheck.newShields,
                target_days: activeProgOnLoad.targetDays,
                severity_score: activeProgOnLoad.severityScore,
                severity_level: activeProgOnLoad.severityLevel,
                survey_responses: activeProgOnLoad.surveyResponses,
                started_date: activeProgOnLoad.startedDate,
                timezone: activeProgOnLoad.timezone,
                updated_at: nowIsoLoad,
              }),
              { onConflict: "user_id,track" }
            );
          } catch (shieldSyncErr) {
            console.warn("Shield check sync warning:", shieldSyncErr);
          }
        }

        if (shieldCheck.action === "repaired") {
          const repairedStage = getArtifactStage(
            Math.max(0, (activeProgOnLoad.currentDay || 1) - 1),
            activeProgOnLoad.targetDays || 28
          );
          const alreadyHasKintsugi = loadedRelics.some(
            (r) => r.track === activeTrack && r.relic_key === "kintsugi_return"
          );

          if (!alreadyHasKintsugi) {
            const newKintsugiRow: UserRelicRow = {
              id: `local-kintsugi-${Date.now()}`,
              user_id: activeUserId || "guest",
              track: activeTrack,
              relic_key: "kintsugi_return",
              stage: repairedStage,
              metadata: {
                completedDays: Math.max(0, (activeProgOnLoad.currentDay || 1) - 1),
                targetDays: activeProgOnLoad.targetDays || 28,
                streak: shieldCheck.newStreak,
              },
              unlocked_at: nowIsoLoad,
            };

            if (supabase && isSupabaseConfigured() && isValidUuid(activeUserId)) {
              try {
                const { data: inserted } = await supabase
                  .from("user_relics")
                  .upsert(
                    {
                      user_id: activeUserId,
                      track: activeTrack,
                      relic_key: "kintsugi_return",
                      stage: repairedStage,
                      metadata: newKintsugiRow.metadata,
                    },
                    { onConflict: "user_id,track,relic_key" }
                  )
                  .select("id, user_id, track, relic_key, stage, metadata, unlocked_at")
                  .maybeSingle();

                if (inserted) {
                  loadedRelics = [...loadedRelics, inserted as UserRelicRow];
                } else {
                  loadedRelics = [...loadedRelics, newKintsugiRow];
                }
              } catch {
                loadedRelics = [...loadedRelics, newKintsugiRow];
              }
            } else {
              loadedRelics = [...loadedRelics, newKintsugiRow];
            }
            saveRelicsToStorage(activeUserId, loadedRelics);
          }

          if (isSubscribed) {
            setKintsugiRepaired(true);
            const kintsugiId = `${activeTrack}:kintsugi_return`;
            if (!shownRelicKeysRef.current.has(kintsugiId)) {
              shownRelicKeysRef.current.add(kintsugiId);
              revealSeqRef.current += 1;
              setRevealPayload({
                instanceId: `reveal-${revealSeqRef.current}-${Date.now()}`,
                track: activeTrack,
                stage: repairedStage,
                newRelicKeys: alreadyHasKintsugi ? [] : ["kintsugi_return"],
                kintsugiNotice: true,
              });
            }
          }
        }
      }

      if (isSubscribed) {
        setUserRelics(loadedRelics);
      }
    }

    initializeDashboard();

    return () => {
      isSubscribed = false;
    };
  }, []);

  // Fetch prescription for a specific track and day
  const fetchTrackPrescription = async (
    track: TrackType,
    day: number,
    activeProf: UserProfile = profile,
    forceRefresh: boolean = false
  ) => {
    // 0. Guard against redundant fetches or overwriting already locked AI tasks for the same track & day
    if (
      !forceRefresh &&
      lockedPrescriptionRef.current.track === track &&
      lockedPrescriptionRef.current.day === day &&
      lockedPrescriptionRef.current.isAiGenerated &&
      prescription.track === track &&
      prescription.day_number === day &&
      !isDefaultFallbackTasks(prescription)
    ) {
      setIsLoadingPrescription(false);
      return;
    }

    // 1. Check local storage cache immediately across all keys
    if (!forceRefresh) {
      const cached = getValidCachedPrescription(activeProf.id, track, day);
      if (cached) {
        setGuardedPrescription(cached);
        persistPrescriptionToStorage(activeProf.id, cached);
        lockedPrescriptionRef.current = {
          track,
          day,
          isAiGenerated: true,
        };
        setIsLoadingPrescription(false);
        return;
      }
    }

    // 2. Check Supabase cache
    const supabase = getSupabaseBrowserClient();
    if (!forceRefresh && supabase && isSupabaseConfigured() && isValidUuid(activeProf.id)) {
      try {
        const { data: rxRows } = await supabase
          .from("daily_prescriptions")
          .select("*")
          .eq("user_id", activeProf.id)
          .eq("track", track)
          .eq("day_number", day)
          .limit(1);

        if (rxRows && rxRows.length > 0) {
          const row = rxRows[0];
          const cachedRx: PrescriptionResponse = {
            track: row.track,
            day_number: row.day_number,
            phase: row.phase,
            phase_name:
              row.phase === 1
                ? "Acute Withdrawal & Stabilization"
                : row.phase === 2
                  ? "Dopamine Rewiring & Habit Substitution"
                  : row.phase === 3
                    ? "Stress Inoculation & Trigger Mastery"
                    : "Neuroplastic Maintenance & Identity",
            computed_metrics: {
              bmi: 22.0,
              bmi_category: "normal",
              bmr: 1600,
              tdee: 2200,
              target_calories: row.diet_protocol?.calorie_target || 2050,
              hydration_liters: row.diet_protocol?.hydration_liters || 2.5,
              phase: row.phase,
              phase_name: "Phase " + row.phase,
            },
            special_mission: row.special_mission,
            routine_tasks: row.routine_tasks || [],
            diet_protocol: row.diet_protocol,
            exercise_protocol: row.exercise_protocol,
            mental_protocol: row.mental_protocol,
            why_this_works:
              row.why_this_works ||
              "Clinical behavioral activation protocol rewiring prefrontal dopamine circuits.",
          };
          if (!isDefaultFallbackTasks(cachedRx)) {
            setGuardedPrescription(cachedRx);
            persistPrescriptionToStorage(activeProf.id, cachedRx);
            lockedPrescriptionRef.current = {
              track,
              day,
              isAiGenerated: true,
            };
            setIsLoadingPrescription(false);
            return;
          }
        }
      } catch (e) {
        console.warn("Supabase track prescription check failed:", e);
      }
    }

    // 3. Do NOT flash temporary/fallback tasks before the real Supabase/API prescription resolves.
    //    Keep a clean empty shell for (track, day) so tasks never swap after a delay.
    if (prescription.track !== track || Number(prescription.day_number) !== Number(day)) {
      setGuardedPrescription(createEmptyPrescriptionShell(track, day), true);
      lockedPrescriptionRef.current = {
        track,
        day,
        isAiGenerated: false,
      };
    }

    const reqId = `${track}_${day}_${Date.now()}`;
    activeReqRef.current = reqId;
    setIsLoadingPrescription(true);

    const payload: BiometricInput = {
      user_id: activeProf.id,
      username: activeProf.username,
      age: activeProf.age,
      gender: activeProf.gender,
      height_cm: activeProf.height_cm,
      weight_kg: activeProf.weight_kg,
      activity_level: activeProf.activity_level,
      track,
      day_number: day,
      medical_flags: activeProf.medical_flags || [],
      medical_notes: activeProf.medical_notes || "",
      dietary_preference: activeProf.dietary_preference || "vegetarian",
      recent_urge_triggers: activeProf.recent_urge_triggers || [],
      target_days: allTracksProgress[track]?.targetDays || 28,
      severity_score: allTracksProgress[track]?.severityScore,
      severity_level: allTracksProgress[track]?.severityLevel,
      survey_responses: allTracksProgress[track]?.surveyResponses,
    };

    try {
      const res = await generatePrescription(payload, forceRefresh);
      if (activeReqRef.current === reqId && res) {
        setGuardedPrescription(res, true);
        persistPrescriptionToStorage(activeProf.id, res, true);
        lockedPrescriptionRef.current = {
          track,
          day,
          isAiGenerated: !isDefaultFallbackTasks(res),
        };
      }
    } catch (err) {
      console.warn("Using local fallback prescription:", err);
      if (activeReqRef.current === reqId) {
        setGuardedPrescription((prev) => {
          if (prev.track === track && Number(prev.day_number) === Number(day) && !isDefaultFallbackTasks(prev)) {
            return prev;
          }
          return getFallbackPrescription(track, day);
        }, true);
      }
    } finally {
      if (activeReqRef.current === reqId) {
        setIsLoadingPrescription(false);
      }
    }
  };

  // Keep lightweight refs aligned with live state for safe background callbacks
  useEffect(() => {
    taskStateRef.current = taskState;
  }, [taskState]);

  useEffect(() => {
    viewingDayRef.current = viewingDay;
  }, [viewingDay]);

  useEffect(() => {
    currentTrackRef.current = currentTrack;
  }, [currentTrack]);

  // Clear pending timers on unmount
  useEffect(() => {
    return () => {
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
      if (advanceFeedbackTimerRef.current) clearTimeout(advanceFeedbackTimerRef.current);
      if (artifactPulseTimerRef.current) clearTimeout(artifactPulseTimerRef.current);
      if (btnAnticipateTimerRef.current) clearTimeout(btnAnticipateTimerRef.current);
    };
  }, []);

  // Spark arrival & cleanup handlers (non-blocking, auto-cleans completed flights)
  const handleSparkImpact = useCallback(() => {
    setIsArtifactPulsing(false);
    if (artifactPulseTimerRef.current) clearTimeout(artifactPulseTimerRef.current);
    requestAnimationFrame(() => {
      setIsArtifactPulsing(true);
      artifactPulseTimerRef.current = setTimeout(() => {
        setIsArtifactPulsing(false);
      }, 1340);
    });
  }, []);

  const handleSparkComplete = useCallback((id: string) => {
    setSparkFlights((prev) => prev.filter((f) => f.id !== id));
  }, []);

  // Synchronize Task Completion & Late Completion State from dual-layer storage on track/viewingDay change
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (skipNextDayHydrateRef.current) {
      skipNextDayHydrateRef.current = false;
      return;
    }
    const saved = getSavedTaskState(profile.id, currentTrack, viewingDay);
    const resolvedState: TaskState = saved || {
      specialMission: false,
      routineTasks: {},
      nutritionAdherence: false,
      mindMovement: false,
    };
    setTaskState(resolvedState);

    const savedLate = mergeLateTasks(
      getSavedLateTasks(profile.id, currentTrack, viewingDay),
      [],
      resolvedState
    );
    const savedDraftLate = filterOutLockedTasks(
      getSavedDraftLateTasks(profile.id, currentTrack, viewingDay),
      resolvedState,
      savedLate
    );
    lateTasksRef.current = savedLate;
    draftLateTasksRef.current = savedDraftLate;
    setLateTasks(savedLate);
    setDraftLateTasks(savedDraftLate);

    const savedDone = getSavedDayComplete(profile.id, currentTrack, viewingDay);
    const savedCompletedAt = getSavedCompletedAt(profile.id, currentTrack, viewingDay);
    completedAtRef.current = savedCompletedAt;
    setIsDayCompleted(savedDone);
  }, [currentTrack, viewingDay, profile.id]);

  // ========================================================
  // 2. TASK COMPLETION: Dual-layer persistence (localStorage immediate + Supabase background)
  // ========================================================
  const updateTasks = useCallback(
    (updater: (prev: TaskState) => TaskState) => {
      // Past days are handled strictly via markTaskLate (on-time tasks are locked/read-only)
      if (viewingDay < currentDayNumber) return;

      setTaskState((prev) => {
        const next = updater(prev);

        // 1. Instantly save progress to dual-layer localStorage (keyed by user/guest ID & track/day)
        persistTaskStateToStorage(profile.id, currentTrack, viewingDay, next);

        // Keep per-track progress snapshot aligned with actual active currentDayNumber (never viewingDay)
        const activeProg = allTracksProgress[currentTrack] || {
          currentDay: currentDayNumber,
          streak: 0,
          shields: 1,
          targetDays: targetDays,
        };
        persistTrackProgressToStorage(profile.id, currentTrack, {
          ...activeProg,
          currentDay: currentDayNumber,
          targetDays,
        });

        // 2. Persist completed task array into daily_logs in Supabase in background if authenticated
        const completedIds = getCompletedTaskIds(next);
        const targetDay = viewingDay;
        const targetTrack = currentTrack;
        const targetLate = lateTasksRef.current;
        const targetCompletedAt = isDayCompleted ? completedAtRef.current : null;
        const supabase = getSupabaseBrowserClient();
        if (supabase && isSupabaseConfigured() && isValidUuid(profile.id)) {
          (async () => {
            try {
              const { error } = await supabase
                .from("daily_logs")
                .upsert(
                  {
                    user_id: profile.id,
                    track: targetTrack,
                    day_number: targetDay,
                    tasks_completed: completedIds,
                    late_tasks: targetLate,
                    completed_at: targetCompletedAt,
                  },
                  { onConflict: "user_id,track,day_number" }
                );
              if (error) console.warn("Supabase daily_logs task sync warning:", error);
            } catch (err) {
              console.warn("Supabase task sync error:", err);
            }
          })();
        }

        return next;
      });
    },
    [profile.id, currentTrack, currentDayNumber, viewingDay, allTracksProgress, targetDays, isDayCompleted]
  );

  // Toggle an incomplete or draft late-completed task on a past day.
  // On-time completed tasks and previously saved/locked late tasks remain permanently read-only.
  const toggleDraftLateTask = useCallback(
    (taskId: string) => {
      if (viewingDay >= currentDayNumber) return;

      const onTimeSet = new Set(getCompletedTaskIds(taskState));
      if (onTimeSet.has(taskId)) return; // Already completed on time — permanently locked
      if (lateTasksRef.current.includes(taskId)) return; // Already saved & locked late — permanently locked

      const targetTrack = currentTrack;
      const targetDay = viewingDay;
      const isCurrentlyDraft = draftLateTasksRef.current.includes(taskId);
      const nextDraft = isCurrentlyDraft
        ? draftLateTasksRef.current.filter((id) => id !== taskId)
        : Array.from(new Set([...draftLateTasksRef.current, taskId]));

      // Persist draft state & explicit { isLateCompletion, isLocked } metadata in localStorage
      draftLateTasksRef.current = nextDraft;
      setDraftLateTasks(nextDraft);
      persistDraftLateTasksToStorage(profile.id, targetTrack, targetDay, nextDraft);
      persistTaskMetaToStorage(
        profile.id,
        targetTrack,
        targetDay,
        taskState,
        lateTasksRef.current,
        nextDraft
      );
    },
    [viewingDay, currentDayNumber, currentTrack, taskState, profile.id]
  );

  // Permanently save & lock all draft late-completed tasks for the currently viewed past day
  const handleSaveAndLockLateTasks = useCallback(async () => {
    if (viewingDay >= currentDayNumber) return;
    if (draftLateTasksRef.current.length === 0) return;

    const targetTrack = currentTrack;
    const targetDay = viewingDay;
    const targetOnTimeIds = getCompletedTaskIds(taskState);
    const nextLockedLate = filterOutOnTimeTasks(
      [...lateTasksRef.current, ...draftLateTasksRef.current],
      taskState
    );
    const preservedCompletedAt =
      completedAtRef.current || getSavedCompletedAt(profile.id, targetTrack, targetDay);

    setSavingLateTasks(true);

    // 1. Promote draft late tasks into locked late tasks immediately
    lateTasksRef.current = nextLockedLate;
    draftLateTasksRef.current = [];
    setLateTasks(nextLockedLate);
    setDraftLateTasks([]);
    persistLateTasksToStorage(profile.id, targetTrack, targetDay, nextLockedLate);
    persistDraftLateTasksToStorage(profile.id, targetTrack, targetDay, []);
    persistTaskMetaToStorage(profile.id, targetTrack, targetDay, taskState, nextLockedLate, []);
    setLateTasksDirty(profile.id, targetTrack, targetDay, true);

    // 2. Persist finalized locked late_tasks to Supabase daily_logs while preserving on-time tasks & completed_at
    const supabase = getSupabaseBrowserClient();
    if (supabase && isSupabaseConfigured() && isValidUuid(profile.id)) {
      try {
        const { error } = await supabase
          .from("daily_logs")
          .upsert(
            {
              user_id: profile.id,
              track: targetTrack,
              day_number: targetDay,
              tasks_completed: targetOnTimeIds,
              late_tasks: nextLockedLate,
              completed_at: preservedCompletedAt,
            },
            { onConflict: "user_id,track,day_number" }
          );
        if (error) {
          console.warn("Supabase lock late tasks sync warning:", error);
        } else {
          setLateTasksDirty(profile.id, targetTrack, targetDay, false);
        }
      } catch (err) {
        console.warn("Supabase lock late tasks sync error:", err);
      }
    } else {
      setLateTasksDirty(profile.id, targetTrack, targetDay, false);
    }

    setSavingLateTasks(false);
  }, [viewingDay, currentDayNumber, currentTrack, taskState, profile.id]);

  const hasWorkingTasks =
    Boolean(prescription.special_mission?.trim()) &&
    Array.isArray(prescription.routine_tasks) &&
    prescription.routine_tasks.length > 0;
  const isViewingPrescriptionReady =
    prescription.track === currentTrack &&
    Number(prescription.day_number) === Number(viewingDay) &&
    hasWorkingTasks;

  // Toggles (past days lock on-time & saved late tasks; draft late tasks remain toggleable until locked)
  const toggleSpecialMission = useCallback(() => {
    if (isPastDay) {
      if (!isViewingPrescriptionReady || isLoadingPrescription) return;
      if (taskState.specialMission || lateTasks.includes("special_mission")) return; // Locked
      toggleDraftLateTask("special_mission");
      return;
    }
    updateTasks((prev) => ({ ...prev, specialMission: !prev.specialMission }));
  }, [isPastDay, isViewingPrescriptionReady, isLoadingPrescription, taskState.specialMission, lateTasks, toggleDraftLateTask, updateTasks]);

  const toggleRoutineTask = useCallback((index: number) => {
    if (isPastDay) {
      if (!isViewingPrescriptionReady || isLoadingPrescription) return;
      const taskId = `routine_${index}`;
      if (taskState.routineTasks[index] || lateTasks.includes(taskId)) return; // Locked
      toggleDraftLateTask(taskId);
      return;
    }
    updateTasks((prev) => ({
      ...prev,
      routineTasks: {
        ...prev.routineTasks,
        [index]: !prev.routineTasks[index],
      },
    }));
  }, [isPastDay, isViewingPrescriptionReady, isLoadingPrescription, taskState.routineTasks, lateTasks, toggleDraftLateTask, updateTasks]);

  const toggleNutrition = () => {
    if (isPastDay) return;
    updateTasks((prev) => ({ ...prev, nutritionAdherence: !prev.nutritionAdherence }));
  };

  const toggleMindMovement = () => {
    if (isPastDay) return;
    updateTasks((prev) => ({ ...prev, mindMovement: !prev.mindMovement }));
  };

  // Locked vs Draft Late task lookup maps for UI rendering
  const lockedLateTaskSet = useMemo(() => new Set(lateTasks), [lateTasks]);
  const draftLateTaskSet = useMemo(() => new Set(draftLateTasks), [draftLateTasks]);

  const isSpecialOnTime = Boolean(taskState.specialMission);
  const isSpecialLockedLate = !isSpecialOnTime && lockedLateTaskSet.has("special_mission");
  const isSpecialDraftLate =
    !isSpecialOnTime && !isSpecialLockedLate && draftLateTaskSet.has("special_mission");
  const isSpecialLate = isSpecialLockedLate || isSpecialDraftLate;
  const isSpecialChecked = isSpecialOnTime || isSpecialLate;
  // On-time completed tasks and saved/locked late tasks are read-only; draft late tasks stay editable
  const isSpecialLocked = isPastDay && (isSpecialOnTime || isSpecialLockedLate);

  const routineTasksList = prescription.routine_tasks || [];
  const lockedLateRoutineMap = useMemo(() => {
    const map: Record<number, boolean> = {};
    routineTasksList.forEach((_, idx) => {
      if (!taskState.routineTasks[idx] && lockedLateTaskSet.has(`routine_${idx}`)) {
        map[idx] = true;
      }
    });
    return map;
  }, [routineTasksList, taskState.routineTasks, lockedLateTaskSet]);

  const draftLateRoutineMap = useMemo(() => {
    const map: Record<number, boolean> = {};
    routineTasksList.forEach((_, idx) => {
      if (
        !taskState.routineTasks[idx] &&
        !lockedLateTaskSet.has(`routine_${idx}`) &&
        draftLateTaskSet.has(`routine_${idx}`)
      ) {
        map[idx] = true;
      }
    });
    return map;
  }, [routineTasksList, taskState.routineTasks, lockedLateTaskSet, draftLateTaskSet]);

  // Combined late map passed into SpringCheck
  const allLateRoutineMap = useMemo(() => {
    const map: Record<number, boolean> = { ...lockedLateRoutineMap };
    Object.keys(draftLateRoutineMap).forEach((k) => {
      map[Number(k)] = true;
    });
    return map;
  }, [lockedLateRoutineMap, draftLateRoutineMap]);

  // Completion calculation (disjoint on-time + locked late + draft late counts)
  const completedRoutineOnTime = routineTasksList.reduce(
    (acc, _, idx) => (taskState.routineTasks[idx] ? acc + 1 : acc),
    0
  );
  const completedRoutineLockedLate = routineTasksList.reduce(
    (acc, _, idx) => (lockedLateRoutineMap[idx] ? acc + 1 : acc),
    0
  );
  const completedRoutineDraftLate = routineTasksList.reduce(
    (acc, _, idx) => (draftLateRoutineMap[idx] ? acc + 1 : acc),
    0
  );

  const totalTasks = 1 + routineTasksList.length; // 1 Special Mission + routine tasks
  const draftLateCount = (isSpecialDraftLate ? 1 : 0) + completedRoutineDraftLate;
  const lockedLateCount = (isSpecialLockedLate ? 1 : 0) + completedRoutineLockedLate;
  const lateCompletedCount = lockedLateCount + draftLateCount;
  const completedTasks =
    (isSpecialChecked ? 1 : 0) +
    completedRoutineOnTime +
    completedRoutineLockedLate +
    completedRoutineDraftLate;
  const incompleteTasksCount = Math.max(0, totalTasks - completedTasks);

  const allTasksCompleted = completedTasks === totalTasks && totalTasks > 0;
  const canCompleteDay = completedTasks >= 1;

  // Memoized UI props & callbacks to prevent unnecessary child re-renders
  const unlockedRelicCount = useMemo(() => {
    const prog = allTracksProgress[currentTrack];
    const isResetToStart = (prog?.currentDay || 1) <= 1 && (prog?.streak || 0) === 0;
    if (isResetToStart) return 0;
    return userRelics.filter((r) => r.track === currentTrack).length;
  }, [userRelics, currentTrack, allTracksProgress]);

  const phaseLabel = useMemo(
    () =>
      `Phase ${prescription.phase || 1} · ${prescription.phase_name?.replace(/^Phase \d+\s*[·-]\s*/, "") || "Acute Stabilization"
      }`,
    [prescription.phase, prescription.phase_name]
  );

  const hasSovereignFinishRelic = useMemo(
    () =>
      currentDayNumber >= targetDays &&
      userRelics.some(
        (r) => r.track === currentTrack && r.relic_key === "sovereign_finish"
      ),
    [userRelics, currentTrack, currentDayNumber, targetDays]
  );

  const isPlanCompleted = useMemo(() => {
    if (currentDayNumber < targetDays) return false;
    if (rawCurrentDay > targetDays) return true;
    if (hasSovereignFinishRelic) return true;
    if (currentDayNumber >= targetDays && isDayCompleted) return true;
    if (isMounted && currentDayNumber >= targetDays) {
      return getSavedDayComplete(profile.id, currentTrack, targetDays);
    }
    return false;
  }, [
    rawCurrentDay,
    targetDays,
    hasSovereignFinishRelic,
    currentDayNumber,
    isDayCompleted,
    isMounted,
    profile.id,
    currentTrack,
  ]);

  const handleOpenVault = useCallback(() => {
    setRevealPayload(null);
    setIsVaultOpen(true);
  }, []);
  const handleDismissReveal = useCallback(() => setRevealPayload(null), []);
  const handleCloseSidebar = useCallback(() => setSidebarDrawerOpen(false), []);
  const handleCloseSOS = useCallback(() => setIsSOSOpen(false), []);

  // Silently prefetch & refine Day X+1 immediately after mount (idle callback, no click delay)
  // Strictly stops when currentDay >= targetDays or plan is completed (never prefetches totalDays + 1).
  useEffect(() => {
    if (
      !isMounted ||
      isGuest ||
      !isViewingCurrentDay ||
      !isViewingPrescriptionReady ||
      currentDayNumber >= targetDays ||
      isPlanCompleted
    ) {
      return;
    }
    const targetTrack = currentTrack;
    const targetDay = currentDayNumber + 1;
    if (targetDay > targetDays) return;
    const currentDayRx = prescription;
    const prefetchKey = `${profile.id || "guest"}_${targetTrack}_${targetDay}`;
    if (prefetchedKeysRef.current.has(prefetchKey)) return;

    const alreadyCached = getValidCachedPrescription(profile.id, targetTrack, targetDay);
    if (alreadyCached && !isSameTaskSet(alreadyCached, currentDayRx)) {
      prefetchedRxMapRef.current[prefetchKey] = alreadyCached;
      prefetchedKeysRef.current.add(prefetchKey);
      return;
    }

    prefetchedKeysRef.current.add(prefetchKey);
    const activeProg = allTracksProgress[targetTrack];
    const prefetchPayload: BiometricInput = {
      user_id: profile.id,
      username: profile.username,
      age: profile.age,
      gender: profile.gender,
      height_cm: profile.height_cm,
      weight_kg: profile.weight_kg,
      activity_level: profile.activity_level,
      track: targetTrack,
      day_number: targetDay,
      current_day: targetDay,
      medical_flags: profile.medical_flags || [],
      medical_notes: profile.medical_notes || "",
      dietary_preference: profile.dietary_preference || "vegetarian",
      recent_urge_triggers: profile.recent_urge_triggers || [],
      target_days: activeProg?.targetDays || 28,
      severity_score: activeProg?.severityScore,
      severity_level: activeProg?.severityLevel,
      survey_responses: activeProg?.surveyResponses,
    };

    const runPrefetch = () => {
      generatePrescription(prefetchPayload, false)
        .then((res) => {
          if (
            !res ||
            res.track !== targetTrack ||
            Number(res.day_number) !== Number(targetDay) ||
            isSameTaskSet(res, currentDayRx)
          ) {
            prefetchedKeysRef.current.delete(prefetchKey);
            return;
          }
          // Always cache distinct completed prefetches keyed by (user, track, targetDay)
          prefetchedRxMapRef.current[prefetchKey] = res;
          persistPrescriptionToStorage(profile.id, res, true);
        })
        .catch(() => {
          prefetchedKeysRef.current.delete(prefetchKey);
        });
    };

    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const idleId = (window as Window & {
        requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback: (id: number) => void;
      }).requestIdleCallback(runPrefetch, { timeout: 600 });
      return () => {
        (window as Window & { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(idleId);
      };
    }

    const timerId = setTimeout(runPrefetch, 0);
    return () => {
      clearTimeout(timerId);
    };
  }, [
    isMounted,
    isGuest,
    isViewingCurrentDay,
    isViewingPrescriptionReady,
    currentDayNumber,
    currentTrack,
    profile,
    allTracksProgress,
  ]);

  // Handle Track Switching: Safely save outgoing track state & restore incoming track's exact progress
  const handleSelectTrack = async (track: TrackType) => {
    if (track === currentTrack) return;

    // 1. Save outgoing track's latest progress & viewingDay under its own namespaced keys before switching
    const outgoingTrack = currentTrack;
    const outgoingProg = allTracksProgress[outgoingTrack] || {
      currentDay: currentDayNumber,
      streak: 0,
      shields: 1,
      targetDays: targetDays,
    };
    persistTrackProgressToStorage(profile.id, outgoingTrack, outgoingProg);
    persistViewingDayToStorage(profile.id, outgoingTrack, viewingDay);

    // 2. Reconcile incoming track's progress from React state + namespaced per-track localStorage
    const storedMap = readAllSavedTracksProgress(profile.id);
    const baseIncoming: DashboardTrackProgress = allTracksProgress[track] || {
      currentDay: 1,
      streak: 0,
      shields: 1,
      targetDays: 28,
    };
    const resolvedIncoming = mergeTrackProgressEntry(baseIncoming, storedMap[track]);
    const nextMap: Record<TrackType, DashboardTrackProgress> = {
      ...storedMap,
      ...allTracksProgress,
      [outgoingTrack]: outgoingProg,
      [track]: resolvedIncoming,
    };

    const day = resolvedIncoming.currentDay || 1;
    const restoredViewingDay = readSavedViewingDay(profile.id, track, day);
    const reqId = `${track}_${day}_${Date.now()}`;
    activeDayViewReqRef.current = reqId;
    setIsRefiningNextDayRx(false);
    setDaySyncError(null);
    setRevealPayload(null);

    const updated = { ...profile, active_track: track };
    setAllTracksProgress(nextMap);
    setCurrentTrack(track);
    setViewingDay(restoredViewingDay);
    setProfile(updated);

    if (typeof window !== "undefined") {
      localStorage.setItem("nivaran_profile", JSON.stringify(updated));
      persistTrackProgressToStorage(profile.id, track, resolvedIncoming, nextMap);
    }

    // 3. Immediately restore tasks, late tasks, draft late tasks, and day completion for incoming track
    const savedForTrack = getSavedTaskState(profile.id, track, restoredViewingDay) || {
      specialMission: false,
      routineTasks: {},
      nutritionAdherence: false,
      mindMovement: false,
    };
    const savedLateForTrack = mergeLateTasks(
      getSavedLateTasks(profile.id, track, restoredViewingDay),
      [],
      savedForTrack
    );
    const savedDraftLateForTrack = filterOutLockedTasks(
      getSavedDraftLateTasks(profile.id, track, restoredViewingDay),
      savedForTrack,
      savedLateForTrack
    );
    const isTrackDayDone = getSavedDayComplete(profile.id, track, restoredViewingDay);
    const savedTrackCompletedAt = getSavedCompletedAt(profile.id, track, restoredViewingDay);
    setTaskState(savedForTrack);
    lateTasksRef.current = savedLateForTrack;
    draftLateTasksRef.current = savedDraftLateForTrack;
    setLateTasks(savedLateForTrack);
    setDraftLateTasks(savedDraftLateForTrack);
    completedAtRef.current = savedTrackCompletedAt;
    setIsDayCompleted(isTrackDayDone);

    // If switched to a reset/unstarted track (Day 1, streak 0), ensure stale relics & popper keys are cleared in memory
    if ((resolvedIncoming.currentDay || 1) <= 1 && (resolvedIncoming.streak || 0) === 0) {
      Array.from(shownRelicKeysRef.current).forEach((shownKey) => {
        if (shownKey.startsWith(`${track}:`)) {
          shownRelicKeysRef.current.delete(shownKey);
        }
      });
      setUserRelics((prev) => {
        const next = prev.filter((r) => r.track !== track);
        if (next.length !== prev.length) {
          saveRelicsToStorage(profile.id, next);
          return next;
        }
        return prev;
      });
    }

    // Show cached prescription synchronously if available while syncing remote data
    fetchTrackPrescription(track, restoredViewingDay, updated);

    const supabase = getSupabaseBrowserClient();
    if (supabase && isSupabaseConfigured() && isValidUuid(profile.id)) {
      try {
        const dbProfile = sanitizeProfileForDb(updated);
        const [, trkRes, completedLogsRes] = await Promise.all([
          supabase.from("profiles").upsert(dbProfile),
          supabase
            .from("track_progress")
            .select(
              "track, current_day, streak, shields, severity_score, severity_level, target_days, survey_responses, started_date, timezone, updated_at"
            )
            .eq("user_id", profile.id)
            .eq("track", track)
            .maybeSingle(),
          supabase
            .from("daily_logs")
            .select("day_number, completed_at")
            .eq("user_id", profile.id)
            .eq("track", track)
            .not("completed_at", "is", null),
        ]);

        if (activeDayViewReqRef.current !== reqId) return;

        let syncedIncoming = resolvedIncoming;
        if (trkRes?.data) {
          syncedIncoming = mergeTrackProgressEntry(syncedIncoming, trkRes.data);
        }
        if (completedLogsRes?.data && completedLogsRes.data.length > 0) {
          const incomingTotal = Math.max(1, Number(syncedIncoming.targetDays) || 28);
          completedLogsRes.data.forEach((log: any) => {
            const completedDay = Number(log.day_number) || 0;
            if (completedDay >= incomingTotal) {
              syncedIncoming = {
                ...syncedIncoming,
                currentDay: incomingTotal,
                streak: Math.max(syncedIncoming.streak || 0, Math.min(completedDay, incomingTotal)),
              };
            } else if (completedDay >= syncedIncoming.currentDay) {
              syncedIncoming = {
                ...syncedIncoming,
                currentDay: Math.min(completedDay + 1, incomingTotal),
                streak: Math.max(syncedIncoming.streak || 0, completedDay),
              };
            }
          });
        }
        const incomingCap = Math.max(1, Number(syncedIncoming.targetDays) || 28);
        if ((syncedIncoming.currentDay || 1) > incomingCap) {
          syncedIncoming = { ...syncedIncoming, currentDay: incomingCap };
        }

        const syncedDay = syncedIncoming.currentDay || 1;
        const syncedViewingDay =
          syncedDay > day ? readSavedViewingDay(profile.id, track, syncedDay) : restoredViewingDay;

        if (
          syncedDay !== resolvedIncoming.currentDay ||
          syncedIncoming.targetDays !== resolvedIncoming.targetDays ||
          syncedIncoming.streak !== resolvedIncoming.streak
        ) {
          setAllTracksProgress((prev) => {
            const mergedMap = { ...prev, [track]: syncedIncoming };
            persistTrackProgressToStorage(profile.id, track, syncedIncoming, mergedMap);
            return mergedMap;
          });
          if (syncedViewingDay !== restoredViewingDay) {
            setViewingDay(syncedViewingDay);
            fetchTrackPrescription(track, syncedViewingDay, updated);
          }
        }

        // Restore task states & late completions from daily_logs for the resolved day
        const { data: logRow } = await supabase
          .from("daily_logs")
          .select("tasks_completed, late_tasks, completed_at")
          .eq("user_id", profile.id)
          .eq("track", track)
          .eq("day_number", syncedViewingDay)
          .maybeSingle();

        if (activeDayViewReqRef.current === reqId) {
          if (logRow) {
            const baseLocal = getSavedTaskState(profile.id, track, syncedViewingDay) || savedForTrack;
            const baseLate = getSavedLateTasks(profile.id, track, syncedViewingDay);
            const baseDraft = getSavedDraftLateTasks(profile.id, track, syncedViewingDay);
            const remoteState = restoreTaskStateFromCompletedIds(logRow.tasks_completed);
            const remoteLate = Array.isArray(logRow.late_tasks) ? logRow.late_tasks : [];
            const merged = mergeTaskStates(baseLocal, remoteState);
            const dirtyLocalLate = isLateTasksDirty(profile.id, track, syncedViewingDay);
            const resolvedLate = dirtyLocalLate
              ? filterOutOnTimeTasks(baseLate, merged)
              : mergeLateTasks(baseLate, remoteLate, merged);
            const resolvedCompletedAt = logRow.completed_at || savedTrackCompletedAt || null;
            const done = isTrackDayDone || Boolean(logRow.completed_at);
            const resolvedDraft = filterOutLockedTasks(baseDraft, merged, resolvedLate);
            lateTasksRef.current = resolvedLate;
            draftLateTasksRef.current = resolvedDraft;
            completedAtRef.current = resolvedCompletedAt;
            setTaskState(merged);
            setLateTasks(resolvedLate);
            setDraftLateTasks(resolvedDraft);
            setIsDayCompleted(done);
            persistTaskStateToStorage(profile.id, track, syncedViewingDay, merged, done);
            persistLateTasksToStorage(profile.id, track, syncedViewingDay, resolvedLate);
            persistDraftLateTasksToStorage(profile.id, track, syncedViewingDay, resolvedDraft);
            persistTaskMetaToStorage(profile.id, track, syncedViewingDay, merged, resolvedLate, resolvedDraft);
            persistCompletedAtToStorage(profile.id, track, syncedViewingDay, resolvedCompletedAt);
          } else {
            lateTasksRef.current = savedLateForTrack;
            completedAtRef.current = savedTrackCompletedAt;
          }
        }
      } catch (e) {
        console.warn("Track switch sync error:", e);
      }
    }
  };

  // ========================================================
  // 3. DAY NAVIGATION (VIEW PAST DAYS) & COMPLETE DAY ACTION
  // ========================================================
  const handleDayClick = async (rawDayNum: number) => {
    const dayNum = Math.min(Math.max(1, rawDayNum), targetDays);

    // Restriction for Guest User: cannot access Day 2 or higher without logging in
    if (isGuest && dayNum > 1) {
      setShowLoginModal(true);
      return;
    }

    // Cannot jump ahead to future unlocked days or exceed totalDays
    if (dayNum > currentDayNumber || dayNum > targetDays) return;

    // Already viewing this day
    if (dayNum === viewingDay) return;

    const reqId = `${currentTrack}_${dayNum}_${Date.now()}`;
    activeDayViewReqRef.current = reqId;
    setViewingDay(dayNum);
    persistViewingDayToStorage(profile.id, currentTrack, dayNum);

    // 1. Immediately hydrate from localStorage so switching feels instant
    const localState = getSavedTaskState(profile.id, currentTrack, dayNum) || {
      specialMission: false,
      routineTasks: {},
      nutritionAdherence: false,
      mindMovement: false,
    };
    const localLate = mergeLateTasks(
      getSavedLateTasks(profile.id, currentTrack, dayNum),
      [],
      localState
    );
    const localDraftLate = filterOutLockedTasks(
      getSavedDraftLateTasks(profile.id, currentTrack, dayNum),
      localState,
      localLate
    );
    const localDone = getSavedDayComplete(profile.id, currentTrack, dayNum);
    const localCompletedAt = getSavedCompletedAt(profile.id, currentTrack, dayNum);

    setTaskState(localState);
    lateTasksRef.current = localLate;
    draftLateTasksRef.current = localDraftLate;
    setLateTasks(localLate);
    setDraftLateTasks(localDraftLate);
    completedAtRef.current = localCompletedAt;
    setIsDayCompleted(localDone);

    // 2. Sync authoritative daily_logs (on-time tasks, late_tasks, completed_at) from Supabase
    const supabase = getSupabaseBrowserClient();
    if (supabase && isSupabaseConfigured() && isValidUuid(profile.id)) {
      try {
        const { data: logRow } = await supabase
          .from("daily_logs")
          .select("tasks_completed, late_tasks, completed_at")
          .eq("user_id", profile.id)
          .eq("track", currentTrack)
          .eq("day_number", dayNum)
          .maybeSingle();

        if (activeDayViewReqRef.current === reqId) {
          if (logRow) {
            const remoteState = restoreTaskStateFromCompletedIds(logRow.tasks_completed);
            const remoteLate = Array.isArray(logRow.late_tasks) ? logRow.late_tasks : [];
            const mergedState = mergeTaskStates(localState, remoteState);
            const dirtyLocalLate = isLateTasksDirty(profile.id, currentTrack, dayNum);
            const resolvedLate = dirtyLocalLate
              ? filterOutOnTimeTasks(localLate, mergedState)
              : remoteLate.length > 0 || localLate.length === 0
                ? filterOutOnTimeTasks(remoteLate, mergedState)
                : localLate;
            const resolvedCompletedAt = logRow.completed_at || localCompletedAt || null;
            const mergedDone = localDone || Boolean(logRow.completed_at);
            const resolvedDraft = filterOutLockedTasks(localDraftLate, mergedState, resolvedLate);

            lateTasksRef.current = resolvedLate;
            draftLateTasksRef.current = resolvedDraft;
            completedAtRef.current = resolvedCompletedAt;
            setTaskState(mergedState);
            setLateTasks(resolvedLate);
            setDraftLateTasks(resolvedDraft);
            setIsDayCompleted(mergedDone);
            persistTaskStateToStorage(profile.id, currentTrack, dayNum, mergedState, mergedDone);
            persistLateTasksToStorage(profile.id, currentTrack, dayNum, resolvedLate);
            persistDraftLateTasksToStorage(profile.id, currentTrack, dayNum, resolvedDraft);
            persistTaskMetaToStorage(profile.id, currentTrack, dayNum, mergedState, resolvedLate, resolvedDraft);
            persistCompletedAtToStorage(profile.id, currentTrack, dayNum, resolvedCompletedAt);

            // Push pending local late_tasks changes (both checks and unchecks) to Supabase
            const remoteLateSet = new Set(remoteLate);
            const hasDiff =
              resolvedLate.length !== remoteLate.length ||
              resolvedLate.some((id) => !remoteLateSet.has(id));
            if (dirtyLocalLate && hasDiff) {
              supabase
                .from("daily_logs")
                .upsert(
                  {
                    user_id: profile.id,
                    track: currentTrack,
                    day_number: dayNum,
                    tasks_completed: getCompletedTaskIds(mergedState),
                    late_tasks: resolvedLate,
                    completed_at: resolvedCompletedAt,
                  },
                  { onConflict: "user_id,track,day_number" }
                )
                .then(({ error }: { error: any }) => {
                  if (error) {
                    console.warn("Past day late_tasks sync warning:", error);
                  } else {
                    setLateTasksDirty(profile.id, currentTrack, dayNum, false);
                  }
                });
            } else if (dirtyLocalLate && !hasDiff) {
              setLateTasksDirty(profile.id, currentTrack, dayNum, false);
            }
          } else if (getCompletedTaskIds(localState).length > 0 || localLate.length > 0) {
            // Local has records missing from Supabase - push them up
            supabase
              .from("daily_logs")
              .upsert(
                {
                  user_id: profile.id,
                  track: currentTrack,
                  day_number: dayNum,
                  tasks_completed: getCompletedTaskIds(localState),
                  late_tasks: localLate,
                  completed_at: localCompletedAt,
                },
                { onConflict: "user_id,track,day_number" }
              )
              .then(({ error }: { error: any }) => {
                if (error) console.warn("Past day local backfill warning:", error);
              });
          }
        }
      } catch (e) {
        console.warn("Error fetching daily_logs for selected day:", e);
      }
    }

    // 3. Load that day's prescription (cache → Supabase → API fallback)
    fetchTrackPrescription(currentTrack, dayNum, profile);
  };

  const handleCompleteDay = async (e?: React.MouseEvent<HTMLButtonElement>) => {
    if (
      !isViewingCurrentDay ||
      !canCompleteDay ||
      isPlanCompleted ||
      completingDayRef.current ||
      advancingDay
    ) {
      return;
    }

    // Restriction for Guest User: cannot advance beyond Day 1 without logging in
    if (isGuest) {
      setShowLoginModal(true);
      return;
    }

    // Capture exact client viewport rects BEFORE any optimistic state updates,
    // button disabling, scroll changes, or layout shifts occur.
    let pendingFlight: SparkFlight | null = null;
    if (typeof window !== "undefined") {
      const btnEl = e?.currentTarget || completeDayBtnRef.current;
      const targetEl = artifactTargetRef.current;

      const btnRect = btnEl?.getBoundingClientRect() ?? null;
      const isValidBtnRect = Boolean(
        btnRect &&
        btnRect.width > 0 &&
        btnRect.height > 0 &&
        Number.isFinite(btnRect.left) &&
        Number.isFinite(btnRect.top)
      );

      let originAnchor: { x: number; y: number; width: number; height: number };
      if (isValidBtnRect && btnRect) {
        originAnchor = {
          x: btnRect.left + btnRect.width / 2,
          y: btnRect.top + btnRect.height / 2,
          width: btnRect.width,
          height: btnRect.height,
        };
        lastCompleteBtnRectRef.current = originAnchor;
      } else {
        if (process.env.NODE_ENV !== "production") {
          console.warn(
            "[CompleteDay] Complete Day button rect unavailable or (0, 0); using safe fallback anchor.",
            { hasButton: Boolean(btnEl), btnRect }
          );
        }
        originAnchor = lastCompleteBtnRectRef.current ?? {
          x: window.innerWidth * 0.5,
          y: Math.max(120, window.innerHeight - 110),
          width: 0,
          height: 0,
        };
      }

      const endRect = targetEl?.getBoundingClientRect() ?? null;
      const isValidEndRect = Boolean(
        endRect && endRect.width > 0 && endRect.height > 0
      );

      // Predict target viewport Y once smooth scroll returns to top (0 if already at top)
      const scrollOffsetY = window.scrollY || 0;
      const endX = isValidEndRect && endRect ? endRect.left + endRect.width / 2 : 160;
      const rawEndY =
        isValidEndRect && endRect ? endRect.top + endRect.height / 2 + scrollOffsetY : 200;
      const endY = Math.max(68, Math.min(window.innerHeight - 68, rawEndY));
      const endHeight = isValidEndRect && endRect ? endRect.height : 112;

      sparkSeqRef.current += 1;
      pendingFlight = {
        id: `spark-${sparkSeqRef.current}-${Date.now()}`,
        origin: originAnchor,
        startX: originAnchor.x,
        startY: originAnchor.y,
        endX,
        endY,
        endHeight,
      };
    }

    completingDayRef.current = true;
    setDaySyncError(null);
    setAdvancingDay(true);

    // 0. Stage 1 anticipation pulse on button + launch 3-stage Canvas Harmonic Mandala-Arc
    setIsBtnAnticipating(false);
    if (btnAnticipateTimerRef.current) clearTimeout(btnAnticipateTimerRef.current);
    requestAnimationFrame(() => {
      setIsBtnAnticipating(true);
      btnAnticipateTimerRef.current = setTimeout(() => {
        setIsBtnAnticipating(false);
      }, 580);
    });

    if (pendingFlight) {
      const flightToLaunch = pendingFlight;
      setSparkFlights((prev) => [...prev, flightToLaunch]);
    }

    // Trigger calm, subtle golden pulse on the Living Mandala
    setIsMandalaPulsing(true);
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = setTimeout(() => {
      setIsMandalaPulsing(false);
    }, 2400);

    // Capture full rollback snapshot before mutating state optimistically
    const activeTrack = currentTrack;
    const completedDay = currentDayNumber;
    const prevTracksProgress = allTracksProgress;
    const prevViewingDay = viewingDay;
    const prevTaskState = taskState;
    const prevPrescription = prescription;
    const prevLateTasks = lateTasksRef.current;
    const prevDraftLateTasks = draftLateTasksRef.current;
    const prevCompletedAt = completedAtRef.current;
    const prevIsDayCompleted = isDayCompleted;
    const prevLockedRx = lockedPrescriptionRef.current;
    const prevCompletedAll = allTasksCompleted;
    const prevTotalTasks = totalTasks;
    const prevUserRelics = userRelics;

    const activeProgress = allTracksProgress[activeTrack] || {
      currentDay: completedDay,
      streak: 0,
      shields: 1,
      targetDays: targetDays,
    };
    const completedDays = Math.min(completedDay, targetDays);
    const prevCompletedDays = Math.max(0, Math.min(completedDay - 1, targetDays));
    const prevStage = getArtifactStage(prevCompletedDays, targetDays);
    const newStage = getArtifactStage(completedDays, targetDays);
    const newStreak = (activeProgress.streak || 0) + 1;
    const newShields = calculateShieldGrant(newStreak, activeProgress.shields ?? 1);
    const isFinalDayCompletion = completedDay >= targetDays;
    // Strict upper bound: never exceed active track's totalDays
    const nextDay = isFinalDayCompletion
      ? targetDays
      : Math.min(Math.max(activeProgress.currentDay || completedDay, completedDay) + 1, targetDays);
    const nowIso = new Date().toISOString();
    const completedIds = getCompletedTaskIds(taskState);

    // 1. Resolve next day's prescription (skipped when completing the final day so Day totalDays stays visible)
    const prefetchKey = `${profile.id || "guest"}_${activeTrack}_${nextDay}`;
    let instantCachedRx: PrescriptionResponse | null = null;
    let hasReadyAiRx = false;
    let instantNextRx: PrescriptionResponse = prevPrescription;

    if (!isFinalDayCompletion) {
      const rawPrefetched = prefetchedRxMapRef.current[prefetchKey];
      const validPrefetched =
        rawPrefetched &&
          rawPrefetched.track === activeTrack &&
          Number(rawPrefetched.day_number) === Number(nextDay) &&
          !isSameTaskSet(rawPrefetched, prevPrescription)
          ? rawPrefetched
          : null;
      const rawLocalCached = getValidCachedPrescription(profile.id, activeTrack, nextDay);
      const validLocalCached =
        rawLocalCached && !isSameTaskSet(rawLocalCached, prevPrescription) ? rawLocalCached : null;
      instantCachedRx = validPrefetched || validLocalCached;
      hasReadyAiRx = Boolean(instantCachedRx && !isDefaultFallbackTasks(instantCachedRx));
      instantNextRx = instantCachedRx || createEmptyPrescriptionShell(activeTrack, nextDay);
    }

    const updatedTracksProgress: Record<TrackType, DashboardTrackProgress> = {
      ...allTracksProgress,
      [activeTrack]: {
        ...activeProgress,
        currentDay: nextDay,
        streak: newStreak,
        shields: newShields,
        lastUpdatedAt: nowIso,
      },
    };

    const resetTasks: TaskState = {
      specialMission: false,
      routineTasks: {},
      nutritionAdherence: false,
      mindMovement: false,
    };

    // 2. OPTIMISTIC UI UPDATE
    //    - On regular days: advance instantly to nextDay with real tasks on frame 1.
    //    - On final day: stay on Day totalDays, lock completed state, and show Plan Completed.
    skipNextDayHydrateRef.current = true;
    lateTasksRef.current = [];
    draftLateTasksRef.current = [];
    if (isFinalDayCompletion) {
      completedAtRef.current = nowIso;
      setAllTracksProgress(updatedTracksProgress);
      setViewingDay(targetDays);
      setIsDayCompleted(true);
      setIsRefiningNextDayRx(false);
    } else {
      completedAtRef.current = null;
      lockedPrescriptionRef.current = {
        track: activeTrack,
        day: nextDay,
        isAiGenerated: hasReadyAiRx,
      };
      setAllTracksProgress(updatedTracksProgress);
      setViewingDay(nextDay);
      setTaskState(resetTasks);
      setLateTasks([]);
      setDraftLateTasks([]);
      setIsDayCompleted(false);
      setGuardedPrescription(instantNextRx, true);
      setIsRefiningNextDayRx(!hasReadyAiRx);
    }

    // Brief subtle feedback state to prevent accidental double-clicks without freezing the screen
    if (advanceFeedbackTimerRef.current) clearTimeout(advanceFeedbackTimerRef.current);
    advanceFeedbackTimerRef.current = setTimeout(() => {
      setAdvancingDay(false);
      completingDayRef.current = false;
    }, 260);

    // Smooth scroll back to top after transition starts
    if (typeof window !== "undefined") {
      requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    // 3. Persist localStorage asynchronously (off the click handler's critical paint frame)
    const deferPersist = () => {
      if (typeof window === "undefined") return;
      persistTaskStateToStorage(profile.id, activeTrack, completedDay, prevTaskState, true);
      persistTaskMetaToStorage(profile.id, activeTrack, completedDay, prevTaskState, prevLateTasks, []);
      persistCompletedAtToStorage(profile.id, activeTrack, completedDay, nowIso);

      if (!isFinalDayCompletion) {
        persistTaskStateToStorage(profile.id, activeTrack, nextDay, resetTasks, false);
        persistLateTasksToStorage(profile.id, activeTrack, nextDay, []);
        persistDraftLateTasksToStorage(profile.id, activeTrack, nextDay, []);
        persistTaskMetaToStorage(profile.id, activeTrack, nextDay, resetTasks, [], []);
        persistCompletedAtToStorage(profile.id, activeTrack, nextDay, null);

        if (hasReadyAiRx && instantCachedRx) {
          persistPrescriptionToStorage(profile.id, instantCachedRx);
        }
      }

      persistTrackProgressToStorage(
        profile.id,
        activeTrack,
        updatedTracksProgress[activeTrack],
        updatedTracksProgress
      );
      persistViewingDayToStorage(profile.id, activeTrack, nextDay);
      try {
        localStorage.setItem("nivaran_profile", JSON.stringify({ ...profile, active_track: activeTrack }));
      } catch { }
    };
    setTimeout(deferPersist, 0);

    // 4. Background Supabase sync (parallelized) + safe rollback if persistence fails
    const supabase = getSupabaseBrowserClient();
    const runBackgroundSync = async () => {
      let consecutiveFullDays = prevCompletedAll ? 1 : 0;

      if (supabase && isSupabaseConfigured() && isValidUuid(profile.id)) {
        try {
          const [logRes, progRes, recentLogsRes] = await Promise.all([
            supabase.from("daily_logs").upsert(
              {
                user_id: profile.id,
                track: activeTrack,
                day_number: completedDay,
                tasks_completed: completedIds,
                late_tasks: prevLateTasks,
                completed_at: nowIso,
              },
              { onConflict: "user_id,track,day_number" }
            ),
            supabase.from("track_progress").upsert(
              sanitizeTrackProgressForDb({
                user_id: profile.id,
                track: activeTrack,
                current_day: nextDay,
                streak: newStreak,
                shields: newShields,
                target_days: activeProgress.targetDays || 28,
                severity_score: activeProgress.severityScore,
                severity_level: activeProgress.severityLevel,
                survey_responses: activeProgress.surveyResponses,
                started_date: activeProgress.startedDate,
                timezone: activeProgress.timezone,
                updated_at: nowIso,
              }),
              { onConflict: "user_id,track" }
            ),
            supabase
              .from("daily_logs")
              .select("day_number, tasks_completed")
              .eq("user_id", profile.id)
              .eq("track", activeTrack)
              .order("day_number", { ascending: false })
              .limit(10),
          ]);

          if (logRes?.error || progRes?.error) {
            throw logRes?.error || progRes?.error;
          }

          if (recentLogsRes?.data && Array.isArray(recentLogsRes.data)) {
            const fullTaskThreshold = Math.max(prevTotalTasks, 7);
            const logMap = new Map<number, number>();
            recentLogsRes.data.forEach((r: any) => {
              const count = Array.isArray(r.tasks_completed) ? r.tasks_completed.length : 0;
              logMap.set(Number(r.day_number), count);
            });
            let streakFull = 0;
            for (let d = completedDay; d >= 1; d -= 1) {
              const cnt = d === completedDay ? completedIds.length : logMap.get(d) || 0;
              if (cnt >= fullTaskThreshold) {
                streakFull += 1;
              } else {
                break;
              }
            }
            consecutiveFullDays = streakFull;
          }
        } catch (syncErr) {
          console.warn("Day completion sync failed, rolling back optimistic state:", syncErr);
          // Safe rollback to previous day state & storage
          skipNextDayHydrateRef.current = true;
          lateTasksRef.current = prevLateTasks;
          draftLateTasksRef.current = prevDraftLateTasks;
          completedAtRef.current = prevCompletedAt;
          lockedPrescriptionRef.current = prevLockedRx;

          setAllTracksProgress(prevTracksProgress);
          setViewingDay(prevViewingDay);
          setTaskState(prevTaskState);
          setLateTasks(prevLateTasks);
          setDraftLateTasks(prevDraftLateTasks);
          setIsDayCompleted(prevIsDayCompleted);
          setGuardedPrescription(prevPrescription, true);
          setIsRefiningNextDayRx(false);
          setDaySyncError(
            `Couldn't save Day ${completedDay} completion to the cloud. Your progress was restored safely — please check your connection and try again.`
          );

          if (typeof window !== "undefined") {
            persistTaskStateToStorage(profile.id, activeTrack, completedDay, prevTaskState, prevIsDayCompleted);
            persistCompletedAtToStorage(profile.id, activeTrack, completedDay, prevCompletedAt);
            persistTrackProgressToStorage(
              profile.id,
              activeTrack,
              prevTracksProgress[activeTrack],
              prevTracksProgress
            );
            persistViewingDayToStorage(profile.id, activeTrack, prevViewingDay);
          }
          return;
        }
      } else if (prevCompletedAll) {
        // Offline / guest fallback count for Clean Sweep
        let streakFull = 1;
        for (let d = completedDay - 1; d >= 1; d -= 1) {
          const prevSaved = getSavedTaskState(profile.id, activeTrack, d);
          if (prevSaved && getCompletedTaskIds(prevSaved).length >= Math.max(prevTotalTasks, 7)) {
            streakFull += 1;
          } else {
            break;
          }
        }
        consecutiveFullDays = streakFull;
      }

      // 4b. Evaluate deterministic relics & material stage upgrades asynchronously
      const existingKeys = prevUserRelics
        .filter((r) => r.track === activeTrack)
        .map((r) => r.relic_key as RelicKey);

      const unlockResult = evaluateDailyUnlocks({
        track: activeTrack,
        completedDays,
        targetDays,
        streak: newStreak,
        consecutiveFullDays,
        shieldUsedNow: false,
        existingRelicKeys: existingKeys,
      });

      if (unlockResult.newRelicKeys.length > 0) {
        const newRows: UserRelicRow[] = unlockResult.newRelicKeys.map((relicKey) => ({
          id: `local-${activeTrack}-${relicKey}-${Date.now()}`,
          user_id: profile.id || "guest",
          track: activeTrack,
          relic_key: relicKey,
          stage: unlockResult.stage,
          metadata: unlockResult.metadata,
          unlocked_at: nowIso,
        }));

        let persistedRows = newRows;
        if (supabase && isSupabaseConfigured() && isValidUuid(profile.id)) {
          try {
            const upsertPayload = newRows.map((row) => ({
              user_id: profile.id,
              track: row.track,
              relic_key: row.relic_key,
              stage: row.stage,
              metadata: row.metadata,
            }));
            const { data: insertedRows } = await supabase
              .from("user_relics")
              .upsert(upsertPayload, { onConflict: "user_id,track,relic_key" })
              .select("id, user_id, track, relic_key, stage, metadata, unlocked_at");

            if (insertedRows && Array.isArray(insertedRows) && insertedRows.length > 0) {
              persistedRows = insertedRows as UserRelicRow[];
            }
          } catch (relicSaveErr) {
            console.warn("Supabase user_relics upsert warning:", relicSaveErr);
          }
        }

        setUserRelics((prev) => {
          const merged = [...prev];
          persistedRows.forEach((nr) => {
            if (!merged.some((e) => e.track === nr.track && e.relic_key === nr.relic_key)) {
              merged.push(nr);
            }
          });
          saveRelicsToStorage(profile.id, merged);
          return merged;
        });
      }

      const stageUpgraded = newStage !== prevStage;
      const unseenRelicKeys = unlockResult.newRelicKeys.filter((k) => {
        const key = `${activeTrack}:${k}`;
        if (shownRelicKeysRef.current.has(key)) return false;
        shownRelicKeysRef.current.add(key);
        return true;
      });
      const stageKey = `${activeTrack}:stage:${newStage}`;
      const isNewStageReveal = stageUpgraded && !shownRelicKeysRef.current.has(stageKey);
      if (isNewStageReveal) {
        shownRelicKeysRef.current.add(stageKey);
      }

      const completedPercent = Math.min(100, Math.round((completedDays / Math.max(1, targetDays)) * 100));
      if (unseenRelicKeys.length > 0 || isNewStageReveal) {
        revealSeqRef.current += 1;
        setRevealPayload({
          instanceId: `reveal-${revealSeqRef.current}-${Date.now()}`,
          track: activeTrack,
          stage: newStage,
          progressPercent: completedPercent,
          stageUpgraded: isNewStageReveal,
          newRelicKeys: unseenRelicKeys,
        });
      }
    };

    void runBackgroundSync();

    // 5. If next day's AI prescription wasn't prefetched/cached yet (and NOT on the final day), fetch in background
    if (!isFinalDayCompletion && !hasReadyAiRx) {
      const nextPayload: BiometricInput = {
        user_id: profile.id,
        username: profile.username,
        age: profile.age,
        gender: profile.gender,
        height_cm: profile.height_cm,
        weight_kg: profile.weight_kg,
        activity_level: profile.activity_level,
        track: activeTrack,
        day_number: nextDay,
        current_day: nextDay,
        medical_flags: profile.medical_flags || [],
        medical_notes: profile.medical_notes || "",
        dietary_preference: profile.dietary_preference || "vegetarian",
        recent_urge_triggers: profile.recent_urge_triggers || [],
        target_days: activeProgress.targetDays || 28,
        severity_score: activeProgress.severityScore,
        severity_level: activeProgress.severityLevel,
        survey_responses: activeProgress.surveyResponses,
      };

      const fetchNextInBg = async () => {
        try {
          const res = await generatePrescription(nextPayload, false);
          if (
            !res ||
            res.track !== activeTrack ||
            Number(res.day_number) !== Number(nextDay)
          ) {
            throw new Error("Mismatched track/day prescription response");
          }
          if (isSameTaskSet(res, prevPrescription)) {
            throw new Error("API returned duplicate previous-day tasks");
          }
          prefetchedRxMapRef.current[prefetchKey] = res;
          persistPrescriptionToStorage(profile.id, res, true);

          // Always commit the distinct refined protocol for nextDay
          const stillOnNextDay =
            currentTrackRef.current === activeTrack && viewingDayRef.current === nextDay;
          if (stillOnNextDay) {
            setGuardedPrescription(res, true);
            setIsLoadingPrescription(false);
            lockedPrescriptionRef.current = {
              track: activeTrack,
              day: nextDay,
              isAiGenerated: !isDefaultFallbackTasks(res),
            };
          }
        } catch (genErr) {
          console.warn("Background next-day prescription fetch failed, using day-keyed baseline:", genErr);
          const stillOnNextDay =
            currentTrackRef.current === activeTrack && viewingDayRef.current === nextDay;
          if (stillOnNextDay) {
            setGuardedPrescription(getFallbackPrescription(activeTrack, nextDay), true);
            lockedPrescriptionRef.current = {
              track: activeTrack,
              day: nextDay,
              isAiGenerated: false,
            };
          }
        } finally {
          if (currentTrackRef.current === activeTrack && viewingDayRef.current === nextDay) {
            setIsRefiningNextDayRx(false);
          }
        }
      };

      void fetchNextInBg();
    }
  };

  // Sign out - completely purge session state and return to clean landing page
  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase && isSupabaseConfigured()) {
      try {
        await supabase.auth.signOut();
      } catch (e) { }
    }
    if (typeof window !== "undefined") {
      localStorage.removeItem("nivaran_auth_user");
      localStorage.removeItem("nivaran_profile");
      localStorage.removeItem("nivaran_track_progress");
      localStorage.removeItem("nivaran_prescription");
      localStorage.removeItem("nivaran_all_tracks_progress");
      Object.keys(localStorage).forEach((key) => {
        if (
          key.startsWith("nivaran_tasks_") ||
          key.startsWith("nivaran_late_tasks_") ||
          key.startsWith("nivaran_draft_late_tasks_") ||
          key.startsWith("nivaran_task_meta_") ||
          key.startsWith("nivaran_day_done_") ||
          key.startsWith("nivaran_day_done_at_") ||
          key.startsWith("nivaran_track_progress") ||
          key.startsWith("nivaran_all_tracks_progress") ||
          key.startsWith("nivaran_viewing_day_") ||
          key.startsWith("nivaran_survey_") ||
          key.startsWith("nivaran_rx_") ||
          key.startsWith("nivaran_relics_")
        ) {
          localStorage.removeItem(key);
        }
      });
      window.location.href = "/";
      return;
    }
    router.push("/");
  };

  // Profile update callback
  const handleProfileUpdated = (updatedProfile: UserProfile, newPrescription: PrescriptionResponse) => {
    setProfile(updatedProfile);
    setGuardedPrescription(newPrescription, true);
    const track = updatedProfile.active_track || "sm";
    const day = allTracksProgress[track]?.currentDay || 1;
    setViewingDay(day);
    persistPrescriptionToStorage(updatedProfile.id, newPrescription, true);
    lockedPrescriptionRef.current = {
      track,
      day,
      isAiGenerated: !isDefaultFallbackTasks(newPrescription),
    };
    if (typeof window !== "undefined") {
      localStorage.setItem("nivaran_profile", JSON.stringify(updatedProfile));
    }
  };

  // Clean, concise track titles
  const trackTitles: Record<TrackType, string> = {
    sm: "Mobile & Screen Detox",
    sa: "Smoking & Alcohol Recovery",
    gm: "Compulsive Gaming Reset",
    jf: "Junk Food & Sugar Freedom",
  };

  if (!isMounted) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center p-6 text-[#2D221A]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F0ECE7] border border-[#EAE5DE] text-[#8C6A4F] flex items-center justify-center animate-pulse">
            <Sparkles className="w-6 h-6 text-[#8C6A4F]" />
          </div>
          <span className="text-xs font-bold text-[#8C6A4F] tracking-wider uppercase animate-pulse">
            Loading Sanctuary...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#2D221A] font-sans selection:bg-[#8C6A4F]/20 selection:text-[#8C6A4F] relative isolate overflow-x-clip" suppressHydrationWarning>
      {/* Subtle Theme-Aware Decorative Corner Mandalas (top-left + bottom-right, non-blocking background layer) */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <svg
          className="dashboard-corner-mandala-tl"
          viewBox="0 0 600 600"
          aria-hidden="true"
        >
          <g transform="translate(300 300)" fill="none" stroke="var(--mandala-stroke, #5C3D24)" strokeWidth="1.8">
            <defs>
              <path
                id="dashboardCornerPetalTL"
                d="M0,-240 C40,-180 40,-90 0,-30 C-40,-90 -40,-180 0,-240 Z"
                fill="none"
              />
            </defs>
            <g fill="none">
              {[0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300, 320, 340].map((deg) => (
                <use
                  key={deg}
                  href="#dashboardCornerPetalTL"
                  transform={deg === 0 ? undefined : `rotate(${deg})`}
                />
              ))}
            </g>
            <circle r="190" stroke="var(--mandala-ring-1, #5C3D24)" strokeWidth="1.2" strokeDasharray="4 4" fill="none" />
            <circle r="150" stroke="var(--mandala-stroke, #5C3D24)" strokeWidth="1.8" fill="none" />
            <circle r="110" stroke="var(--mandala-ring-3, #5C3D24)" strokeWidth="1.2" strokeDasharray="3 3" fill="none" />
            <circle r="75" stroke="var(--mandala-stroke, #5C3D24)" strokeWidth="1.8" fill="none" />
            <circle r="40" stroke="var(--mandala-ring-1, #5C3D24)" strokeWidth="1.2" fill="none" />
            <circle r="12" fill="var(--mandala-stroke, #5C3D24)" />
          </g>
        </svg>

        <svg
          className="explore-corner-mandala dashboard-corner-mandala"
          viewBox="0 0 600 600"
          aria-hidden="true"
        >
          <g transform="translate(300 300)" fill="none" stroke="var(--mandala-stroke, #5C3D24)" strokeWidth="1.8">
            <defs>
              <path
                id="dashboardCornerPetal"
                d="M0,-240 C40,-180 40,-90 0,-30 C-40,-90 -40,-180 0,-240 Z"
                fill="none"
              />
            </defs>
            <g fill="none">
              {[0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300, 320, 340].map((deg) => (
                <use
                  key={deg}
                  href="#dashboardCornerPetal"
                  transform={deg === 0 ? undefined : `rotate(${deg})`}
                />
              ))}
            </g>
            <circle r="190" stroke="var(--mandala-ring-1, #5C3D24)" strokeWidth="1.2" strokeDasharray="4 4" fill="none" />
            <circle r="150" stroke="var(--mandala-stroke, #5C3D24)" strokeWidth="1.8" fill="none" />
            <circle r="110" stroke="var(--mandala-ring-3, #5C3D24)" strokeWidth="1.2" strokeDasharray="3 3" fill="none" />
            <circle r="75" stroke="var(--mandala-stroke, #5C3D24)" strokeWidth="1.8" fill="none" />
            <circle r="40" stroke="var(--mandala-ring-1, #5C3D24)" strokeWidth="1.2" fill="none" />
            <circle r="12" fill="var(--mandala-stroke, #5C3D24)" />
          </g>
        </svg>
      </div>

      {/* Soothing Minimal Slide-Out Drawer */}
      <Sidebar
        profile={profile}
        currentTrack={currentTrack}
        onSelectTrack={handleSelectTrack}
        allTracksProgress={allTracksProgress}
        prescription={prescription}
        onSignOut={handleSignOut}
        isOpen={sidebarDrawerOpen}
        onClose={handleCloseSidebar}
        onProfileUpdated={handleProfileUpdated}
      />

      <div className="relative z-10 max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* ======================================================== */}
        {/* A. MINIMAL TOP HEADER                                    */}
        {/* ======================================================== */}
        <header className="bg-white rounded-2xl p-4 sm:p-5 border border-[#EAE5DE] shadow-xs flex items-center justify-between gap-4">
          {/* Left: [☰ Menu] + NIVARAN + Active Track */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarDrawerOpen(true)}
              className="bg-[#F0ECE7] hover:bg-[#EAE5DE] text-[#2D221A] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer border border-[#EAE5DE] transition-colors flex-shrink-0"
              aria-label="Open Menu"
            >
              <Menu className="w-4 h-4 text-[#8C6A4F]" />
              <span className="hidden sm:inline">Menu</span>
            </button>

            <span className="font-bold text-lg sm:text-xl text-[#2D221A] tracking-tight flex-shrink-0">
              NIVARAN
            </span>

            <span className="text-[#EAE5DE] select-none hidden sm:inline">|</span>

            {/* Active Track Name Pill */}
            <span className="text-xs sm:text-sm font-medium text-[#6E5D52] bg-[#F0ECE7] px-3 py-1 rounded-full truncate">
              {trackTitles[currentTrack] || "Recovery Track"} · {isPastDay ? `Viewing Day ${viewingDay}` : `Day ${currentDayNumber}`}
            </span>

            {isGuest && (
              <button
                type="button"
                onClick={() => setShowLoginModal(true)}
                className="text-[11px] font-bold text-[#8C6A4F] bg-[#F0ECE7] hover:bg-[#EAE5DE] border border-[#EAE5DE] px-2.5 py-1 rounded-full flex items-center gap-1 cursor-pointer transition-colors"
                title="Guest Mode: Day 1 Active"
              >
                <Lock className="w-3 h-3 text-[#8C6A4F]" />
                <span>Guest</span>
              </button>
            )}
          </div>

          {/* Right: [☀️/🌙 ThemeToggle] & [🚨 SOS] emergency craving button */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <ThemeToggle />

            <button
              onClick={() => setIsSOSOpen(true)}
              className="bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 px-3.5 py-2 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 transition-all flex-shrink-0"
            >
              <AlertTriangle className="w-4 h-4 text-rose-700" />
              <span>SOS</span>
            </button>
          </div>
        </header>

        {/* Soft 30-Day Biometric Calibration Prompt */}
        {isProfileStale && (
          <div className="bg-[#FAF8F5] border border-[#8C6A4F]/30 rounded-2xl p-4 flex items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#8C6A4F]/10 text-[#8C6A4F] flex items-center justify-center flex-shrink-0">
                <HeartPulse className="w-5 h-5 text-[#8C6A4F]" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-[#2D221A]">
                  30-Day Biometrics Calibration Due
                </h4>
                <p className="text-xs text-[#6E5D52]">
                  Your metabolic baseline has not been updated in over 30 days. Re-calibrate your height, weight, and diet in the Menu to keep nutrition and Zone 2 heart rate targets accurate.
                </p>
              </div>
            </div>
            <button
              onClick={() => setSidebarDrawerOpen(true)}
              className="px-3.5 py-1.5 text-xs font-bold text-[#8C6A4F] hover:bg-[#8C6A4F]/10 border border-[#8C6A4F]/30 rounded-xl transition-colors whitespace-nowrap cursor-pointer flex-shrink-0"
            >
              Update Biometrics →
            </button>
          </div>
        )}

        {/* ======================================================== */}
        {/* B. MAIN CANVAS: 3 SIMPLE FOCUSED BLOCKS                  */}
        {/* ======================================================== */}
        <main className="space-y-6">
          {/* SECTION 1: UNIFIED PROGRESS & FORGING ARTIFACT */}
          <section
            className={`relative bg-white rounded-2xl p-6 border border-[#EAE5DE] shadow-xs space-y-5 overflow-visible ${isArtifactPulsing ? "z-30" : "z-10"
              }`}
          >
            <TrophyProgress
              track={currentTrack}
              currentDay={currentDayNumber}
              targetDays={targetDays}
              streak={activeTrackProgress.streak || 0}
              shields={activeTrackProgress.shields ?? 1}
              unlockedRelicCount={unlockedRelicCount}
              totalRelics={7}
              isPlanCompleted={isPlanCompleted}
              severityScore={isMounted ? activeTrackProgress.severityScore : undefined}
              severityLevel={isMounted ? activeTrackProgress.severityLevel : undefined}
              phaseLabel={phaseLabel}
              kintsugiRepaired={kintsugiRepaired}
              onOpenVault={handleOpenVault}
              artifactRef={artifactTargetRef}
              isArtifactPulsing={isArtifactPulsing}
            />

            {/* Day Selector / Timeline (Dynamic full plan duration, e.g. Day 1 to Day 35) */}
            <div className="pt-3 border-t border-[#EAE5DE]">
              <div className="flex items-center justify-between gap-2 text-xs text-[#6E5D52] font-semibold mb-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span>Recovery Days</span>
                  <span className="text-[10px] font-bold text-[#6E5D52] bg-[#F0ECE7] px-2 py-0.5 rounded-full border border-[#EAE5DE]">
                    {Math.min(currentDayNumber, targetDays)} / {targetDays} days
                  </span>
                  {isPastDay && (
                    <button
                      type="button"
                      onClick={() => handleDayClick(currentDayNumber)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8C6A4F] bg-[#F0ECE7] hover:bg-[#EAE5DE] px-2.5 py-0.5 rounded-full border border-[#EAE5DE] cursor-pointer transition-colors"
                    >
                      <span>Back to Day {currentDayNumber}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
                {isGuest ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8C6A4F] bg-[#F0ECE7] px-2.5 py-0.5 rounded-full">
                    <Lock className="w-3 h-3 text-[#8C6A4F]" />
                    Guest Seeker · Day 1 Active
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-[#6E5D52]">
                    {isPastDay
                      ? `Viewing Past Day ${viewingDay} (Active: Day ${currentDayNumber})`
                      : `Track: ${trackTitles[currentTrack] || "Recovery Track"}`}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {timelineDayCount > 10 && (
                  <button
                    type="button"
                    onClick={() => scrollTimelineBy("left")}
                    aria-label="Scroll earlier days left"
                    className="hidden sm:inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#F0ECE7] hover:bg-[#EAE5DE] text-[#6E5D52] hover:text-[#2D221A] border border-[#EAE5DE] flex-shrink-0 cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}
                <div
                  ref={daysScrollRef}
                  className="relative flex-1 min-w-0 flex items-center gap-2 overflow-x-auto pb-1 px-0.5 scroll-smooth scrollbar-days-hidden"
                >
                  {timelineDays.map((dayNum) => {
                    const isViewing = dayNum === viewingDay;
                    const isCurrentProgressDay = dayNum === currentDayNumber;
                    const isCompletedPastDay = dayNum < currentDayNumber;
                    const isGuestLocked = isGuest && dayNum > 1;
                    const isFutureLocked = !isGuest && dayNum > currentDayNumber;
                    const isLocked = isGuestLocked || isFutureLocked;

                    return (
                      <button
                        key={dayNum}
                        type="button"
                        data-day={dayNum}
                        disabled={isFutureLocked}
                        onClick={() => handleDayClick(dayNum)}
                        title={
                          isCompletedPastDay
                            ? `View Day ${dayNum} archive`
                            : isFutureLocked
                              ? `Complete Day ${currentDayNumber} to unlock Day ${dayNum}`
                              : isCurrentProgressDay
                                ? `Current active day (Day ${dayNum})`
                                : undefined
                        }
                        className={`flex-shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${isViewing
                          ? "bg-[#8C6A4F] text-white shadow-xs cursor-pointer"
                          : isCompletedPastDay
                            ? "bg-[#F0ECE7] text-[#2D221A] border border-[#8C6A4F]/30 hover:bg-[#EAE5DE] cursor-pointer"
                            : isCurrentProgressDay
                              ? "bg-white text-[#8C6A4F] border-2 border-[#8C6A4F] hover:bg-[#F0ECE7] cursor-pointer"
                              : isGuestLocked
                                ? "bg-[#F8F7F4] text-[#8C6A4F] border border-[#EAE5DE] hover:border-[#8C6A4F]/60 cursor-pointer"
                                : "bg-[#F8F7F4] text-[#6E5D52]/70 border border-[#EAE5DE] cursor-not-allowed opacity-70"
                          }`}
                      >
                        {isCompletedPastDay && !isViewing && (
                          <CheckCircle2 className="w-3 h-3 text-[#8C6A4F]" />
                        )}
                        <span>Day {dayNum}</span>
                        {isLocked && (
                          <Lock
                            className={`w-3 h-3 ${isGuestLocked ? "text-[#8C6A4F]" : "text-[#6E5D52]/70"
                              }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
                {timelineDayCount > 10 && (
                  <button
                    type="button"
                    onClick={() => scrollTimelineBy("right")}
                    aria-label="Scroll later days right"
                    className="hidden sm:inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#F0ECE7] hover:bg-[#EAE5DE] text-[#6E5D52] hover:text-[#2D221A] border border-[#EAE5DE] flex-shrink-0 cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Cloud Sync Rollback Alert (only shown if background save fails) */}
          {daySyncError && (
            <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-400/30 rounded-2xl p-3.5 flex items-start justify-between gap-3 shadow-xs">
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertTriangle className="w-4 h-4 text-rose-700 dark:text-rose-300 flex-shrink-0 mt-0.5" />
                <p className="text-xs font-semibold text-rose-800 dark:text-rose-200 leading-relaxed">
                  {daySyncError}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDaySyncError(null)}
                className="text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/20 p-1 rounded-lg cursor-pointer flex-shrink-0"
                aria-label="Dismiss sync warning"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Animated Day Content Container (GPU-accelerated opacity + transform transition) */}
          <div key={`${currentTrack}-${viewingDay}`} className="space-y-6 animate-day-transition">
            {/* SECTION 2: DAILY TASKS */}
            <section className="bg-white rounded-2xl p-6 border border-[#EAE5DE] shadow-xs space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[#EAE5DE] pb-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-[#2D221A]">
                    {isPastDay ? `Day ${viewingDay} Tasks` : "Daily Tasks"}
                  </h2>
                  {isPastDay && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#F0ECE7] text-[#6E5D52] border border-[#EAE5DE]">
                      <History className="w-3 h-3 text-[#8C6A4F]" />
                      Past Day
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {lateCompletedCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/40">
                      <Clock className="w-3 h-3" />
                      {lateCompletedCount} Late
                    </span>
                  )}
                  <span className="text-xs font-semibold text-[#6E5D52]">
                    {completedTasks} / {totalTasks} Completed
                  </span>
                </div>
              </div>

              {/* Past Day Informational Banner */}
              {isPastDay && (
                <div className="bg-[#FAF8F5] dark:bg-white/5 border border-[#EAE5DE] dark:border-white/10 rounded-xl p-3.5 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#F0ECE7] dark:bg-white/10 text-[#8C6A4F] flex items-center justify-center flex-shrink-0">
                    <History className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#2D221A]">
                      Viewing Day {viewingDay} Archive
                    </p>
                    <p className="text-xs text-[#6E5D52] leading-relaxed">
                      On-time and saved late tasks are locked (read-only). Newly checked tasks show a{" "}
                      <span className="font-bold text-amber-800 dark:text-amber-300">Late Completion</span>{" "}
                      badge and remain editable until you click{" "}
                      <span className="font-bold text-[#2D221A]">Save &amp; Lock</span>.
                    </p>
                  </div>
                </div>
              )}

              {/* Only render tasks once the single working task source is resolved (zero fallback-then-override swap) */}
              {!isViewingPrescriptionReady && !hasWorkingTasks ? (
                <div className="py-6 text-center text-xs font-medium text-[#6E5D52]">
                  Loading Day {viewingDay} tasks...
                </div>
              ) : (
                <div
                  className={`space-y-5 transition-opacity duration-200 ${!isViewingPrescriptionReady ? "opacity-75 pointer-events-none" : "opacity-100"
                    }`}
                >
                  {/* Special Mission */}
                  <div
                    onClick={isSpecialLocked ? undefined : toggleSpecialMission}
                    role="checkbox"
                    aria-checked={isSpecialChecked}
                    aria-disabled={isSpecialLocked || undefined}
                    tabIndex={isSpecialLocked ? -1 : 0}
                    onKeyDown={(e) => {
                      if (isSpecialLocked) return;
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleSpecialMission();
                      }
                    }}
                    title={
                      isSpecialLocked
                        ? isSpecialLockedLate
                          ? "Saved Late Completion (locked)"
                          : "Completed on time (locked)"
                        : isSpecialDraftLate
                          ? "Draft Late Completion — click to uncheck, or Save & Lock"
                          : undefined
                    }
                    className={`p-4 rounded-xl border transition-all flex items-start gap-3 select-none ${isSpecialLocked
                      ? isSpecialLockedLate
                        ? "bg-amber-50/60 border-amber-200/80 dark:bg-amber-500/10 dark:border-amber-400/25 cursor-not-allowed opacity-90"
                        : "bg-[#F0ECE7]/60 border-[#EAE5DE] dark:bg-white/5 dark:border-white/10 cursor-not-allowed opacity-80"
                      : isSpecialDraftLate
                        ? "bg-amber-50/70 border-amber-300/80 border-dashed hover:border-amber-400 dark:bg-amber-500/10 dark:border-amber-400/40 dark:hover:border-amber-400/60 cursor-pointer active:scale-[0.99]"
                        : isSpecialChecked
                          ? "bg-[#F0ECE7]/60 border-[#EAE5DE] cursor-pointer active:scale-[0.99]"
                          : "bg-[#F8F7F4] border-[#EAE5DE] hover:border-[#8C6A4F]/40 cursor-pointer active:scale-[0.99]"
                      }`}
                  >
                    <div
                      className={`w-5 h-5 mt-0.5 rounded-lg flex items-center justify-center flex-shrink-0 transition-all ${isSpecialChecked
                        ? isSpecialLate
                          ? "bg-amber-600 text-white dark:bg-amber-500"
                          : "bg-[#8C6A4F] text-white"
                        : "border-2 border-[#8C6A4F]/40 bg-white"
                        }`}
                    >
                      {isSpecialChecked && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-0.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#8C6A4F]">
                          Special Mission
                        </span>
                        {isSpecialLate && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/40">
                            <Clock className="w-2.5 h-2.5 flex-shrink-0" />
                            Late Completion
                          </span>
                        )}
                        {isSpecialDraftLate && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-amber-800 border border-amber-300/80 dark:bg-amber-500/10 dark:text-amber-200 dark:border-amber-400/30">
                            Draft · Unsaved
                          </span>
                        )}
                        {isSpecialLocked && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F0ECE7] text-[#6E5D52] border border-[#EAE5DE] dark:bg-white/10 dark:text-[#DDD4CA] dark:border-white/10">
                            <Lock className="w-2.5 h-2.5 flex-shrink-0" />
                            Locked
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-xs sm:text-sm font-semibold leading-relaxed ${isSpecialChecked ? "line-through text-[#6E5D52]" : "text-[#2D221A]"
                          }`}
                      >
                        {prescription.special_mission}
                      </p>
                    </div>
                  </div>

                  {/* Routine Checklist using SpringCheck */}
                  <SpringCheck
                    tasks={routineTasksList}
                    checkedState={taskState.routineTasks}
                    lateState={allLateRoutineMap}
                    lockedLateState={lockedLateRoutineMap}
                    isPastDay={isPastDay}
                    onToggleTask={toggleRoutineTask}
                  />
                </div>
              )}

              {/* Action button: [Complete Day] on current day, or [Save & Lock] + [Return to Day X] bar on past day */}
              <div className="pt-2">
                {isPastDay ? (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FAF8F5] dark:bg-white/5 border border-[#EAE5DE] dark:border-white/10">
                    <span className="text-xs font-semibold text-[#6E5D52] text-center sm:text-left">
                      {draftLateCount > 0
                        ? `${draftLateCount} unsaved late ${draftLateCount === 1 ? "task" : "tasks"
                        }. Click Save & Lock to make them permanent.`
                        : incompleteTasksCount > 0
                          ? `${incompleteTasksCount} incomplete ${incompleteTasksCount === 1 ? "task" : "tasks"
                          } on Day ${viewingDay} can still be marked as Late Completion.`
                          : lateCompletedCount > 0
                            ? `All Day ${viewingDay} tasks completed (${lateCompletedCount} late, locked).`
                            : `Day ${viewingDay} completed on time.`}
                    </span>
                    <div className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-shrink-0">
                      {draftLateCount > 0 && (
                        <button
                          type="button"
                          disabled={savingLateTasks}
                          onClick={handleSaveAndLockLateTasks}
                          className={`px-4 py-2.5 rounded-xl font-bold text-xs text-white transition-all shadow-xs flex items-center justify-center gap-1.5 flex-shrink-0 ${savingLateTasks
                            ? "bg-amber-600/60 cursor-not-allowed"
                            : "bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 cursor-pointer active:scale-98"
                            }`}
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>
                            {savingLateTasks
                              ? "Locking..."
                              : `Save & Lock (${draftLateCount})`}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDayClick(currentDayNumber)}
                        className="px-4 py-2.5 rounded-xl font-bold text-xs text-white bg-[#8C6A4F] hover:bg-[#73543B] transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 flex-shrink-0"
                      >
                        <span>Return to Day {currentDayNumber}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : isPlanCompleted ? (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-[#D4AF37]/45">
                    <div className="flex items-center gap-2.5 text-center sm:text-left">
                      <div className="w-8 h-8 rounded-full bg-[#D4AF37]/20 text-[#8F6508] dark:text-[#FBE285] flex items-center justify-center flex-shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-black text-[#2D221A] dark:text-[#FAF6F0]">
                          Plan Completed · Day {targetDays} of {targetDays}
                        </p>
                        <p className="text-[11px] font-medium text-[#6E5D52] dark:text-[#C5B4A5]">
                          Sovereign Gold achieved — open the Sanctuary Vault to view your artifact &amp; proof card.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenVault}
                      className="px-4 py-2.5 rounded-xl font-bold text-xs text-white bg-[#8C6A4F] hover:bg-[#73543B] transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 flex-shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Open Sanctuary Vault</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <button
                      ref={completeDayBtnRef}
                      onClick={handleCompleteDay}
                      disabled={!canCompleteDay || advancingDay || isPlanCompleted}
                      className={`relative overflow-hidden w-full py-3 px-4 rounded-xl font-bold text-xs sm:text-sm text-white transition-all shadow-xs flex items-center justify-center gap-2 ${isBtnAnticipating ? "complete-btn-anticipate" : ""
                        } ${canCompleteDay && !advancingDay && !isPlanCompleted
                          ? "bg-[#8C6A4F] hover:bg-[#73543B] cursor-pointer active:scale-[0.96]"
                          : "bg-[#8C6A4F]/50 cursor-not-allowed opacity-80"
                        }`}
                    >
                      {isBtnAnticipating && (
                        <span
                          className="pointer-events-none absolute inset-y-0 w-1/3 complete-btn-shimmer"
                          style={{
                            background:
                              "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,244,209,0.58) 50%, rgba(255,255,255,0) 100%)",
                          }}
                          aria-hidden="true"
                        />
                      )}
                      {advancingDay ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 animate-pulse" />
                          <span>Day {currentDayNumber - 1} Complete!</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>Complete Day {currentDayNumber}</span>
                        </>
                      )}
                    </button>
                    {!canCompleteDay ? (
                      <p className="text-[11px] text-[#6E5D52] text-center">
                        Complete at least 1 task to enable Day {currentDayNumber} completion.
                      </p>
                    ) : (
                      !allTasksCompleted && (
                        <p className="text-[11px] text-[#6E5D52] text-center">
                          {incompleteTasksCount} remaining {incompleteTasksCount === 1 ? "task" : "tasks"} will stay incomplete and can be finished later as{" "}
                          <span className="font-semibold text-amber-800 dark:text-amber-300">Late Completion</span>.
                        </p>
                      )
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* SECTION 3: DIET & EXERCISE */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Fuel Blueprint */}
              <div className="bg-white rounded-2xl p-6 border border-[#EAE5DE] shadow-xs space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[#EAE5DE] pb-3">
                  <h3 className="text-base font-bold text-[#2D221A] flex items-center gap-2">
                    <span>🥗</span> Fuel Blueprint
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <span className="bg-[#F0ECE7] text-[#2D221A] px-2.5 py-0.5 rounded-lg">
                      {prescription.diet_protocol?.calorie_target || 2050} kcal
                    </span>
                    <span className="bg-[#F0ECE7] text-[#2D221A] px-2.5 py-0.5 rounded-lg">
                      {prescription.diet_protocol?.hydration_liters || 2.5}L Water
                    </span>
                  </div>
                </div>

                <ul className="space-y-3 text-xs sm:text-sm text-[#6E5D52]">
                  <li className="flex items-start gap-2">
                    <strong className="text-[#2D221A] font-bold min-w-[70px]">Breakfast:</strong>
                    <span>{prescription.diet_protocol?.breakfast || "High-protein oats with nuts and chia."}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <strong className="text-[#2D221A] font-bold min-w-[70px]">Lunch:</strong>
                    <span>{prescription.diet_protocol?.lunch || "Whole grain meal with mixed dal and greens."}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <strong className="text-[#2D221A] font-bold min-w-[70px]">Dinner:</strong>
                    <span>{prescription.diet_protocol?.dinner || "Light soup with grilled plant proteins."}</span>
                  </li>
                </ul>
              </div>

              {/* Movement & Reset */}
              <div className="bg-white rounded-2xl p-6 border border-[#EAE5DE] shadow-xs space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[#EAE5DE] pb-3">
                  <h3 className="text-base font-bold text-[#2D221A] flex items-center gap-2">
                    <span>🏃</span> Movement & Reset
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <span className="bg-[#F0ECE7] text-[#2D221A] px-2.5 py-0.5 rounded-lg">
                      {prescription.exercise_protocol?.duration_mins || 30} mins
                    </span>
                    <span className="bg-[#F0ECE7] text-[#2D221A] px-2.5 py-0.5 rounded-lg">
                      {prescription.exercise_protocol?.intensity?.replace("_", " ") || "Low Impact"}
                    </span>
                  </div>
                </div>

                <div className="space-y-3 text-xs sm:text-sm text-[#6E5D52]">
                  <div className="flex items-start gap-2">
                    <strong className="text-[#2D221A] font-bold min-w-[70px]">Activity:</strong>
                    <span>{prescription.exercise_protocol?.summary || "30 mins steady Zone 2 nasal breathing walk."}</span>
                  </div>

                  <div className="pt-2 border-t border-[#EAE5DE]/60">
                    <span className="text-[11px] font-bold text-[#8C6A4F] uppercase tracking-wider block mb-1">
                      Mindfulness Reset
                    </span>
                    <a
                      href={prescription.mental_protocol?.music_url || "https://www.youtube.com/watch?v=1ZYbU82GVz4"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8C6A4F] hover:text-[#73543B] underline"
                    >
                      <span>🎧 {prescription.mental_protocol?.music_type || "Binaural Dopamine Reset (432Hz)"}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>

      {/* GPU-accelerated spark-to-hourglass celebration overlay */}
      <SparkFlightOverlay
        flights={sparkFlights}
        onImpact={handleSparkImpact}
        onComplete={handleSparkComplete}
      />

      {/* Sanctuary Vault Modal */}
      <SanctuaryVaultModal
        isOpen={isVaultOpen}
        onClose={() => setIsVaultOpen(false)}
        activeTrack={currentTrack}
        allTracksProgress={allTracksProgress}
        relics={userRelics}
        kintsugiRepaired={kintsugiRepaired}
      />

      {/* Relic Unlock / Stage Upgrade Toast */}
      <RelicUnlockToast
        payload={revealPayload}
        onDismiss={handleDismissReveal}
      />

      {/* Interactive SOS Urge Modal */}
      <UrgeSOSModal
        isOpen={isSOSOpen}
        onClose={handleCloseSOS}
        currentTrack={currentTrack}
        userId={profile.id}
        onUrgeLogged={(trigger) => {
          setProfile((prev) => ({
            ...prev,
            recent_urge_triggers: [trigger, ...(prev.recent_urge_triggers || [])].slice(0, 5),
          }));
        }}
      />

      {/* ======================================================== */}
      {/* LOGIN REQUIRED POP-UP MODAL (FOR DAY 2+ ACCESS)           */}
      {/* ======================================================== */}
      {showLoginModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setShowLoginModal(false)}
        >
          <div
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-[#EAE5DE] shadow-2xl text-center space-y-5 relative animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              type="button"
              onClick={() => setShowLoginModal(false)}
              className="absolute top-4 right-4 text-[#6E5D52] hover:text-[#2D221A] p-1.5 rounded-full hover:bg-[#F0ECE7] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Lock Icon */}
            <div className="w-16 h-16 rounded-2xl bg-[#F0ECE7] border border-[#EAE5DE] text-[#8C6A4F] flex items-center justify-center mx-auto shadow-inner">
              <Lock className="w-8 h-8" />
            </div>

            {/* Text Message */}
            <div className="space-y-2">
              <h3 className="text-xl font-black text-[#2D221A]">
                Login Required
              </h3>
              <p className="text-base font-bold text-[#8C6A4F] leading-snug">
                Aage ke din access karne ke liye pehle login karein
              </p>
              <p className="text-xs text-[#6E5D52] leading-relaxed">
                Apna recovery progress save karne aur agle dino ke clinical protocols ko access karne ke liye login ya signup karein.
              </p>
            </div>

            {/* Actions */}
            <div className="pt-2 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowLoginModal(false);
                  router.push("/auth?tab=login");
                }}
                className="w-full py-3.5 px-6 rounded-xl font-bold text-sm text-white bg-[#8C6A4F] hover:bg-[#73543B] transition-all shadow-md active:scale-98 cursor-pointer flex items-center justify-center gap-2"
              >
                <span>OK</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="w-full py-2.5 px-4 rounded-xl font-semibold text-xs text-[#6E5D52] hover:text-[#2D221A] hover:bg-[#F0ECE7] transition-colors cursor-pointer"
              >
                Stay on Day 1
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
