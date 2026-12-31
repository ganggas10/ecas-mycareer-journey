import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import {
  botGuardService,
  detectAutomatedBrowser,
  type AuthGuardAction,
} from "@/services/bot-guard.service";
import { Button } from "@/components/ui/button";

export interface HumanVerificationState {
  verified: boolean;
  blocked: boolean;
  blockReason: string | null;
  captchaToken?: string;
  honeypotValue: string;
  mountedAt: number;
}

interface HumanVerificationProps {
  action: AuthGuardAction;
  resetSignal?: number;
  onChange: (state: HumanVerificationState) => void;
}

interface MathChallenge {
  a: number;
  b: number;
  op: "+" | "-";
  answer: number;
  options: number[];
}

function generateMathChallenge(): MathChallenge {
  const isAdd = Math.random() > 0.35;
  const a = isAdd ? 2 + Math.floor(Math.random() * 11) : 8 + Math.floor(Math.random() * 10);
  const b = isAdd ? 2 + Math.floor(Math.random() * 9) : 1 + Math.floor(Math.random() * 7);
  const answer = isAdd ? a + b : a - b;
  const distractorSet = new Set<number>([answer]);
  while (distractorSet.size < 4) {
    const delta = (Math.random() > 0.5 ? 1 : -1) * (1 + Math.floor(Math.random() * 4));
    const candidate = Math.max(0, answer + delta);
    distractorSet.add(candidate);
  }
  const options = Array.from(distractorSet).sort(() => Math.random() - 0.5);
  return { a, b, op: isAdd ? "+" : "-", answer, options };
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
          theme?: "auto" | "light" | "dark";
        },
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

const TURNSTILE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined)?.trim();

