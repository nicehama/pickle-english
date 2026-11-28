"use client";

import { useEffect, useRef, useState } from "react";
import { prefetchSpeech, speak, unlockAudio, useSpeechSupport } from "@/lib/speech";

export function Progress({ value, className = "" }: { value: number; className?: string }) {
  return (
    <div className={`h-2.5 w-full overflow-hidden rounded-full bg-black/[0.07] ${className}`}>
      <div
        className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-500 transition-all duration-500"
        style={{ width: `${Math.max(2, Math.min(100, value))}%` }}
      />
    </div>
  );
}

export function Chip({
  children,
  tone = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "brand" | "ai" | "sun" | "coral" | "ok";
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-black/[0.05] text-ink/60",
    brand: "bg-brand-50 text-brand-700",
    ai: "bg-ai-50 text-ai-600",
    sun: "bg-sun-50 text-sun-600",
    coral: "bg-coral-50 text-coral-600",
    ok: "bg-ok-50 text-ok-700",
  };
  return <span className={`chip ${tones[tone]} ${className}`}>{children}</span>;
}

export function SpeedToggle({
  rate,
  onChange,
  compact = false,
}: {
  rate: number;
  onChange: (r: number) => void;
  compact?: boolean;
}) {
  const rates = [0.8, 1.0, 1.2];
  return (
    <div className={`inline-flex items-center rounded-full bg-black/[0.05] p-0.5 ${compact ? "text-[10px]" : "text-[11px]"}`}>
      {rates.map((r) => (
        <button
          key={r}
          type="button"
          onClick={() => onChange(r)}
          className={`rounded-full px-2.5 py-1 font-bold transition-colors ${
            Math.abs(rate - r) < 0.01 ? "bg-white text-ink shadow-sm" : "text-ink/45"
          }`}
          aria-pressed={Math.abs(rate - r) < 0.01}
        >
          {r.toFixed(1)}x
        </button>
      ))}
    </div>
  );
}

type SpeakState = "idle" | "loading" | "playing" | "error";

export function SpeakButton({
  text,
  rate = 1,
  label,
  className = "",
  prefetch = false,
}: {
  text: string;
  rate?: number;
  label?: string;
  className?: string;
  prefetch?: boolean;
}) {
  const supported = useSpeechSupport();
  const [state, setState] = useState<SpeakState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  // 화면에 처음 보이는 문장은 미리 받아 두어 첫 탭이 바로 재생되게 합니다.
  useEffect(() => {
    if (prefetch) prefetchSpeech(text);
  }, [prefetch, text]);

  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    // iOS: 클릭과 같은 제스처 안에서 오디오 잠금을 풉니다.
    unlockAudio();
    clearTimers();
    setMessage(null);
    setState("loading");
    // 안전장치: 네트워크가 느려도 로딩 표시가 계속 돌지 않게
    timers.current.push(
      window.setTimeout(() => setState((s) => (s === "loading" ? "error" : s)), 9000)
    );
    void speak(text, rate, {
      onStart: () => {
        clearTimers();
        setState("playing");
        const ms = Math.max(1800, Math.round(((text.length / 11) * 1000) / Math.max(0.6, rate)) + 1500);
        timers.current.push(window.setTimeout(() => setState("idle"), ms));
      },
      onEnd: () => {
        clearTimers();
        setState("idle");
      },
      onError: (m) => {
        clearTimers();
        setMessage(m);
        setState("error");
      },
    });
  };

  const title =
    state === "error"
      ? message ?? "소리를 재생하지 못했어요. 다시 눌러 주세요."
      : supported
      ? "발음 듣기"
      : "이 브라우저는 음성 재생을 지원하지 않습니다";

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={label ?? "발음 듣기"}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors active:translate-y-[1px] ${
        state === "playing"
          ? "border-brand-300 bg-brand-50 text-brand-700"
          : state === "error"
          ? "border-coral-500/40 bg-coral-50 text-coral-600"
          : "border-black/10 bg-white text-ink/70 hover:bg-brand-50 hover:text-brand-700"
      } ${className}`}
    >
      {state === "loading" ? (
        <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
      ) : state === "playing" ? (
        <span className="flex h-3 items-end gap-[2px]" aria-hidden>
          {[0, 0.15, 0.3].map((d) => (
            <span key={d} className="w-[2px] origin-bottom animate-bar rounded-full bg-current" style={{ height: "12px", animationDelay: `${d}s` }} />
          ))}
        </span>
      ) : (
        <span aria-hidden>{state === "error" ? "🔇" : "🔊"}</span>
      )}
      {state === "loading" ? "준비 중" : state === "playing" ? "재생 중" : state === "error" ? "다시" : label ?? "듣기"}
    </button>
  );
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex justify-center px-4">
      <div className="animate-pop rounded-2xl bg-ink px-4 py-2.5 text-sm font-bold text-white shadow-lg">{message}</div>
    </div>
  );
}

export function UsageHint({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] leading-relaxed text-ink/40">{children}</p>;
}
