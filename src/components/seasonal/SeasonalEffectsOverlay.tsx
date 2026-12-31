import { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/hooks/ThemeContext";
import { useSeasonalEffects } from "@/hooks/SeasonalContext";
import type { SeasonalSettingsInput } from "@/services/seasonal.service";

interface SeasonalEffectsOverlayProps {
  /** Optional override settings for contained Admin live preview box */
  overrideSettings?: SeasonalSettingsInput;
  /** Render inside a parent relative container instead of full viewport */
  contained?: boolean;
  /** Optional theme override for previewing Light vs Dark mode */
  forceTheme?: "light" | "dark";
}

interface CrystalSnowflake {
  x: number;
  y: number;
  depth: number; // 0 (far) .. 1 (near)
  size: number;
  vy: number;
  vx: number;
  phase: number;
  swayAmp: number;
  rotation: number;
  rotSpeed: number;
  alpha: number;
  spriteIndex: number;
}

interface ConfettiPiece {
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  vx: number;
  angle: number;
  spin: number;
  flip: number;
  flipSpeed: number;
  color: string;
}

interface SparkleStar {
  x: number;
  y: number;
  size: number;
  phase: number;
  speed: number;
  color: string;
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  size: number;
}

// New Year fireworks & confetti palette: Gold, Silver, Blue, White
const NEW_YEAR_PALETTE = ["#F59E0B", "#FDE68A", "#38BDF8", "#60A5FA", "#FFFFFF", "#CBD5E1"];
// Christmas lights palette: Red, Green, Gold, Ice Blue, Warm White
const BULB_COLORS = ["#EF4444", "#FBBF24", "#10B981", "#38BDF8", "#F59E0B", "#F8FAFC"];

/**
 * Pre-renders crisp 6-branch symmetrical dendritic crystal snowflakes onto offscreen
 * canvases (white, ice blue, light blue) so every snowflake displays detailed crystal
 * geometry at smooth 60fps without DOM bloat. Never uses plain dots or circles.
 */
function buildCrystalSprites(theme: "light" | "dark", glowStrength: number): HTMLCanvasElement[] {
  const palettes =
    theme === "dark"
      ? [
          { stroke: "#FFFFFF", accent: "#E0F2FE", glow: "rgba(186, 230, 253, 0.7)" },
          { stroke: "#BAE6FD", accent: "#FFFFFF", glow: "rgba(56, 189, 248, 0.65)" },
          { stroke: "#7DD3FC", accent: "#E0F2FE", glow: "rgba(125, 211, 252, 0.6)" },
        ]
      : [
          { stroke: "#38BDF8", accent: "#E0F2FE", glow: "rgba(14, 165, 233, 0.32)" },
          { stroke: "#0284C7", accent: "#BAE6FD", glow: "rgba(56, 189, 248, 0.35)" },
          { stroke: "#60A5FA", accent: "#FFFFFF", glow: "rgba(96, 165, 250, 0.3)" },
        ];

  const sprites: HTMLCanvasElement[] = [];

  for (let variant = 0; variant < 3; variant++) {
    for (const pal of palettes) {
      const dim = 72;
      const c = document.createElement("canvas");
      c.width = dim;
      c.height = dim;
      const ctx = c.getContext("2d");
      if (!ctx) continue;

      const cx = dim / 2;
      const cy = dim / 2;
      const arm = 27;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = pal.stroke;
      ctx.fillStyle = pal.accent;
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = 4 + glowStrength * 6;

      // Center delicate hexagonal crystal core
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const r = variant === 1 ? 6.5 : 5;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      // Six symmetrical primary crystalline branches with dendritic sub-branches
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((Math.PI / 3) * i);

        // Main spine
        ctx.lineWidth = variant === 2 ? 2.1 : 1.8;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -arm);
        ctx.stroke();

        // Inner pair of V-branches
        const b1 = arm * 0.42;
        const l1 = variant === 0 ? 9.5 : 8;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -b1);
        ctx.lineTo(-l1 * 0.72, -b1 - l1 * 0.68);
        ctx.moveTo(0, -b1);
        ctx.lineTo(l1 * 0.72, -b1 - l1 * 0.68);
        ctx.stroke();

        // Outer pair of V-branches
        const b2 = arm * 0.72;
        const l2 = variant === 1 ? 7.5 : 6.5;
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(0, -b2);
        ctx.lineTo(-l2 * 0.72, -b2 - l2 * 0.68);
        ctx.moveTo(0, -b2);
        ctx.lineTo(l2 * 0.72, -b2 - l2 * 0.68);
        ctx.stroke();

        // Fine tertiary crystal tips / diamond facets
        if (variant === 0 || variant === 2) {
          ctx.beginPath();
          ctx.moveTo(0, -arm - 2);
          ctx.lineTo(2.4, -arm + 2.2);
          ctx.lineTo(0, -arm + 5.2);
          ctx.lineTo(-2.4, -arm + 2.2);
          ctx.closePath();
          ctx.fill();
        } else {
          // Extra mid fern-twig for classic dendritic crystal
          const bMid = arm * 0.56;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, -bMid);
          ctx.lineTo(-5.5, -bMid - 5);
          ctx.moveTo(0, -bMid);
          ctx.lineTo(5.5, -bMid - 5);
          ctx.stroke();
        }

        ctx.restore();
      }

      // Crisp inner highlight on light mode for crystal sheen
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      sprites.push(c);
    }
  }

  return sprites;
}

