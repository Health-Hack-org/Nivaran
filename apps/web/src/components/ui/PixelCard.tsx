"use client";

import React, { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "./PixelCard.css";

type PixelVariant = "default" | "blue" | "yellow" | "pink" | "nivaran";
type PixelShape = "square" | "circle" | "diamond";
type PixelOrigin = "center" | "pointer";
type PixelTrigger = "hover" | "click" | "always";
type PixelTheme = "dark" | "light";

interface VariantConfig {
  gap: number;
  speed: number;
  colors: Record<PixelTheme, string[]>;
  glow: Record<PixelTheme, string>;
  noFocus: boolean;
}

const VARIANTS: Record<PixelVariant, VariantConfig> = {
  nivaran: {
    gap: 6,
    speed: 18,
    colors: {
      light: ["#8C6A4F", "#B89474", "#D4B898"],
      dark: ["#E2BA91", "#C59648", "#8C6A4F"],
    },
    glow: { light: "#8C6A4F", dark: "#E2BA91" },
    noFocus: true,
  },
  default: {
    gap: 6,
    speed: 22,
    colors: {
      dark: ["#f8fafc", "#f1f5f9", "#cbd5e1"],
      light: ["#5C4C42", "#8C6A4F", "#C5B4A5"],
    },
    glow: { dark: "#cbd5e1", light: "#8C6A4F" },
    noFocus: true,
  },
  blue: {
    gap: 10,
    speed: 20,
    colors: {
      dark: ["#e0f2fe", "#7dd3fc", "#0ea5e9"],
      light: ["#0c4a6e", "#0369a1", "#0284c7"],
    },
    glow: { dark: "#0ea5e9", light: "#0284c7" },
    noFocus: true,
  },
  yellow: {
    gap: 5,
    speed: 18,
    colors: {
      dark: ["#fef08a", "#fde047", "#eab308"],
      light: ["#8C6A4F", "#C59648", "#D4AF37"],
    },
    glow: { dark: "#eab308", light: "#C59648" },
    noFocus: true,
  },
  pink: {
    gap: 6,
    speed: 30,
    colors: {
      dark: ["#fecdd3", "#fda4af", "#e11d48"],
      light: ["#831843", "#be123c", "#e11d48"],
    },
    glow: { dark: "#e11d48", light: "#be123c" },
    noFocus: true,
  },
};

const SHAPES: Record<PixelShape, number> = { square: 0, circle: 1, diamond: 2 };
const TRIGGERS: PixelTrigger[] = ["hover", "click", "always"];
const APPEAR = 0.34;
const EXIT = 0.28;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const smoothstep = (edge0: number, edge1: number, value: number) => {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

const toList = (value?: string | string[]) =>
  (Array.isArray(value) ? value : String(value ?? "").split(","))
    .map((color) => color.trim())
    .filter(Boolean);

const toRgb = (() => {
  let context: CanvasRenderingContext2D | null = null;
  return (color: string): [number, number, number] => {
    if (typeof document === "undefined") return [140, 106, 79];
    if (!context) {
      const canvas = document.createElement("canvas");
      canvas.width = 1;
      canvas.height = 1;
      context = canvas.getContext("2d", { willReadFrequently: true });
    }
    if (!context) return [140, 106, 79];
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = "#8C6A4F";
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return [r, g, b];
  };
})();

export interface PixelCardProps {
  variant?: PixelVariant;
  colors?: string | string[];
  gap?: number;
  speed?: number;
  pixelSize?: number;
  shape?: PixelShape;
  origin?: PixelOrigin;
  revealDuration?: number;
  /** Cursor spotlight swell (default 0 for calm, non-flashy hover) */
  spotlight?: number;
  /** Subtle ambient glow under pixels */
  glow?: number;
  glowColor?: string;
  opacity?: number;
  fade?: number;
  trigger?: PixelTrigger;
  /** Click ripple pulse (default false for calm sanctuary UX) */
  clickPulse?: boolean;
  intro?: boolean;
  introDelay?: number;
  noFocus?: boolean;
  theme?: PixelTheme | "auto";
  radius?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

interface InternalSettings {
  colors: string[];
  gap: number;
  speed: number;
  pixelSize: number;
  shape: number;
  origin: PixelOrigin;
  revealDuration: number;
  spotlight: number;
  glow: number;
  glowColor: [number, number, number];
  opacity: number;
  fade: number;
  trigger: PixelTrigger;
  clickPulse: boolean;
  intro: boolean;
  introDelay: number;
}

interface EngineHandle {
  onFocus: (event: React.FocusEvent<HTMLDivElement>) => void;
  onBlur: (event: React.FocusEvent<HTMLDivElement>) => void;
  wake: () => void;
  sync: () => void;
}

export default function PixelCard({
  variant = "nivaran",
  colors,
  gap,
  speed,
  pixelSize = 2,
  shape = "square",
  origin = "center",
  revealDuration = 700,
  spotlight = 0,
  glow = 0.16,
  glowColor,
  opacity = 0.3,
  fade = 0.72,
  trigger = "hover",
  clickPulse = false,
  intro = true,
  introDelay = 0,
  noFocus,
  theme = "auto",
  radius = 24,
  className = "",
  style,
  children,
}: PixelCardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<EngineHandle | null>(null);
  const settingsRef = useRef<InternalSettings | null>(null);
  const [active, setActive] = useState(false);
  const [resolvedTheme, setResolvedTheme] = useState<PixelTheme>(
    theme === "dark" ? "dark" : "light"
  );

  // React automatically to NIVARAN's html.dark / html.light toggle when theme="auto"
  useEffect(() => {
    if (theme === "dark" || theme === "light") {
      setResolvedTheme(theme);
      return;
    }
    const readDomTheme = () => {
      const isDark = document.documentElement.classList.contains("dark");
      setResolvedTheme(isDark ? "dark" : "light");
    };
    readDomTheme();
    const observer = new MutationObserver(readDomTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, [theme]);

  const preset = VARIANTS[variant] || VARIANTS.nivaran;
  const palette = colors ? toList(colors) : preset.colors[resolvedTheme];
  const focusOff = noFocus ?? preset.noFocus;

  settingsRef.current = {
    colors: palette.length ? palette : preset.colors[resolvedTheme],
    gap: Math.max(3, Number(gap ?? preset.gap) || preset.gap),
    speed: clamp(Number(speed ?? preset.speed) || 0, 0, 100),
    pixelSize: Math.max(0.5, pixelSize),
    shape: SHAPES[shape] ?? 0,
    origin,
    revealDuration: Math.max(50, revealDuration),
    spotlight: clamp(spotlight, 0, 1),
    glow: clamp(glow, 0, 1),
    glowColor: toRgb(glowColor || preset.glow[resolvedTheme]),
    opacity: clamp(opacity, 0, 1),
    fade: clamp(fade, 0, 1),
    trigger: TRIGGERS.includes(trigger) ? trigger : "hover",
    clickPulse,
    intro,
    introDelay: Math.max(0, introDelay),
  };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const state = {
      alive: true,
      raf: 0,
      last: 0,
      time: 0,
      visible: true,
      width: 0,
      height: 0,
      ratio: 1,
      key: "",
      count: 0,
      x: new Float32Array(0),
      y: new Float32Array(0),
      tint: new Uint8Array(0),
      size: new Float32Array(0),
      phase: new Float32Array(0),
      rate: new Float32Array(0),
      jitter: new Float32Array(0),
      presence: new Float32Array(0),
      delay: new Float32Array(0),
      mask: new Float32Array(0),
      maskKey: "",
      mode: "" as PixelTrigger | "",
      active: false,
      changedAt: 0,
      originX: 0,
      originY: 0,
      maxDistance: 1,
      hovering: false,
      dt: 1 / 60,
      releaseAt: -1,
      introAt: -1,
    };

    const schedule = () => {
      const s = settingsRef.current;
      if (!s) return;
      const span = s.revealDuration / 1000;
      let far = 1;
      for (let i = 0; i < state.count; i++) {
        far = Math.max(far, Math.hypot(state.x[i] - state.originX, state.y[i] - state.originY));
      }
      state.maxDistance = far;
      for (let i = 0; i < state.count; i++) {
        const distance = Math.hypot(state.x[i] - state.originX, state.y[i] - state.originY) / far;
        state.delay[i] = state.active
          ? distance * span * 0.78 + state.jitter[i] * span * 0.22
          : (1 - distance) * span * 0.4 + state.jitter[i] * span * 0.12;
      }
    };

    const build = () => {
      const s = settingsRef.current;
      if (!s) return;
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const key = [width, height, ratio, s.gap, s.pixelSize, s.colors.join(",")].join("|");
      if (key === state.key) return;
      state.key = key;
      state.width = width;
      state.height = height;
      state.ratio = ratio;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);

      const columns = Math.floor((width - 1) / s.gap) + 1;
      const rows = Math.floor((height - 1) / s.gap) + 1;
      const offsetX = (width - (columns - 1) * s.gap) / 2;
      const offsetY = (height - (rows - 1) * s.gap) / 2;
      const count = columns * rows;
      const previous = state.presence;
      state.count = count;
      state.x = new Float32Array(count);
      state.y = new Float32Array(count);
      state.tint = new Uint8Array(count);
      state.size = new Float32Array(count);
      state.phase = new Float32Array(count);
      state.rate = new Float32Array(count);
      state.jitter = new Float32Array(count);
      state.presence = new Float32Array(count);
      state.delay = new Float32Array(count);
      let i = 0;
      for (let column = 0; column < columns; column++) {
        for (let row = 0; row < rows; row++) {
          state.x[i] = offsetX + column * s.gap;
          state.y[i] = offsetY + row * s.gap;
          state.tint[i] = Math.floor(Math.random() * s.colors.length);
          state.size[i] = s.pixelSize * (0.35 + Math.random() * 0.65);
          state.phase[i] = Math.random() * Math.PI * 2;
          state.rate[i] = 0.5 + Math.random() * 0.75;
          state.jitter[i] = Math.random();
          if (previous.length) state.presence[i] = previous[Math.min(i, previous.length - 1)];
          i++;
        }
      }
      state.maxDistance = Math.hypot(width, height);
      schedule();
    };

    const setActiveState = (value: boolean, x?: number, y?: number) => {
      if (state.active === value) return;
      const s = settingsRef.current;
      if (!s) return;
      state.active = value;
      state.changedAt = state.time;
      if (value) {
        const usePointer = s.origin === "pointer" && x !== undefined && y !== undefined;
        state.originX = usePointer ? x : state.width / 2;
        state.originY = usePointer ? y : state.height / 2;
      }
      schedule();
      setActive(value);
      wake();
    };

    const draw = () => {
      const s = settingsRef.current;
      if (!s) return 0;
      const { width, height, ratio } = state;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const maskKey = `${state.count}|${width}|${height}|${s.fade}`;
      if (state.maskKey !== maskKey) {
        state.maskKey = maskKey;
        state.mask = new Float32Array(state.count);
        const near = Math.min(width, height) * 0.04;
        const far = Math.min(width, height) * 0.42;
        for (let i = 0; i < state.count; i++) {
          const edge = Math.min(state.x[i], width - state.x[i], state.y[i], height - state.y[i]);
          const t = clamp((edge - near) / (far - near), 0, 1);
          state.mask[i] = 1 - s.fade * t * t * t * (t * (t * 6 - 15) + 10);
        }
      }

      let presenceSum = 0;
      const elapsed = state.time - state.changedAt;
      const appearStep = state.dt / APPEAR;
      const exitStep = state.dt / EXIT;
      for (let i = 0; i < state.count; i++) {
        const current = state.presence[i];
        const ready = elapsed >= state.delay[i] || reduce;
        const target = state.active ? (ready ? 1 : 0) : ready ? 0 : current;
        if (reduce) state.presence[i] = target;
        else if (target > current) state.presence[i] = Math.min(1, current + appearStep);
        else if (target < current) state.presence[i] = Math.max(0, current - exitStep);
        presenceSum += state.presence[i];
      }
      const presenceAvg = state.count ? presenceSum / state.count : 0;

      // Calm soft ambient tint centered (never chases mouse flashily)
      if (s.glow > 0 && presenceAvg > 0.001) {
        const [r, g, b] = s.glowColor;
        const reach = Math.max(width, height) * 0.85;
        const gradient = ctx.createRadialGradient(
          width / 2,
          height / 2,
          0,
          width / 2,
          height / 2,
          reach
        );
        const strength = s.glow * s.opacity * 0.28 * Math.min(1, presenceAvg * 1.25);
        gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${strength})`);
        gradient.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${strength * 0.35})`);
        gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
      }

      const twinkle = reduce ? 0 : smoothstep(0, 100, s.speed) > 0 ? 1 : 0;
      const frequency = (s.speed / 35) * 1.15;

      for (let color = 0; color < s.colors.length; color++) {
        ctx.fillStyle = s.colors[color];
        for (let i = 0; i < state.count; i++) {
          if (state.tint[i] !== color) continue;
          const presence = state.presence[i];
          if (presence <= 0.002) continue;
          const x = state.x[i];
          const y = state.y[i];
          let size = state.size[i];
          let alpha = 0.45 + presence * 0.4;
          if (twinkle) {
            const wave = Math.sin(state.phase[i] + state.time * frequency * state.rate[i]);
            size *= 0.72 + 0.28 * wave;
            alpha += 0.1 * wave;
          }
          size *= Math.min(1, presence * 1.15);
          alpha = Math.min(1, alpha) * state.mask[i] * s.opacity;
          if (alpha <= 0.004 || size <= 0.05) continue;

          ctx.globalAlpha = alpha;
          if (s.shape === 1) {
            ctx.beginPath();
            ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
            ctx.fill();
          } else if (s.shape === 2) {
            const half = size * 0.62;
            ctx.beginPath();
            ctx.moveTo(x, y - half);
            ctx.lineTo(x + half, y);
            ctx.lineTo(x, y + half);
            ctx.lineTo(x - half, y);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.fillRect(x - size * 0.5, y - size * 0.5, size, size);
          }
        }
      }
      ctx.globalAlpha = 1;
      return presenceSum;
    };

    const frame = (now: number) => {
      state.raf = 0;
      if (!state.alive) return;
      const s = settingsRef.current;
      if (!s) return;
      const dt = state.last ? Math.min(0.05, (now - state.last) / 1000) : 1 / 60;
      state.last = now;
      state.dt = dt;
      state.time += dt;
      build();

      if (state.introAt >= 0 && state.time >= state.introAt) {
        state.introAt = -1;
        if (!state.active) {
          setActiveState(true);
          if (state.mode !== "always") {
            state.releaseAt = state.time + s.revealDuration / 1000 + 0.6;
          }
        }
      }

      if (
        state.releaseAt >= 0 &&
        state.time >= state.releaseAt &&
        !state.hovering &&
        state.mode !== "always"
      ) {
        state.releaseAt = -1;
        setActiveState(false);
      }

      const presence = draw();
      const settling = state.active || state.introAt >= 0 || presence > 0;
      if (settling && state.visible) state.raf = requestAnimationFrame(frame);
      else state.last = 0;
    };

    const wake = () => {
      if (!state.raf && state.alive && state.visible) state.raf = requestAnimationFrame(frame);
    };

    const onEnter = (event: PointerEvent) => {
      state.hovering = event.pointerType !== "touch";
      if (state.mode === "hover") {
        state.releaseAt = -1;
        state.introAt = -1;
        setActiveState(true);
      }
      wake();
    };

    const onLeave = (event: PointerEvent) => {
      state.hovering = false;
      if (state.mode === "hover") {
        if (event.pointerType === "touch") state.releaseAt = state.time + 0.9;
        else setActiveState(false);
      }
      wake();
    };

    const onKey = (event: KeyboardEvent) => {
      if (state.mode !== "click" || event.target !== container) return;
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      setActiveState(!state.active);
    };

    const onFocus = (event: React.FocusEvent<HTMLDivElement>) => {
      if (event.currentTarget.contains(event.relatedTarget as Node)) return;
      if (state.mode === "hover") setActiveState(true);
    };

    const onBlur = (event: React.FocusEvent<HTMLDivElement>) => {
      if (event.currentTarget.contains(event.relatedTarget as Node)) return;
      if (state.mode === "hover" && !state.hovering) setActiveState(false);
    };

    const sync = () => {
      const s = settingsRef.current;
      if (!s) return;
      const mode = s.trigger;
      if (state.mode === mode) return;
      const previous = state.mode;
      state.mode = mode;
      if (!previous) return;
      if (mode === "always") {
        state.releaseAt = -1;
        setActiveState(true);
      } else if (previous === "always" && !state.hovering) {
        setActiveState(false);
      }
    };

    container.addEventListener("pointerenter", onEnter);
    container.addEventListener("pointerleave", onLeave);
    container.addEventListener("keydown", onKey);

    const resizeObserver = new ResizeObserver(() => {
      build();
      wake();
    });
    resizeObserver.observe(container);

    let introStarted = false;
    const visibility = new IntersectionObserver((entries) => {
      state.visible = entries.some((entry) => entry.isIntersecting);
      const s = settingsRef.current;
      if (state.visible && s && !introStarted && (s.trigger === "always" || (s.intro && !reduce))) {
        introStarted = true;
        build();
        state.introAt = state.time + s.introDelay / 1000;
      }
      if (state.visible) wake();
    });
    visibility.observe(container);

    engineRef.current = { onFocus, onBlur, wake, sync };
    state.mode = settingsRef.current?.trigger || "hover";
    build();
    state.originX = state.width / 2;
    state.originY = state.height / 2;

    return () => {
      state.alive = false;
      cancelAnimationFrame(state.raf);
      resizeObserver.disconnect();
      visibility.disconnect();
      container.removeEventListener("pointerenter", onEnter);
      container.removeEventListener("pointerleave", onLeave);
      container.removeEventListener("keydown", onKey);
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.sync();
    engineRef.current?.wake();
  });

  return (
    <div
      ref={containerRef}
      className={`pixel-card ${className}`.trim()}
      data-theme={resolvedTheme}
      data-active={active || undefined}
      style={{ "--pixel-card-radius": `${radius}px`, ...style } as CSSProperties}
      onFocus={focusOff ? undefined : (event) => engineRef.current?.onFocus(event)}
      onBlur={focusOff ? undefined : (event) => engineRef.current?.onBlur(event)}
      tabIndex={focusOff ? -1 : 0}
    >
      <canvas className="pixel-card-canvas" ref={canvasRef} aria-hidden="true" />
      <div className="pixel-card-content">{children}</div>
    </div>
  );
}
