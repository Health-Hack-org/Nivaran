"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  ArrowLeft,
  Users,
  FlaskConical,
  Lock,
  Loader2,
  LogOut,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { PatientMonitor } from "@/components/admin/PatientMonitor";
import { LiveSimulator } from "@/components/admin/LiveSimulator";
import { checkAdminStatus } from "@/lib/api/admin";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";

type AdminTab = "monitor" | "simulator";

export default function AdminConsolePage() {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "authorized" | "denied">("loading");
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("monitor");

  const handleAdminSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase && isSupabaseConfigured()) {
      try {
        await supabase.auth.signOut();
      } catch {}
    }
    if (typeof window !== "undefined") {
      localStorage.removeItem("nivaran_auth_user");
    }
    router.replace("/auth");
  };

  useEffect(() => {
    let active = true;

    async function verifyAdmin() {
      const supabase = getSupabaseBrowserClient();
      if (!supabase || !isSupabaseConfigured()) {
        if (active) setStatus("denied");
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        router.replace("/auth");
        return;
      }

      const me = await checkAdminStatus();
      if (!active) return;

      if (me.is_admin) {
        setAdminEmail(me.email || session.user.email || null);
        setStatus("authorized");
      } else {
        setAdminEmail(session.user.email || null);
        setStatus("denied");
      }
    }

    verifyAdmin();

    return () => {
      active = false;
    };
  }, [router]);

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#1A1613] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F0ECE7] dark:bg-white/8 border border-[#EAE5DE] dark:border-white/12 flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-[#8C6A4F] dark:text-[#E2BA91]" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#8C6A4F] dark:text-[#E2BA91]">
            Verifying Admin Access...
          </span>
        </div>
      </div>
    );
  }

  if (status === "denied") {
    return (
      <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#1A1613] flex items-center justify-center p-6 text-[#2D221A] dark:text-[#FAF6F0]">
        <div className="max-w-md w-full rounded-3xl p-8 bg-white dark:bg-[#241E19] border border-[#EAE5DE] dark:border-white/12 shadow-xl text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 text-rose-700 dark:text-rose-200 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-black tracking-tight">Access Restricted</h1>
            <p className="text-xs sm:text-sm text-[#6E5D52] dark:text-[#C5B4A5] leading-relaxed">
              Your account{adminEmail ? ` (${adminEmail})` : ""} is not whitelisted for the NIVARAN Admin Console.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-xl text-sm font-bold text-white bg-[#8C6A4F] hover:bg-[#73543B] transition-colors text-decoration-none"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#1A1613] text-[#2D221A] dark:text-[#FAF6F0] pb-16">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#EAE5DE] dark:border-white/10 bg-[#F8F7F4]/95 dark:bg-[#1A1613]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-[#8C6A4F] text-white flex-shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>NIVARAN Admin Console</span>
            </span>
            {adminEmail && (
              <span className="hidden sm:inline text-xs font-medium text-[#6E5D52] dark:text-[#C5B4A5] truncate">
                {adminEmail}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-shrink-0">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-[#EAE5DE] bg-white text-[#2D221A] hover:bg-[#F0ECE7] dark:bg-[#251F1A] dark:border-white/12 dark:text-[#FAF6F0] dark:hover:bg-white/10 transition-colors text-decoration-none"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Back to Dashboard</span>
            </Link>
            <button
              type="button"
              onClick={handleAdminSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:bg-rose-500/15 dark:border-rose-400/30 dark:text-rose-200 dark:hover:bg-rose-500/25 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Two-Tab Switcher */}
        <div className="inline-flex p-1 rounded-2xl bg-[#EAE5DE]/70 dark:bg-white/8 border border-[#EAE5DE] dark:border-white/10">
          <button
            type="button"
            onClick={() => setActiveTab("monitor")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === "monitor"
                ? "bg-white text-[#2D221A] shadow-sm dark:bg-[#2B241E] dark:text-[#FAF6F0]"
                : "text-[#6E5D52] hover:text-[#2D221A] dark:text-[#C5B4A5] dark:hover:text-[#FAF6F0]"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Patient Monitor</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("simulator")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === "simulator"
                ? "bg-white text-[#2D221A] shadow-sm dark:bg-[#2B241E] dark:text-[#FAF6F0]"
                : "text-[#6E5D52] hover:text-[#2D221A] dark:text-[#C5B4A5] dark:hover:text-[#FAF6F0]"
            }`}
          >
            <FlaskConical className="w-4 h-4" />
            <span>Live Simulator</span>
          </button>
        </div>

        {/* Mode Content */}
        {activeTab === "monitor" ? <PatientMonitor /> : <LiveSimulator />}
      </main>
    </div>
  );
}