export function SeasonalEffectsOverlay({
  overrideSettings,
  contained = false,
  forceTheme,
}: SeasonalEffectsOverlayProps) {
  const { theme: appTheme, reduceMotion } = useTheme();
  const ctx = useSeasonalEffects();
  const [osReducedMotion, setOsReducedMotion] = useState(false);

  const activeTheme = forceTheme ?? appTheme;
  const settings = overrideSettings ?? ctx.effectiveSettings;
  const shouldRender = overrideSettings ? overrideSettings.is_enabled : ctx.isActive;

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setOsReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setOsReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const motionDisabled = reduceMotion || osReducedMotion;

  const isChristmas =
    settings.theme_type === "christmas" || settings.theme_type === "christmas_new_year";
  const isNewYear =
    settings.theme_type === "new_year" || settings.theme_type === "christmas_new_year";

  const showSnow = shouldRender && !motionDisabled && settings.enable_snowfall;
  const showTree = shouldRender && isChristmas && settings.enable_christmas_tree;
  const showSanta =
    shouldRender && !motionDisabled && isChristmas && settings.enable_santa_claus;
  const showDecorations = shouldRender && isChristmas && settings.enable_christmas_decorations;
  const showLights = shouldRender && isChristmas && settings.enable_christmas_lights;
  const showFireworks =
    shouldRender && !motionDisabled && isNewYear && settings.enable_new_year_fireworks;
  const showConfetti =
    shouldRender && !motionDisabled && isNewYear && settings.enable_new_year_confetti;
  const showSparkles = shouldRender && !motionDisabled && settings.enable_sparkle_effect;
  const showNewYearBanner = shouldRender && isNewYear && settings.enable_new_year_banner;

  const needsCanvas = showSnow || showFireworks || showConfetti || showSparkles;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const bulbCount = contained ? 12 : 22;
  const bulbs = useMemo(
    () =>
      Array.from({ length: bulbCount }, (_, i) => ({
        id: i,
        color: BULB_COLORS[i % BULB_COLORS.length],
        delay: `${(i % 6) * 0.35}s`,
      })),
    [bulbCount],
  );

  // Santa flight cycle duration based on santa_frequency (10 = rare ~55s cycle, 100 = frequent ~16s cycle)
  const santaDurationSec = contained
    ? Math.max(8, Math.round(18 - (settings.santa_frequency / 100) * 10))
    : Math.max(18, Math.round(58 - (settings.santa_frequency / 100) * 38));

  const glowFactor = Math.max(0.15, settings.glow_intensity / 100);

  // Unified high-performance Canvas engine for 6-branch Crystal Snowflakes, Fireworks, Confetti & Sparkles
  useEffect(() => {
    if (!needsCanvas) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let isHidden = typeof document !== "undefined" ? document.hidden : false;

    const resize = () => {
      const parent = contained ? containerRef.current : null;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const isMobile = width < 768;
    const lowEndHint =
      typeof navigator !== "undefined" &&
      typeof navigator.hardwareConcurrency === "number" &&
      navigator.hardwareConcurrency <= 4;
    const deviceScale = contained ? 0.45 : isMobile ? 0.5 : lowEndHint ? 0.72 : 1;
    const intensityMult =
      settings.animation_intensity === "low"
        ? 0.65
        : settings.animation_intensity === "high"
          ? 1.25
          : 1;
    const speedFactor = (0.35 + (settings.animation_speed / 100) * 1.15) * (contained ? 0.85 : 1);
    const rotFactor = (settings.rotation_speed / 100) * 0.022;
    const sizeScale = (settings.snowflake_size / 100) * (contained ? 0.75 : isMobile ? 0.82 : 1);

    // Pre-render sharp 6-branch crystal sprites
    const crystalSprites = showSnow ? buildCrystalSprites(activeTheme, glowFactor) : [];

    // 1. 6-Branch Crystalline Snowflakes with depth layering (near vs far)
    const snowTotal = showSnow
      ? Math.max(
          8,
          Math.min(
            135,
            Math.round(
              settings.particle_count *
                (settings.snow_intensity / 55) *
                deviceScale *
                intensityMult,
            ),
          ),
        )
      : 0;

    const crystals: CrystalSnowflake[] = Array.from({ length: snowTotal }, () => {
      const depth = Math.random(); // 0 = distant small crystal, 1 = close larger crystal
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        depth,
        size: (11 + depth * 17) * sizeScale,
        vy: (0.35 + depth * 0.95) * speedFactor,
        vx: (Math.random() - 0.5) * 0.25,
        phase: Math.random() * Math.PI * 2,
        swayAmp: 0.22 + (1 - depth * 0.35) * 0.52,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() > 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.9) * rotFactor,
        alpha: (activeTheme === "dark" ? 0.32 + depth * 0.62 : 0.28 + depth * 0.54),
        spriteIndex: Math.floor(Math.random() * Math.max(1, crystalSprites.length)),
      };
    });

    // 2. New Year Confetti (Gold, Silver, Blue, White)
    const confettiTotal = showConfetti
      ? Math.max(
          6,
          Math.min(
            75,
            Math.round((settings.confetti_intensity / 50) * 26 * deviceScale * intensityMult),
          ),
        )
      : 0;
    const confetti: ConfettiPiece[] = Array.from({ length: confettiTotal }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      w: 4.5 + Math.random() * 4.5,
      h: 2.5 + Math.random() * 3,
      vy: (0.42 + Math.random() * 0.85) * speedFactor,
      vx: (Math.random() - 0.5) * 0.45,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.05,
      flip: Math.random() * Math.PI * 2,
      flipSpeed: 0.04 + Math.random() * 0.06,
      color: NEW_YEAR_PALETTE[Math.floor(Math.random() * NEW_YEAR_PALETTE.length)],
    }));

    // 3. Ambient Sparkles
    const sparkleTotal = showSparkles
      ? Math.max(6, Math.round(24 * deviceScale * intensityMult))
      : 0;
    const sparkles: SparkleStar[] = Array.from({ length: sparkleTotal }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 2.4 + Math.random() * 3.4,
      phase: Math.random() * Math.PI * 2,
      speed: 0.018 + Math.random() * 0.025,
      color: NEW_YEAR_PALETTE[Math.floor(Math.random() * 4)],
    }));

    // 4. Periodic New Year Fireworks (Gold, Blue, White, Silver)
    let sparks: FireworkSpark[] = [];
    const burstIntervalMs = Math.max(
      1300,
      6000 - (settings.firework_intensity / 100) * 4100,
    );
    let lastBurst = performance.now() - burstIntervalMs * 0.65;

    const spawnFireworkBurst = () => {
      const cx = width * (0.14 + Math.random() * 0.72);
      const cy = height * (0.1 + Math.random() * 0.34);
      const count = contained ? 18 : isMobile ? 22 : 34;
      const baseColor = NEW_YEAR_PALETTE[Math.floor(Math.random() * NEW_YEAR_PALETTE.length)];
      const accentColor = NEW_YEAR_PALETTE[Math.floor(Math.random() * NEW_YEAR_PALETTE.length)];
      for (let i = 0; i < count; i++) {
        const theta = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
        const vel = (1.1 + Math.random() * 2.2) * (contained ? 0.75 : 1);
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(theta) * vel,
          vy: Math.sin(theta) * vel,
          alpha: 0.95,
          decay: 0.011 + Math.random() * 0.012,
          color: i % 3 === 0 ? accentColor : baseColor,
          size: 1.4 + Math.random() * 1.5,
        });
      }
      if (sparks.length > 180) {
        sparks = sparks.slice(-180);
      }
    };

    const drawFourPointStar = (x: number, y: number, r: number, color: string, alpha: number) => {
      context.save();
      context.globalAlpha = alpha;
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(x, y - r);
      context.quadraticCurveTo(x, y, x + r, y);
      context.quadraticCurveTo(x, y, x, y + r);
      context.quadraticCurveTo(x, y, x - r, y);
      context.quadraticCurveTo(x, y, x, y - r);
      context.fill();
      context.restore();
    };

    let t = 0;
    const render = (now: number) => {
      if (!isHidden) {
        t += 0.016 * speedFactor;
        context.clearRect(0, 0, width, height);

        // Sparkles
        if (showSparkles) {
          for (const sp of sparkles) {
            sp.phase += sp.speed * speedFactor;
            const pulse = (Math.sin(sp.phase) + 1) * 0.5;
            const alpha = (activeTheme === "dark" ? 0.65 : 0.45) * glowFactor * pulse;
            if (alpha > 0.04) {
              drawFourPointStar(sp.x, sp.y, sp.size * (0.65 + pulse * 0.55), sp.color, alpha);
            }
          }
        }

        // Fireworks
        if (showFireworks) {
          if (now - lastBurst >= burstIntervalMs) {
            spawnFireworkBurst();
            lastBurst = now;
          }
          for (let i = sparks.length - 1; i >= 0; i--) {
            const p = sparks[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.024;
            p.vx *= 0.985;
            p.alpha -= p.decay;
            if (p.alpha <= 0.02) {
              sparks.splice(i, 1);
              continue;
            }
            context.save();
            context.globalAlpha =
              p.alpha * (activeTheme === "dark" ? 0.9 : 0.72) * Math.min(1, glowFactor + 0.35);
            context.fillStyle = p.color;
            context.beginPath();
            context.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            context.fill();
            context.restore();
          }
        }

        // Confetti
        if (showConfetti) {
          for (const c of confetti) {
            c.y += c.vy;
            c.x += c.vx + Math.sin(t + c.flip) * 0.38;
            c.angle += c.spin;
            c.flip += c.flipSpeed;
            if (c.y > height + 12) {
              c.y = -12;
              c.x = Math.random() * width;
            }
            if (c.x > width + 12) c.x = -12;
            if (c.x < -12) c.x = width + 12;

            context.save();
            context.translate(c.x, c.y);
            context.rotate(c.angle);
            context.scale(1, Math.cos(c.flip));
            context.globalAlpha = activeTheme === "dark" ? 0.76 : 0.62;
            context.fillStyle = c.color;
            context.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
            context.restore();
          }
        }

        // 6-Branch Crystalline Snowflakes
        if (showSnow && crystalSprites.length > 0) {
          for (const f of crystals) {
            f.y += f.vy;
            f.x += f.vx + Math.sin(t * 0.9 + f.phase) * f.swayAmp;
            f.rotation += f.rotSpeed;

            if (f.y > height + f.size) {
              f.y = -f.size;
              f.x = Math.random() * width;
            }
            if (f.x > width + f.size) f.x = -f.size;
            if (f.x < -f.size) f.x = width + f.size;

            const sprite = crystalSprites[f.spriteIndex % crystalSprites.length];
            context.save();
            context.globalAlpha = f.alpha;
            context.translate(f.x, f.y);
            context.rotate(f.rotation);
            context.drawImage(sprite, -f.size / 2, -f.size / 2, f.size, f.size);
            context.restore();
          }
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    const onVisibility = () => {
      isHidden = document.hidden;
    };

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [
    needsCanvas,
    contained,
    activeTheme,
    glowFactor,
    showSnow,
    showFireworks,
    showConfetti,
    showSparkles,
    settings.animation_intensity,
    settings.animation_speed,
    settings.rotation_speed,
    settings.snowflake_size,
    settings.particle_count,
    settings.snow_intensity,
    settings.firework_intensity,
    settings.confetti_intensity,
  ]);

  if (!shouldRender) return null;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={
        contained
          ? "pointer-events-none absolute inset-0 z-20 overflow-hidden select-none"
          : "pointer-events-none fixed inset-0 z-30 overflow-hidden select-none"
      }
    >
      {/* Subtle Ambient Holiday Glow */}
      {(showDecorations || showTree) && (
        <div
          className="absolute -right-24 -top-24 h-72 w-72 rounded-full blur-3xl"
          style={{
            opacity: glowFactor,
            background:
              "radial-gradient(circle, rgba(251,191,36,0.18) 0%, rgba(56,189,248,0.09) 55%, transparent 75%)",
          }}
        />
      )}

      {/* Top Delicate Christmas Lights Strand */}
      {showLights && (
        <div className="absolute left-0 right-0 top-0 h-7 overflow-hidden">
          <svg viewBox="0 0 1200 28" preserveAspectRatio="none" className="h-full w-full opacity-80">
            <path
              d="M0,4 Q150,16 300,6 T600,6 T900,6 T1200,4"
              fill="none"
              stroke={activeTheme === "dark" ? "rgba(148,163,184,0.45)" : "rgba(15,23,42,0.28)"}
              strokeWidth="1.5"
            />
          </svg>
          <div className="absolute inset-x-2 top-1.5 flex items-center justify-between">
            {bulbs.map((b) => (
              <span
                key={b.id}
                className="seasonal-bulb inline-block h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: b.color,
                  boxShadow: `0 0 ${Math.round(6 + glowFactor * 8)}px 1px ${b.color}`,
                  animationDelay: b.delay,
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Periodic Flying Santa Claus & Reindeer Sleigh across upper area */}
      {showSanta && (
        <div
          className={`absolute left-0 ${contained ? "top-5 seasonal-santa-contained" : "top-7 seasonal-santa"}`}
          style={{ animationDuration: `${santaDurationSec}s` }}
        >
          <svg
            width={contained ? 132 : 168}
            height={contained ? 44 : 56}
            viewBox="0 0 210 70"
            fill="none"
          >
            {/* Stardust Trail */}
            <circle cx="12" cy="40" r="2" fill="#FDE68A" fillOpacity="0.85" />
            <circle cx="24" cy="44" r="1.5" fill="#7DD3FC" fillOpacity="0.8" />
            <circle cx="34" cy="36" r="1.8" fill="#FBBF24" fillOpacity="0.85" />
            {/* Gift Bag behind Santa */}
            <ellipse cx="52" cy="35" rx="11" ry="12" fill="#10B981" />
            <path d="M48 24 L56 24 L54 19 L50 19 Z" fill="#F59E0B" />
            {/* Sleigh Body & Gold Runner */}
            <path
              d="M40 44 C44 52, 84 52, 96 42 L92 34 L46 36 Z"
              fill="#DC2626"
              stroke="#F59E0B"
              strokeWidth="1.6"
            />
            <path
              d="M36 53 C52 57, 88 57, 102 48 C106 45, 108 41, 104 39"
              stroke="#FBBF24"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            {/* Friendly Santa Claus */}
            <circle cx="72" cy="24" r="7" fill="#FDE2C8" />
            {/* White Beard */}
            <path d="M66 26 C68 34, 76 34, 79 26 Z" fill="#FFFFFF" />
            {/* Santa Hat */}
            <path d="M64 21 C68 11, 78 12, 81 20 Z" fill="#DC2626" />
            <rect x="64" y="19" width="16" height="3.2" rx="1.6" fill="#FFFFFF" />
            <circle cx="63" cy="14" r="2.6" fill="#FFFFFF" />
            {/* Santa Coat */}
            <path d="M63 32 C64 39, 80 39, 82 32 Z" fill="#EF4444" />
            {/* Reins */}
            <path d="M84 31 Q116 38 144 30" stroke="#FBBF24" strokeWidth="1.2" strokeOpacity="0.8" />
            {/* Reindeer */}
            <ellipse cx="155" cy="36" rx="15" ry="7.5" fill="#92400E" />
            <circle cx="171" cy="27" r="5.5" fill="#B45309" />
            {/* Glowing Rudolph Nose */}
            <circle cx="177" cy="27" r="2.2" fill="#EF4444" />
            {/* Antlers */}
            <path d="M168 22 L164 14 M166 17 L169 14 M172 22 L175 14" stroke="#FDE68A" strokeWidth="1.4" strokeLinecap="round" />
            {/* Reindeer Legs */}
            <path
              d="M145 42 L139 52 M152 43 L149 53 M162 42 L168 52 M167 41 L175 49"
              stroke="#78350F"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      )}

      {/* Top-Right Pine Boughs, Christmas Star & Hanging Ornaments */}
      {showDecorations && (
        <div className="absolute right-0 top-0 opacity-90">
          <svg
            width={contained ? 120 : 172}
            height={contained ? 95 : 134}
            viewBox="0 0 180 140"
            fill="none"
          >
            {/* Pine Boughs */}
            <path
              d="M180 0 C150 10, 126 24, 98 38 C124 28, 152 28, 180 44 Z"
              fill="#0F766E"
              fillOpacity="0.52"
            />
            <path
              d="M180 6 C158 26, 146 46, 134 72 C152 52, 166 42, 180 34 Z"
              fill="#15803D"
              fillOpacity="0.45"
            />
            {/* Hanging Gold Bauble */}
            <g className="seasonal-sway" style={{ transformOrigin: "148px 18px" }}>
              <line x1="148" y1="18" x2="148" y2="54" stroke="#F59E0B" strokeWidth="1.3" strokeOpacity="0.75" />
              <circle cx="148" cy="64" r="10" fill="#F59E0B" fillOpacity="0.9" />
              <circle cx="145" cy="61" r="3" fill="#FEF3C7" fillOpacity="0.9" />
            </g>
            {/* Hanging Red Bauble */}
            <g
              className="seasonal-sway"
              style={{ transformOrigin: "120px 26px", animationDelay: "0.7s" }}
            >
              <line x1="120" y1="26" x2="120" y2="48" stroke="#F87171" strokeWidth="1.1" strokeOpacity="0.7" />
              <circle cx="120" cy="56" r="7.5" fill="#DC2626" fillOpacity="0.88" />
              <circle cx="118" cy="54" r="2.2" fill="#FEE2E2" fillOpacity="0.85" />
            </g>
            {/* Hanging Ice-Blue Ornament */}
            <g
              className="seasonal-sway"
              style={{ transformOrigin: "166px 32px", animationDelay: "1.2s" }}
            >
              <line x1="166" y1="32" x2="166" y2="62" stroke="#7DD3FC" strokeWidth="1" strokeOpacity="0.7" />
              <circle cx="166" cy="69" r="6.5" fill="#38BDF8" fillOpacity="0.85" />
            </g>
            {/* Glowing Christmas Star */}
            <path
              d="M88 18 L90.8 25 L98 27.5 L90.8 30 L88 37 L85.2 30 L78 27.5 L85.2 25 Z"
              fill="#FBBF24"
              fillOpacity="0.95"
            />
          </svg>
        </div>
      )}

      {/* Animated Decorated Christmas Tree with Lights, Ornaments, Star & Presents (bottom-left corner) */}
      {showTree && (
        <div
          className={
            contained
              ? "absolute bottom-1 left-2 opacity-92"
              : "absolute bottom-16 left-2 hidden opacity-90 sm:block md:bottom-2"
          }
        >
          {/* Soft Warm Tree Glow */}
          <div
            className="absolute -inset-4 rounded-full blur-2xl"
            style={{
              opacity: glowFactor * 0.55,
              background:
                "radial-gradient(circle, rgba(251,191,36,0.38) 0%, rgba(16,185,129,0.18) 55%, transparent 75%)",
            }}
          />
          <svg
            width={contained ? 78 : 112}
            height={contained ? 100 : 144}
            viewBox="0 0 120 155"
            fill="none"
            className="relative"
          >
            {/* Trunk */}
            <rect x="52" y="122" width="16" height="22" rx="3" fill="#78350F" />
            {/* 4 Layered Evergreen Pine Tiers */}
            <path d="M60 88 L14 128 L106 128 Z" fill="#15803D" />
            <path d="M60 64 L22 104 L98 104 Z" fill="#16A34A" />
            <path d="M60 42 L30 80 L90 80 Z" fill="#15803D" />
            <path d="M60 22 L38 56 L82 56 Z" fill="#16A34A" />
            {/* Snow-frosted accents */}
            <path d="M60 22 L49 38 Q60 42 71 38 Z" fill="#E0F2FE" fillOpacity="0.4" />
            {/* Golden Garland Ribbons */}
            <path d="M40 54 Q60 63 80 54" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <path d="M31 79 Q60 90 89 79" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <path d="M21 104 Q60 116 99 104" stroke="#FBBF24" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            {/* Colorful Baubles & Twinkling Tree Lights */}
            <circle cx="52" cy="48" r="3.4" fill="#EF4444" className="seasonal-bulb" />
            <circle cx="68" cy="51" r="3" fill="#38BDF8" className="seasonal-bulb" style={{ animationDelay: "0.5s" }} />
            <circle cx="44" cy="72" r="3.6" fill="#FBBF24" className="seasonal-bulb" style={{ animationDelay: "0.9s" }} />
            <circle cx="62" cy="69" r="3.4" fill="#EF4444" className="seasonal-bulb" style={{ animationDelay: "0.3s" }} />
            <circle cx="77" cy="74" r="3.2" fill="#E0F2FE" className="seasonal-bulb" style={{ animationDelay: "1.1s" }} />
            <circle cx="36" cy="96" r="4" fill="#38BDF8" className="seasonal-bulb" style={{ animationDelay: "0.6s" }} />
            <circle cx="56" cy="95" r="3.8" fill="#FBBF24" className="seasonal-bulb" style={{ animationDelay: "1.3s" }} />
            <circle cx="78" cy="98" r="4" fill="#EF4444" className="seasonal-bulb" style={{ animationDelay: "0.2s" }} />
            <circle cx="30" cy="120" r="4.2" fill="#FBBF24" className="seasonal-bulb" style={{ animationDelay: "0.8s" }} />
            <circle cx="50" cy="118" r="4" fill="#EF4444" className="seasonal-bulb" style={{ animationDelay: "0.4s" }} />
            <circle cx="72" cy="120" r="4.2" fill="#38BDF8" className="seasonal-bulb" style={{ animationDelay: "1.0s" }} />
            <circle cx="90" cy="121" r="3.8" fill="#FBBF24" className="seasonal-bulb" style={{ animationDelay: "1.5s" }} />
            {/* Glowing Top Star */}
            <path
              d="M60 4 L63.5 13 L73 14 L65.5 20 L68 29 L60 23.5 L52 29 L54.5 20 L47 14 L56.5 13 Z"
              fill="#FBBF24"
              className="seasonal-bulb"
            />
            {/* Christmas Presents under the Tree */}
            <rect x="20" y="130" width="22" height="16" rx="2.5" fill="#DC2626" />
            <rect x="29" y="130" width="4" height="16" fill="#FBBF24" />
            <rect x="20" y="136" width="22" height="3.5" fill="#FBBF24" />
            <rect x="78" y="132" width="20" height="14" rx="2.5" fill="#0284C7" />
            <rect x="86" y="132" width="4" height="14" fill="#F8FAFC" />
            <rect x="78" y="137" width="20" height="3" fill="#F8FAFC" />
          </svg>
        </div>
      )}

      {/* Customizable Happy New Year Celebration Banner */}
      {showNewYearBanner && (
        <div
          className={
            contained
              ? "absolute bottom-3 right-3 rounded-full border border-amber-300/45 bg-brand-navy/85 px-3.5 py-1 text-[11px] font-bold tracking-wider text-amber-200 shadow-md backdrop-blur-sm"
              : "seasonal-shimmer fixed bottom-20 right-4 rounded-full border border-amber-300/45 bg-brand-navy/88 px-4 py-1.5 text-xs font-bold tracking-wider text-amber-200 shadow-lg backdrop-blur-sm md:bottom-4"
          }
        >
          ✨ {settings.new_year_text} {settings.new_year_year}
        </div>
      )}

      {/* Unified High-Performance Canvas Layer */}
      {needsCanvas && <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />}
    </div>
  );
}