export function HumanVerification({ action, resetSignal = 0, onChange }: HumanVerificationProps) {
  const { t } = useTranslation();
  const mountedAtRef = useRef<number>(Date.now());
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  const [honeypot, setHoneypot] = useState("");
  const [verified, setVerified] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | undefined>(undefined);
  const [turnstileReady, setTurnstileReady] = useState(false);
  const [turnstileReloadKey, setTurnstileReloadKey] = useState(0);
  const [blocked, setBlocked] = useState(false);
  const [blockReason, setBlockReason] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState(0);

  // Built-in interactive challenge state
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [challenge, setChallenge] = useState<MathChallenge>(() => generateMathChallenge());
  const [sliderVal, setSliderVal] = useState(0);
  const [sliderSteps, setSliderSteps] = useState(0);
  const [sliderPassed, setSliderPassed] = useState(false);
  const [failedCount, setFailedCount] = useState(0);
  const [inlineHint, setInlineHint] = useState<string | null>(null);

  const emitState = useCallback(
    (next: Partial<HumanVerificationState>) => {
      onChange({
        verified: next.verified ?? verified,
        blocked: next.blocked ?? blocked,
        blockReason: next.blockReason !== undefined ? next.blockReason : blockReason,
        captchaToken: next.captchaToken !== undefined ? next.captchaToken : captchaToken,
        honeypotValue: next.honeypotValue !== undefined ? next.honeypotValue : honeypot,
        mountedAt: mountedAtRef.current,
      });
    },
    [onChange, verified, blocked, blockReason, captchaToken, honeypot],
  );

  // Check automated browser + server-side lockout on mount
  useEffect(() => {
    let active = true;
    const initCheck = async () => {
      if (detectAutomatedBrowser()) {
        await botGuardService.reportBotBlock(action, "automated_browser_detected");
        if (!active) return;
        setBlocked(true);
        setBlockReason(t("auth.botProtection.blockedAutomated"));
        setCooldownSec(90);
        return;
      }

      const guard = await botGuardService.checkAllowed(action);
      if (!active) return;
      if (!guard.allowed) {
        setBlocked(true);
        setBlockReason(t("auth.botProtection.blockedRateLimit"));
        setCooldownSec(Math.max(30, guard.retryAfterSeconds));
      }
    };
    void initCheck();
    return () => {
      active = false;
    };
  }, [action, t]);

  // Countdown timer when temporarily locked out
  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setCooldownSec((prev) => {
        if (prev <= 1) {
          setBlocked(false);
          setBlockReason(null);
          setFailedCount(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownSec]);

  // Propagate state changes cleanly to parent form
  useEffect(() => {
    emitState({});
  }, [verified, blocked, blockReason, captchaToken, honeypot, emitState]);

  // Reset verification when parent requests a fresh token (e.g., failed login)
  useEffect(() => {
    if (resetSignal === 0) return;
    setVerified(false);
    setCaptchaToken(undefined);
    setSliderVal(0);
    setSliderSteps(0);
    setSliderPassed(false);
    setChallenge(generateMathChallenge());
    setInlineHint(null);
    if (turnstileWidgetIdRef.current && window.turnstile) {
      window.turnstile.reset(turnstileWidgetIdRef.current);
    }
  }, [resetSignal]);

  // Optional native Cloudflare Turnstile loader when VITE_TURNSTILE_SITE_KEY is configured
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || blocked) return;

    let cancelled = false;
    setTurnstileReady(false);

    const renderWidget = () => {
      if (cancelled || !turnstileContainerRef.current || !window.turnstile) return;
      if (turnstileWidgetIdRef.current) {
        try {
          window.turnstile.remove(turnstileWidgetIdRef.current);
        } catch {
          // ignore already-removed widget
        }
      }
      const isDark = document.documentElement.classList.contains("dark");
      turnstileWidgetIdRef.current = window.turnstile.render(turnstileContainerRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: isDark ? "dark" : "light",
        callback: (token: string) => {
          setCaptchaToken(token);
          setVerified(true);
          setInlineHint(null);
        },
        "expired-callback": () => {
          setCaptchaToken(undefined);
          setVerified(false);
          setInlineHint(t("auth.botProtection.challengeFailed"));
        },
        "error-callback": () => {
          setCaptchaToken(undefined);
          setVerified(false);
          setInlineHint(t("auth.botProtection.turnstileLoadFailed"));
        },
      });
      setTurnstileReady(true);
    };

    const handleScriptError = () => {
      if (cancelled) return;
      setTurnstileReady(true);
      setInlineHint(t("auth.botProtection.turnstileLoadFailed"));
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src*="challenges.cloudflare.com/turnstile"]',
      );
      if (existingScript) {
        existingScript.addEventListener("load", renderWidget, { once: true });
        existingScript.addEventListener("error", handleScriptError, { once: true });
      } else {
        const script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.onload = renderWidget;
        script.onerror = handleScriptError;
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      if (turnstileWidgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(turnstileWidgetIdRef.current);
        } catch {
          // ignore cleanup error
        }
        turnstileWidgetIdRef.current = null;
      }
    };
  }, [blocked, t, turnstileReloadKey]);

  const triggerBotBlock = async (reasonCode: string, message: string, seconds = 60) => {
    setVerified(false);
    setBlocked(true);
    setBlockReason(message);
    setCooldownSec(seconds);
    await botGuardService.reportBotBlock(action, reasonCode);
  };

  const handleHoneypotChange = (val: string) => {
    setHoneypot(val);
    if (val.trim().length > 0) {
      void triggerBotBlock("honeypot_filled", t("auth.botProtection.blockedBotDetected"), 120);
    }
  };

  const handleSliderChange = (nextVal: number) => {
    if (blocked || verified) return;
    setSliderVal(nextVal);
    setSliderSteps((s) => s + 1);
    if (nextVal >= 96) {
      // Humans drag across multiple incremental steps; programmatic jump hits 100 in 1 step
      if (sliderSteps < 2 && nextVal === 100) {
        setSliderVal(0);
        setSliderSteps(0);
        setInlineHint(t("auth.botProtection.dragSlowlyHint"));
        return;
      }
      setSliderPassed(true);
      setInlineHint(null);
    }
  };

  const handleSelectAnswer = async (choice: number) => {
    if (blocked || verified) return;
    if (!sliderPassed) {
      setInlineHint(t("auth.botProtection.completeSliderFirst"));
      return;
    }

    if (choice === challenge.answer) {
      setVerified(true);
      setChallengeOpen(false);
      setInlineHint(null);
      return;
    }

    const nextFails = failedCount + 1;
    setFailedCount(nextFails);
    setChallenge(generateMathChallenge());
    setSliderVal(0);
    setSliderSteps(0);
    setSliderPassed(false);

    if (nextFails >= 3) {
      await triggerBotBlock(
        "failed_human_challenge_3x",
        t("auth.botProtection.blockedTooManyFails"),
        60,
      );
    } else {
      setInlineHint(
        t("auth.botProtection.wrongAnswerRemaining", { remaining: 3 - nextFails }),
      );
    }
  };

  return (
    <div className="space-y-2">
      {/* Invisible Honeypot Trap (Bots that auto-fill all inputs get immediately blocked) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
      >
        <label htmlFor={`hp-${action}`}>Company Website</label>
        <input
          id={`hp-${action}`}
          name="company_website_hp"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => handleHoneypotChange(e.target.value)}
        />
      </div>

      {/* Blocked Bot Banner */}
      {blocked ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs text-red-800"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div className="space-y-1">
            <p className="font-bold">{t("auth.botProtection.blockedTitle")}</p>
            <p>{blockReason || t("auth.botProtection.blockedBotDetected")}</p>
            {cooldownSec > 0 && (
              <p className="font-mono text-[11px] font-semibold">
                {t("auth.botProtection.retryInSeconds", { seconds: cooldownSec })}
              </p>
            )}
          </div>
        </div>
      ) : TURNSTILE_SITE_KEY ? (
        /* Mode A: Native Cloudflare Turnstile Widget */
        <div
          className={`rounded-xl border p-3.5 transition-colors ${
            verified
              ? "border-brand-teal/40 bg-brand-teal/10"
              : "border-border bg-brand-surface"
          }`}
        >
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {verified ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-teal" />
              ) : (
                <ShieldCheck className="h-4 w-4 shrink-0 text-brand-navy" />
              )}
              <span className="text-xs font-bold text-brand-ink">
                {verified ? t("auth.botProtection.verifiedHuman") : t("auth.botProtection.title")}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setVerified(false);
                setCaptchaToken(undefined);
                setInlineHint(null);
                setTurnstileReloadKey((k) => k + 1);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-muted hover:text-brand-ink"
              title={t("auth.botProtection.retryTurnstile")}
            >
              <RefreshCw className="h-3 w-3" />
            </button>
          </div>

          {!turnstileReady && (
            <div className="flex items-center justify-center gap-2 py-3 text-xs text-brand-muted">
              <Loader2 className="h-4 w-4 animate-spin text-brand-teal" />
              <span>{t("auth.botProtection.loadingTurnstile")}</span>
            </div>
          )}
          <div ref={turnstileContainerRef} className="flex min-h-[65px] justify-center" />
          {inlineHint && <p className="mt-2 text-center text-xs text-red-600">{inlineHint}</p>}
        </div>
      ) : (
        /* Mode B: Built-in Multi-Layer Interactive Human Verification */
        <div
          className={`rounded-xl border p-3.5 transition-colors ${
            verified
              ? "border-brand-teal/40 bg-brand-teal/10"
              : "border-border bg-brand-surface"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {verified ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-teal" />
              ) : (
                <ShieldCheck className="h-5 w-5 shrink-0 text-brand-navy" />
              )}
              <div>
                <p className="text-xs font-bold text-brand-ink">
                  {verified
                    ? t("auth.botProtection.verifiedHuman")
                    : t("auth.botProtection.title")}
                </p>
                <p className="text-[11px] text-brand-muted">
                  {verified
                    ? t("auth.botProtection.verifiedDesc")
                    : t("auth.botProtection.subtitle")}
                </p>
              </div>
            </div>

            {!verified && !challengeOpen && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setChallenge(generateMathChallenge());
                  setSliderVal(0);
                  setSliderSteps(0);
                  setSliderPassed(false);
                  setChallengeOpen(true);
                }}
              >
                {t("auth.botProtection.startVerifyButton")}
              </Button>
            )}
          </div>

          {challengeOpen && !verified && (
            <div className="mt-3 space-y-3 border-t border-border pt-3">
              {/* Step 1: Human Drag Slider */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1 text-brand-ink">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-brand-teal" />
                    {sliderPassed
                      ? t("auth.botProtection.sliderDone")
                      : t("auth.botProtection.sliderPrompt")}
                  </span>
                  <span className="font-mono text-brand-teal">{sliderVal}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sliderVal}
                  disabled={sliderPassed}
                  aria-label={t("auth.botProtection.sliderPrompt")}
                  onChange={(e) => handleSliderChange(Number(e.target.value))}
                  className="w-full cursor-pointer accent-brand-teal"
                />
              </div>

              {/* Step 2: Randomized Math Confirmation */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-brand-ink">
                    {t("auth.botProtection.mathPrompt", {
                      expr: `${challenge.a} ${challenge.op} ${challenge.b}`,
                    })}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setChallenge(generateMathChallenge());
                      setInlineHint(null);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-muted hover:text-brand-ink"
                    aria-label="Refresh challenge"
                  >
                    <RefreshCw className="h-3 w-3" />
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {challenge.options.map((opt) => (
                    <Button
                      key={opt}
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!sliderPassed}
                      onClick={() => void handleSelectAnswer(opt)}
                      className="font-mono font-bold"
                    >
                      {opt}
                    </Button>
                  ))}
                </div>
              </div>

              {inlineHint && <p className="text-xs font-medium text-amber-700">{inlineHint}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
