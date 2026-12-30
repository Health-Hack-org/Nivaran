"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BackgroundMandalas } from "@/components/mandala/BackgroundMandalas";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import PixelCard from "@/components/ui/PixelCard";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { verifyAdminAccess } from "@/lib/api/admin";
import {
  AlertCircle,
  LogIn,
  UserPlus,
  ArrowRight,
  ArrowLeft,
  Lock,
  Mail,
  User,
  Compass,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

type AuthView = "portals" | "patient" | "staff";

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "signup" ? "signup" : "login";

  const [view, setView] = useState<AuthView>("portals");
  const [activeTab, setActiveTab] = useState<"login" | "signup">(initialTab);

  // Patient form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [username, setUsername] = useState("");
  const [rememberMe, setRememberMe] = useState(true);

  // Staff form states (sign-in only)
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Sync optional query param shortcuts (?tab=signup, ?view=patient, ?view=staff)
  useEffect(() => {
    const viewParam = searchParams.get("view");
    const tabParam = searchParams.get("tab");
    if (viewParam === "staff") {
      setView("staff");
    } else if (viewParam === "patient" || tabParam === "signup") {
      setView("patient");
      if (tabParam === "signup") setActiveTab("signup");
    }
  }, [searchParams]);

  const switchView = (nextView: AuthView, nextTab?: "login" | "signup") => {
    setErrorMsg("");
    if (nextTab) setActiveTab(nextTab);
    setView(nextView);
  };

  // Handle Patient Login Flow
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg("");

    try {
      const supabase = getSupabaseBrowserClient();

      if (supabase && isSupabaseConfigured()) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          throw new Error(error.message);
        }

        if (data.user) {
          // Patient portal always routes strictly through patient flow (never auto-enters /admin).
          localStorage.setItem(
            "nivaran_auth_user",
            JSON.stringify({
              id: data.user.id,
              email: data.user.email,
              username: data.user.user_metadata?.username || "",
            })
          );

          // Robust check if user has an active recovery in progress across all persistent indicators
          let hasRecoveryStarted = false;

          try {
            // 1. Check profile row
            const { data: prof } = await supabase
              .from("profiles")
              .select("*")
              .eq("id", data.user.id)
              .maybeSingle();

            if (prof) {
              localStorage.setItem("nivaran_profile", JSON.stringify(prof));
              if (prof.active_track && prof.height_cm) {
                hasRecoveryStarted = true;
              }
            }

            // 2. Check track_progress row
            const { data: trk } = await supabase
              .from("track_progress")
              .select("id, track, current_day, streak")
              .eq("user_id", data.user.id);

            if (trk && trk.length > 0 && trk.some((t: any) => Number(t.current_day) >= 1)) {
              hasRecoveryStarted = true;
            }

            // 3. Check daily_logs row (for users who completed days)
            if (!hasRecoveryStarted) {
              const { data: logs } = await supabase
                .from("daily_logs")
                .select("id, track, day_number")
                .eq("user_id", data.user.id)
                .limit(1);

              if (logs && logs.length > 0) {
                hasRecoveryStarted = true;
              }
            }

            // 4. Check daily_prescriptions row
            if (!hasRecoveryStarted) {
              const { data: rx } = await supabase
                .from("daily_prescriptions")
                .select("id")
                .eq("user_id", data.user.id)
                .limit(1);

              if (rx && rx.length > 0) {
                hasRecoveryStarted = true;
              }
            }
          } catch (checkErr) {
            console.warn("Recovery progress check error:", checkErr);
          }

          // Existing user with active recovery plan -> Dashboard; otherwise -> Explore
          if (hasRecoveryStarted) {
            router.push("/dashboard");
          } else {
            router.push("/explore");
          }
          return;
        }
      } else {
        // Local Dev / Mock Auth Mode
        const mockUser = {
          id: "local-user-" + Date.now(),
          email: email.trim() || "seeker@nivaran.app",
        };
        localStorage.setItem("nivaran_auth_user", JSON.stringify(mockUser));

        const storedProfile = localStorage.getItem("nivaran_profile");
        if (storedProfile) {
          router.push("/dashboard");
        } else {
          router.push("/explore");
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to sign in. Please check your email and password.");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Patient Sign Up Flow
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg("");

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      setIsLoading(false);
      return;
    }

    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      setIsLoading(false);
      return;
    }

    try {
      const supabase = getSupabaseBrowserClient();
      const chosenUsername = username.trim() || email.trim().split("@")[0] || "Seeker";

      if (supabase && isSupabaseConfigured()) {
        // Optional non-blocking username availability check via safe RPC
        if (username.trim()) {
          try {
            const { data: isTaken, error: rpcErr } = await supabase.rpc("is_username_taken", {
              candidate: username.trim(),
            });
            if (!rpcErr && isTaken === true) {
              setErrorMsg("That handle is already taken. Please choose another name.");
              setIsLoading(false);
              return;
            }
          } catch {
            // Continue smoothly if offline or RPC unavailable
          }
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { username: chosenUsername },
          },
        });

        if (error) {
          // If rate limited or domain rejected during testing, fall back to local mode seamlessly
          if (
            error.message.toLowerCase().includes("rate limit") ||
            error.message.toLowerCase().includes("invalid")
          ) {
            console.warn("Supabase signup rate limit fallback:", error.message);
            const mockUser = {
              id: "local-user-" + Date.now(),
              email: email.trim() || "seeker@example.com",
              username: chosenUsername,
            };
            localStorage.setItem("nivaran_auth_user", JSON.stringify(mockUser));
            router.push("/explore");
            return;
          }
          throw new Error(error.message);
        }

        if (data.user) {
          // Clear any stale previous/guest profile so the new user always enters fresh onboarding data
          localStorage.removeItem("nivaran_profile");
          localStorage.removeItem("nivaran_track_progress");
          localStorage.removeItem("nivaran_all_tracks_progress");
          localStorage.removeItem("nivaran_prescription");
          localStorage.setItem(
            "nivaran_auth_user",
            JSON.stringify({
              id: data.user.id,
              email: data.user.email,
              username: chosenUsername,
            })
          );
          // New user -> redirect to /explore to pick their track!
          router.push("/explore");
          return;
        }
      } else {
        // Local mode
        const mockUser = {
          id: "local-user-" + Date.now(),
          email: email.trim() || "seeker@nivaran.app",
          username: chosenUsername,
        };
        localStorage.setItem("nivaran_auth_user", JSON.stringify(mockUser));
        router.push("/explore");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create account. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Staff Sign In Flow (SIGN IN ONLY — no profile creation, no /explore)
  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg("");

    try {
      const supabase = getSupabaseBrowserClient();
      if (!supabase || !isSupabaseConfigured()) {
        setErrorMsg("Unable to verify staff access right now. Please check Supabase configuration.");
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: staffEmail.trim(),
        password: staffPassword,
      });

      if (error || !data?.session?.access_token) {
        setErrorMsg(error?.message || "Invalid staff credentials.");
        return;
      }

      try {
        const result = await verifyAdminAccess(data.session.access_token);
        if (result.is_admin) {
          router.replace("/admin");
          return;
        }
        await supabase.auth.signOut();
        setErrorMsg(
          "This portal is restricted to authorized staff. Please use Get Started for patient access."
        );
      } catch {
        await supabase.auth.signOut();
        setErrorMsg(
          "Unable to verify staff access right now. Please check the backend server and retry."
        );
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to sign in to Clinical Portal.");
    } finally {
      setIsLoading(false);
    }
  };

  // Guest Continue (middle portal card)
  const handleGuestContinue = () => {
    const guestUser = {
      id: "guest-user-" + Date.now(),
      email: "guest@nivaran.app",
      isGuest: true,
    };
    localStorage.setItem("nivaran_auth_user", JSON.stringify(guestUser));
    router.push("/explore");
  };

  if (view === "portals") {
    const petalAngles12 = Array.from({ length: 12 }, (_, idx) => idx * 30);
    const petalAngles24 = Array.from({ length: 24 }, (_, idx) => idx * 15);

    return (
      <div className="relative min-h-screen w-full flex flex-col bg-[#F8F7F4] dark:bg-[#161310] text-[#2D221A] dark:text-[#FAF6F0] overflow-hidden transition-colors duration-200">
        {/* Centered Ambient Symmetrical Mandala Watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center z-0 overflow-hidden"
          style={{
            maskImage: "radial-gradient(circle, black 35%, transparent 72%)",
            WebkitMaskImage: "radial-gradient(circle, black 35%, transparent 72%)",
          }}
        >
          <svg
            viewBox="0 0 600 600"
            className="w-[780px] h-[780px] sm:w-[920px] sm:h-[920px] max-w-none text-[#2D221A] dark:text-[#E2BA91] opacity-[0.07] dark:opacity-[0.05] select-none"
            fill="none"
            stroke="currentColor"
          >
            {/* Outer delicate concentric rings */}
            <circle cx="300" cy="300" r="286" strokeWidth="0.6" />
            <circle cx="300" cy="300" r="270" strokeWidth="0.6" strokeDasharray="2 6" />
            <circle cx="300" cy="300" r="244" strokeWidth="0.7" />
            <circle cx="300" cy="300" r="210" strokeWidth="0.6" />
            <circle cx="300" cy="300" r="168" strokeWidth="0.7" />
            <circle cx="300" cy="300" r="126" strokeWidth="0.6" />
            <circle cx="300" cy="300" r="84" strokeWidth="0.7" />
            <circle cx="300" cy="300" r="42" strokeWidth="0.6" />

            {/* 24 outer radial fine rays */}
            {petalAngles24.map((angle) => (
              <g key={`ray-${angle}`} transform={`rotate(${angle} 300 300)`}>
                <line x1="300" y1="56" x2="300" y2="216" strokeWidth="0.6" />
                <circle cx="300" cy="56" r="2" strokeWidth="0.6" />
              </g>
            ))}

            {/* 12 outer lotus petals */}
            {petalAngles12.map((angle) => (
              <g key={`outer-${angle}`} transform={`rotate(${angle} 300 300)`}>
                <path
                  d="M300 90 C328 134 328 182 300 216 C272 182 272 134 300 90 Z"
                  strokeWidth="0.8"
                />
                <path
                  d="M300 132 C314 156 314 186 300 216 C286 186 286 156 300 132 Z"
                  strokeWidth="0.6"
                />
              </g>
            ))}

            {/* 12 offset inner lotus petals */}
            {petalAngles12.map((angle) => (
              <g key={`inner-${angle}`} transform={`rotate(${angle + 15} 300 300)`}>
                <path
                  d="M300 174 C318 202 318 232 300 258 C282 232 282 202 300 174 Z"
                  strokeWidth="0.7"
                />
                <circle cx="300" cy="174" r="1.8" strokeWidth="0.6" />
              </g>
            ))}

            {/* Inner diamond lattice */}
            <polygon points="300,216 384,300 300,384 216,300" strokeWidth="0.6" />
            <polygon
              points="300,216 384,300 300,384 216,300"
              strokeWidth="0.6"
              transform="rotate(45 300 300)"
            />
          </svg>
        </div>

        {/* Minimal Top Utility Bar */}
        <header className="relative z-20 w-full max-w-6xl mx-auto px-6 py-4 sm:py-5 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-[#6B5D50] dark:text-[#C5B4A5] hover:text-[#2D221A] dark:hover:text-[#FAF6F0] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
          <ThemeToggle />
        </header>

        {/* Centered Editorial Sanctuary Content */}
        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 pb-8 pt-2">
          <div className="w-full max-w-5xl mx-auto flex flex-col items-center">
            {/* Refined Brand Lockup & Heading */}
            <div className="text-center mb-9 sm:mb-10 space-y-3">
              <Link
                href="/"
                aria-label="NIVARAN Home"
                className="relative inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#2D221A] dark:bg-[#261E18] text-[#FAF8F5] dark:text-[#F2D9BD] shadow-[0_8px_20px_-8px_rgba(45,34,26,0.45)] ring-1 ring-[#6E4F37]/30 dark:ring-[#C59648]/35 mx-auto no-underline transition-transform duration-200 hover:scale-[1.03] motion-reduce:transform-none"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[3px] rounded-[9px] border border-[#C59648]/45 dark:border-[#E2BA91]/40"
                />
                <span className="relative text-[17px] font-medium tracking-[0.04em] leading-none">
                  N
                </span>
              </Link>

              <div className="space-y-2">
                <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#7D6652] dark:text-[#C5B09B]">
                  NIVARAN SANCTUARY
                </p>
                <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#2D221A] dark:text-[#FAF6F0]">
                  Choose your sanctuary
                </h1>
                <p className="text-sm sm:text-[15px] leading-relaxed text-[#6B5D50] dark:text-[#C5B4A5] max-w-md mx-auto">
                  A calm, science-backed space for steady daily recovery.
                </p>
              </div>
            </div>

            {/* 3-Card Portal Grid */}
            <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6 items-stretch">
              {/* Card 1 (Primary): Get Started */}
              <PixelCard
                variant="nivaran"
                colors={["#8C6A4F", "#B88B5A", "#C59648"]}
                glowColor="#C59648"
                shape="square"
                origin="center"
                gap={8}
                pixelSize={2}
                speed={14}
                revealDuration={750}
                spotlight={0}
                glow={0.12}
                opacity={0.22}
                fade={0.72}
                trigger="hover"
                clickPulse={false}
                intro
                introDelay={0}
                radius={16}
                className="pixel-card--primary text-left"
              >
                <div
                  aria-hidden="true"
                  className="absolute top-0 left-0 right-0 h-[3px] rounded-t-2xl bg-gradient-to-r from-[#2D221A] via-[#8C6A4F] to-[#C59648] dark:from-[#8C6A4F] dark:via-[#C59648] dark:to-[#E2BA91]"
                />
                <div className="flex flex-col h-full p-7">
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-[#2D221A] text-[#FAF8F5] dark:bg-[#C69A70] dark:text-[#161310] flex items-center justify-center shadow-sm">
                      <Sparkles className="w-[18px] h-[18px]" strokeWidth={1.8} />
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7D6652] dark:text-[#E2BA91]">
                      For Seekers
                    </span>
                  </div>

                  <h2 className="text-lg font-semibold tracking-tight text-[#2D221A] dark:text-[#FAF6F0] mb-2">
                    Get Started
                  </h2>
                  <p className="text-[13.5px] leading-relaxed text-[#5C4E42] dark:text-[#CBBBA9] text-pretty">
                    Resume your daily rhythm or build a private, personalized recovery plan.
                  </p>

                  <div className="mt-auto pt-7 space-y-2.5">
                    <p className="text-[11.5px] text-[#7D6D60] dark:text-[#A8988B]">
                      Private account · Synced progress
                    </p>
                    <button
                      type="button"
                      onClick={() => switchView("patient", "login")}
                      className="group/btn w-full h-11 px-4 rounded-xl font-medium text-[13px] text-[#FAF8F5] bg-[#2D221A] hover:bg-[#3F3025] dark:bg-[#C69A70] dark:hover:bg-[#D8AA80] dark:text-[#161310] flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer"
                    >
                      <span>Sign In / Create Account</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover/btn:translate-x-0.5 motion-reduce:transform-none" />
                    </button>
                  </div>
                </div>
              </PixelCard>

              {/* Card 2 (Guest): Explore as Guest */}
              <PixelCard
                variant="nivaran"
                colors={["#8C6A4F", "#A8988B", "#C5B4A5"]}
                glowColor="#A8988B"
                shape="square"
                origin="center"
                gap={8}
                pixelSize={1.9}
                speed={13}
                revealDuration={750}
                spotlight={0}
                glow={0.09}
                opacity={0.18}
                fade={0.75}
                trigger="hover"
                clickPulse={false}
                intro
                introDelay={110}
                radius={16}
                className="text-left"
              >
                <div className="flex flex-col h-full p-7">
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-[#F4F0E9] text-[#6E4F37] border border-[#E3DCD1] dark:bg-white/6 dark:text-[#D8AA80] dark:border-white/10 flex items-center justify-center">
                      <Compass className="w-[18px] h-[18px]" strokeWidth={1.8} />
                    </div>
                    <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#837364] dark:text-[#A8988B]">
                      No Signup
                    </span>
                  </div>

                  <h2 className="text-lg font-semibold tracking-tight text-[#2D221A] dark:text-[#FAF6F0] mb-2">
                    Explore as Guest
                  </h2>
                  <p className="text-[13.5px] leading-relaxed text-[#6B5D50] dark:text-[#C5B4A5] text-pretty">
                    Preview our recovery tracks, daily rituals, and relic system without an account.
                  </p>

                  <div className="mt-auto pt-7 space-y-2.5">
                    <p className="text-[11.5px] text-[#7D6D60] dark:text-[#A8988B]">
                      Local preview · Zero data stored
                    </p>
                    <button
                      type="button"
                      onClick={handleGuestContinue}
                      className="group/btn w-full h-11 px-4 rounded-xl font-medium text-[13px] text-[#2D221A] dark:text-[#F5EFEB] bg-transparent border border-[#C9BEAE] hover:border-[#6E4F37] hover:bg-[#F5F1EB] dark:border-white/15 dark:hover:border-[#C69A70]/60 dark:hover:bg-white/5 flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer"
                    >
                      <span>Enter Guest Mode</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover/btn:translate-x-0.5 motion-reduce:transform-none" />
                    </button>
                  </div>
                </div>
              </PixelCard>

              {/* Card 3 (Staff): Clinical Portal */}
              <PixelCard
                variant="nivaran"
                colors={["#64748B", "#8A7B6D", "#94A3B8"]}
                glowColor="#64748B"
                shape="square"
                origin="center"
                gap={9}
                pixelSize={1.8}
                speed={12}
                revealDuration={800}
                spotlight={0}
                glow={0.08}
                opacity={0.16}
                fade={0.78}
                trigger="hover"
                clickPulse={false}
                intro
                introDelay={220}
                radius={16}
                className="pixel-card--muted text-left"
              >
                <div className="flex flex-col h-full p-7">
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-[#E8E2D9] text-[#4A3B2F] border border-[#D8CFC2] dark:bg-white/5 dark:text-[#C5B4A5] dark:border-white/10 flex items-center justify-center">
                      <ShieldCheck className="w-[18px] h-[18px]" strokeWidth={1.8} />
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[9.5px] font-semibold uppercase tracking-[0.14em] bg-[#E8E2D9] text-[#5C4C42] border border-[#D5CBC0] dark:bg-white/6 dark:text-[#B5A598] dark:border-white/10">
                      Authorized Only
                    </span>
                  </div>

                  <h2 className="text-lg font-semibold tracking-tight text-[#2D221A] dark:text-[#EAE2D7] mb-2">
                    Clinical Portal
                  </h2>
                  <p className="text-[13.5px] leading-relaxed text-[#6B5D50] dark:text-[#B5A598] text-pretty">
                    Monitor patient recovery logs, survey insights, and run the live simulator.
                  </p>

                  <div className="mt-auto pt-7 space-y-2.5">
                    <p className="text-[11.5px] text-[#7D6D60] dark:text-[#9E8F82]">
                      Admin access · Read-only monitor
                    </p>
                    <button
                      type="button"
                      onClick={() => switchView("staff")}
                      className="group/btn w-full h-11 px-4 rounded-xl font-medium text-[13px] text-[#4A3B2F] dark:text-[#D1C2B4] bg-transparent border border-[#C9BEAE]/90 hover:border-[#4A3B2F] hover:bg-[#EAE3D8]/60 dark:border-white/15 dark:hover:border-white/30 dark:hover:bg-white/5 flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer"
                    >
                      <span>Staff Sign In</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover/btn:translate-x-0.5 motion-reduce:transform-none" />
                    </button>
                  </div>
                </div>
              </PixelCard>
            </div>

            {/* Clean Centered Footnote Row */}
            <p className="mt-8 text-center text-xs sm:text-[13px] text-[#6B5D50] dark:text-[#A8988B]">
              Want to see the clinical framework first?{" "}
              <Link
                href="/"
                className="group inline-flex items-center gap-1 font-medium text-[#2D221A] dark:text-[#E2BA91] hover:underline underline-offset-4"
              >
                <span>Read our methodology</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transform-none" />
              </Link>
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="auth-wrapper min-h-screen px-4 py-12">
      {/* Floating Theme Toggle */}
      <div className="fixed top-5 right-5 sm:top-6 sm:right-6 z-50">
        <ThemeToggle />
      </div>

      {/* Signature Mandalas */}
      <BackgroundMandalas />

      {/* ======================================================== */}
      {/* VIEW 2: PATIENT SIGN IN / CREATE ACCOUNT                 */}
      {/* ======================================================== */}
      {view === "patient" && (
        <div className="glass-card max-w-[460px] w-full z-10 transition-colors duration-200">
          <div className="text-left mb-3">
            <button
              type="button"
              onClick={() => switchView("portals")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#66350F] dark:text-[#D8AA80] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Portals</span>
            </button>
          </div>

          {/* Brand Header */}
          <Link href="/" className="inline-block no-underline">
            <div className="w-[52px] h-[52px] rounded-full bg-[#66350F] dark:bg-[#8C6A4F] text-[#F5F5DC] flex items-center justify-center font-bold text-xl mx-auto mb-3 shadow-[0_4px_14px_rgba(102,53,15,0.25)] transition-transform hover:scale-105">
              N
            </div>
          </Link>

          <h2 className="text-[22px] font-extrabold text-[#35291F] dark:text-[#FAF6F0] mb-1">
            NIVARAN Sanctuary
          </h2>
          <p className="text-[13px] text-[#66350F] dark:text-[#D8AA80] opacity-85 mb-5">
            {activeTab === "login"
              ? "Welcome back. Re-enter your healing space."
              : "Begin your personalized neuro-recovery journey."}
          </p>

          {/* Auth Tabs */}
          <div className="flex p-1 rounded-2xl mb-5 bg-[#66350F]/8 dark:bg-black/30 border border-transparent dark:border-white/10">
            <button
              type="button"
              onClick={() => {
                setActiveTab("login");
                setErrorMsg("");
              }}
              className={`flex-1 py-2.5 px-4 rounded-xl border-none cursor-pointer font-bold text-[13px] flex items-center justify-center gap-1.5 transition-all duration-200 ${
                activeTab === "login"
                  ? "bg-white dark:bg-[#332A24] text-[#66350F] dark:text-[#FAF6F0] shadow-sm"
                  : "bg-transparent text-[#7E6B5D] dark:text-[#A8988B] hover:text-[#2D221A] dark:hover:text-[#FAF6F0]"
              }`}
            >
              <LogIn className="w-[15px] h-[15px]" />
              <span>Sign In</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("signup");
                setErrorMsg("");
              }}
              className={`flex-1 py-2.5 px-4 rounded-xl border-none cursor-pointer font-bold text-[13px] flex items-center justify-center gap-1.5 transition-all duration-200 ${
                activeTab === "signup"
                  ? "bg-white dark:bg-[#332A24] text-[#66350F] dark:text-[#FAF6F0] shadow-sm"
                  : "bg-transparent text-[#7E6B5D] dark:text-[#A8988B] hover:text-[#2D221A] dark:hover:text-[#FAF6F0]"
              }`}
            >
              <UserPlus className="w-[15px] h-[15px]" />
              <span>Create Account</span>
            </button>
          </div>

          {/* Error Alert */}
          {errorMsg && (
            <div className="flex items-center gap-2 p-3 rounded-xl text-xs mb-4 text-left bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/50">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={activeTab === "login" ? handleLogin : handleSignup} className="text-left">
            {activeTab === "signup" && (
              <div className="mb-3.5">
                <label className="block text-xs font-bold text-[#35291F] dark:text-[#EAE5DE] mb-1">
                  Preferred Name / Seeker Handle
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="e.g. Maya"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-9 pr-3 py-3 rounded-xl border text-sm transition-all bg-white dark:bg-[#1A1512] border-[#EAE5DE] dark:border-white/15 text-[#2D221A] dark:text-[#FAF6F0] placeholder:text-[#A08A7C] dark:placeholder:text-[#7E6B5D] focus:outline-none focus:ring-2 focus:ring-[#8C6A4F]"
                  />
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A08A7C] dark:text-[#8C7B70]" />
                </div>
              </div>
            )}

            <div className="mb-3.5">
              <label className="block text-xs font-bold text-[#35291F] dark:text-[#EAE5DE] mb-1">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  placeholder="seeker@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-3 rounded-xl border text-sm transition-all bg-white dark:bg-[#1A1512] border-[#EAE5DE] dark:border-white/15 text-[#2D221A] dark:text-[#FAF6F0] placeholder:text-[#A08A7C] dark:placeholder:text-[#7E6B5D] focus:outline-none focus:ring-2 focus:ring-[#8C6A4F]"
                />
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A08A7C] dark:text-[#8C7B70]" />
              </div>
            </div>

            <div className="mb-3.5">
              <label className="block text-xs font-bold text-[#35291F] dark:text-[#EAE5DE] mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-3 rounded-xl border text-sm transition-all bg-white dark:bg-[#1A1512] border-[#EAE5DE] dark:border-white/15 text-[#2D221A] dark:text-[#FAF6F0] placeholder:text-[#A08A7C] dark:placeholder:text-[#7E6B5D] focus:outline-none focus:ring-2 focus:ring-[#8C6A4F]"
                />
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A08A7C] dark:text-[#8C7B70]" />
              </div>
            </div>

            {activeTab === "signup" && (
              <div className="mb-4">
                <label className="block text-xs font-bold text-[#35291F] dark:text-[#EAE5DE] mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className="w-full pl-9 pr-3 py-3 rounded-xl border text-sm transition-all bg-white dark:bg-[#1A1512] border-[#EAE5DE] dark:border-white/15 text-[#2D221A] dark:text-[#FAF6F0] placeholder:text-[#A08A7C] dark:placeholder:text-[#7E6B5D] focus:outline-none focus:ring-2 focus:ring-[#8C6A4F]"
                  />
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A08A7C] dark:text-[#8C7B70]" />
                </div>
              </div>
            )}

            {activeTab === "login" && (
              <div className="flex items-center mb-4 text-xs">
                <label className="flex items-center gap-1.5 cursor-pointer text-[#66350F] dark:text-[#D8AA80]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="accent-[#8C6A4F]"
                  />
                  <span>Remember session</span>
                </label>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 bg-[#8C6A4F] hover:bg-[#73543B] dark:bg-[#8C6A4F] dark:hover:bg-[#A37B5C] text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md hover:scale-[1.01] active:scale-98 transition-all cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span>Authenticating...</span>
              ) : activeTab === "login" ? (
                <>
                  <span>Sign In to Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  <span>Create Account & Choose Track</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 text-xs">
            <Link
              href="/"
              className="text-[#66350F] dark:text-[#D8AA80] hover:underline font-semibold inline-flex items-center gap-1 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Landing Page</span>
            </Link>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* VIEW 3: STAFF / CLINICAL PORTAL (SIGN IN ONLY)           */}
      {/* ======================================================== */}
      {view === "staff" && (
        <div className="glass-card max-w-[440px] w-full z-10 transition-colors duration-200 border border-[#D5CBC0] dark:border-white/15">
          <div className="text-left mb-3">
            <button
              type="button"
              onClick={() => switchView("portals")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#66350F] dark:text-[#D8AA80] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Portals</span>
            </button>
          </div>

          <div className="w-[52px] h-[52px] rounded-2xl bg-[#35291F] dark:bg-[#8C6A4F] text-[#FAF6F0] flex items-center justify-center mx-auto mb-3 shadow-md">
            <ShieldCheck className="w-6 h-6" />
          </div>

          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#E8E2DA] text-[#5C4C42] border border-[#D5CBC0] dark:bg-white/8 dark:text-[#C5B4A5] dark:border-white/12 mb-2">
            Authorized Only
          </span>

          <h2 className="text-[22px] font-extrabold text-[#35291F] dark:text-[#FAF6F0] mb-1">
            NIVARAN Clinical Portal
          </h2>
          <p className="text-[13px] text-[#6E5D52] dark:text-[#C5B4A5] mb-5">
            Authorized administrator access. Patient accounts must use Get Started.
          </p>

          {/* Error Alert */}
          {errorMsg && (
            <div className="flex items-start gap-2 p-3 rounded-xl text-xs mb-4 text-left bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/50">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleStaffLogin} className="text-left space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-[#35291F] dark:text-[#EAE5DE] mb-1">
                Administrator Email
              </label>
              <div className="relative">
                <input
                  type="email"
                  placeholder="admin@nivaran.org"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-3 rounded-xl border text-sm transition-all bg-white dark:bg-[#1A1512] border-[#EAE5DE] dark:border-white/15 text-[#2D221A] dark:text-[#FAF6F0] placeholder:text-[#A08A7C] dark:placeholder:text-[#7E6B5D] focus:outline-none focus:ring-2 focus:ring-[#8C6A4F]"
                />
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A08A7C] dark:text-[#8C7B70]" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#35291F] dark:text-[#EAE5DE] mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  placeholder="••••••••"
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-3 rounded-xl border text-sm transition-all bg-white dark:bg-[#1A1512] border-[#EAE5DE] dark:border-white/15 text-[#2D221A] dark:text-[#FAF6F0] placeholder:text-[#A08A7C] dark:placeholder:text-[#7E6B5D] focus:outline-none focus:ring-2 focus:ring-[#8C6A4F]"
                />
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A08A7C] dark:text-[#8C7B70]" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 mt-1 bg-[#35291F] hover:bg-[#4A3829] dark:bg-[#8C6A4F] dark:hover:bg-[#A37B5C] text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md hover:scale-[1.01] active:scale-98 transition-all cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span>Verifying Access...</span>
              ) : (
                <>
                  <span>Sign In to Console</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="auth-wrapper min-h-screen flex items-center justify-center">
          <div className="text-[#66350F] dark:text-[#D8AA80] font-semibold text-sm animate-pulse">
            Loading NIVARAN Sanctuary...
          </div>
        </div>
      }
    >
      <AuthForm />
    </Suspense>
  );
}
