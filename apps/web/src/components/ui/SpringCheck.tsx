"use client";

import React from "react";
import { Check, Clock, Lock } from "lucide-react";

interface SpringCheckItemProps {
  label: string;
  checked: boolean;
  onToggle: (index: number) => void;
  index: number;
  isLate?: boolean;
  locked?: boolean;
}

export const SpringCheckItem = React.memo(function SpringCheckItem({
  label,
  checked,
  onToggle,
  index,
  isLate = false,
  locked = false,
}: SpringCheckItemProps) {
  const isDraftLate = isLate && !locked;

  const handleActivate = () => {
    if (locked) return;
    onToggle(index);
  };

  return (
    <div
      role="checkbox"
      aria-checked={checked}
      aria-disabled={locked || undefined}
      tabIndex={locked ? -1 : 0}
      onClick={handleActivate}
      onKeyDown={(e) => {
        if (locked) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onToggle(index);
        }
      }}
      title={
        locked
          ? isLate
            ? "Saved Late Completion (locked)"
            : "Completed on time (locked)"
          : isDraftLate
            ? "Draft Late Completion — click to uncheck, or Save & Lock"
            : undefined
      }
      className={`group w-full text-left p-3.5 rounded-xl border transition-all duration-200 flex items-start gap-3 select-none ${locked
        ? isLate
          ? "bg-amber-50/60 border-amber-200/80 dark:bg-amber-500/10 dark:border-amber-400/25 cursor-not-allowed opacity-90"
          : "bg-[#F0ECE7]/60 border-[#EAE5DE] dark:bg-white/5 dark:border-white/10 cursor-not-allowed opacity-80"
        : isDraftLate
          ? "bg-amber-50/70 border-amber-300/80 border-dashed hover:border-amber-400 dark:bg-amber-500/10 dark:border-amber-400/40 dark:hover:border-amber-400/60 cursor-pointer active:scale-[0.99]"
          : checked
            ? "bg-[#F0ECE7]/60 border-[#EAE5DE] shadow-xs cursor-pointer active:scale-[0.99]"
            : "bg-white border-[#EAE5DE] hover:border-[#8C6A4F]/50 hover:bg-[#F8F7F4] cursor-pointer active:scale-[0.99]"
        }`}
    >
      {/* Spring Tactile Checkbox Box */}
      <div
        className={`w-5 h-5 mt-0.5 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-200 ${checked
          ? isLate
            ? "bg-amber-600 border-amber-600 text-white scale-100 shadow-xs dark:bg-amber-500 dark:border-amber-500"
            : "bg-[#8C6A4F] border-[#8C6A4F] text-white scale-100 shadow-xs"
          : "border-2 border-[#8C6A4F]/40 bg-white group-hover:border-[#8C6A4F] scale-95"
          }`}
        style={{
          transitionTimingFunction: "cubic-bezier(0.34, 1.56, 0.64, 1)",
        }}
      >
        <Check
          className={`w-3.5 h-3.5 stroke-[3] transition-all duration-200 ${checked ? "opacity-100 scale-100" : "opacity-0 scale-50"
            }`}
          style={{
            transitionTimingFunction: "cubic-bezier(0.34, 1.56, 0.64, 1)",
          }}
        />
      </div>

      {/* Task Text & Badges */}
      <div className="flex-1 min-w-0 space-y-1.5">
        <span
          className={`text-sm font-semibold leading-relaxed transition-all duration-200 block ${checked ? "line-through text-[#6E5D52]" : "text-[#2D221A]"
            }`}
        >
          {label}
        </span>

        {(isLate || locked) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {isLate && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/40">
                <Clock className="w-2.5 h-2.5 flex-shrink-0" />
                Late Completion
              </span>
            )}
            {isDraftLate && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-amber-800 border border-amber-300/80 dark:bg-amber-500/10 dark:text-amber-200 dark:border-amber-400/30">
                Draft · Unsaved
              </span>
            )}
            {locked && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F0ECE7] text-[#6E5D52] border border-[#EAE5DE] dark:bg-white/10 dark:text-[#DDD4CA] dark:border-white/10">
                <Lock className="w-2.5 h-2.5 flex-shrink-0" />
                Locked
              </span>
            )}
          </div>
        )}
      </div>

      {/* Subtle Index Tag */}
      <span
        className={`text-[10px] font-bold px-2 py-0.5 rounded-md transition-colors flex-shrink-0 ${isLate
          ? "text-amber-800 bg-amber-100/80 dark:text-amber-200 dark:bg-amber-500/20"
          : checked
            ? "text-[#8C6A4F] bg-[#8C6A4F]/10"
            : "text-[#6E5D52] bg-[#F0ECE7]"
          }`}
      >
        #{index + 1}
      </span>
    </div>
  );
});

interface SpringCheckProps {
  tasks: string[];
  checkedState: Record<number, boolean>;
  onToggleTask: (index: number) => void;
  lateState?: Record<number, boolean>;
  lockedLateState?: Record<number, boolean>;
  isPastDay?: boolean;
}

export const SpringCheck = React.memo(function SpringCheck({
  tasks,
  checkedState,
  onToggleTask,
  lateState = {},
  lockedLateState = {},
  isPastDay = false,
}: SpringCheckProps) {
  if (!tasks || tasks.length === 0) {
    return (
      <div className="text-xs text-[#2A1503]/60 italic p-3 bg-[#FAF8F0] rounded-xl border border-[#2A1503]/6">
        No routine tasks prescribed for this phase.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {tasks.map((task, idx) => {
        const isOnTime = Boolean(checkedState[idx]);
        const isLockedLate = !isOnTime && Boolean(lockedLateState[idx]);
        const isDraftLate = !isOnTime && !isLockedLate && Boolean(lateState[idx]);
        const isLate = isLockedLate || isDraftLate;
        const isCompleted = isOnTime || isLate;
        // On-time completed tasks and saved/locked late tasks are permanently read-only; draft late tasks stay editable
        const locked = isPastDay && (isOnTime || isLockedLate);

        return (
          <SpringCheckItem
            key={idx}
            index={idx}
            label={task}
            checked={isCompleted}
            isLate={isLate}
            locked={locked}
            onToggle={onToggleTask}
          />
        );
      })}
    </div>
  );
});

export default SpringCheck;
