"use client";

import { useEffect, useState } from "react";
import { speak, useSpeechSupport } from "@/lib/speech";

export function Progress({ value, className = "" }: { value: number; className?: string }) {
  return (
    <div className={`h-2.5 w-full overflow-hidden rounded-full bg-black/[0.07] ${className}`}>
      <div
        className="h-full rounded-full bg-gradient-to-r from-brand-300 to-brand-500 transition-all duration-500"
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
  tone?: "neutral" | "brand" | "ai" | "sun" | "coral";
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-black/[0.05] text-ink/60",
    brand: "bg-brand-50 text-brand-700",
    ai: "bg-ai-50 text-ai-600",
    sun: "bg-sun-50 text-sun-600",
    coral: "bg-coral-50 text-coral-600",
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

export function SpeakButton({
  text,
  rate = 1,
  label,
  className = "",
}: {
  text: string;
  rate?: number;
  label?: string;
  className?: string;
}) {
  const supported = useSpeechSupport();
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setPlaying(false), 1600);
    return () => clearTimeout(t);
  }, [playing]);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        speak(text, rate);
        setPlaying(true);
      }}
      title={supported ? "발음 듣기" : "이 브라우저는 음성 재생을 지원하지 않습니다"}
      className={`inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-bold text-ink/70 hover:bg-brand-50 active:translate-y-[1px] ${className}`}
    >
      <span className={playing ? "animate-floaty" : ""} aria-hidden>
        🔊
      </span>
      {label ?? "듣기"}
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
