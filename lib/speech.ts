"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { unlockSfx } from "./sfx";

/* =====================================================================
 * TTS (읽어 주기)
 *
 * iOS Safari에서 `speechSynthesis`가 무음이 되거나 첫 발화를 건너뛰는 문제 때문에
 * 서버 오디오(`/api/tts` → mp3)를 1순위로 재생하고, 실패할 때만 Web Speech API로
 * 폴백합니다. iOS 자동재생 정책은 첫 사용자 제스처에서 `Audio` 엘리먼트를
 * 무음으로 한 번 재생해 잠금을 풀어 두는 방식으로 통과합니다.
 * ===================================================================== */

export type SpeakOptions = {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
};

type TtsSource = "cache" | "openai" | "google" | "server";

/* 0.08초 무음 WAV — 첫 제스처에서 오디오 엘리먼트 잠금을 푸는 용도 */
const SILENT_WAV =
  "data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YaAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

const CACHE = new Map<string, string>();
const MAX_CACHE = 48;
let audioEl: HTMLAudioElement | null = null;
let unlocked = false;
let playToken = 0;
let pendingUnlock: Promise<void> | null = null;

function getAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!audioEl) {
    const el = new Audio();
    el.preload = "auto";
    (el as any).playsInline = true;
    // 재생 상태 진단용(공개 정보만) — 라이브 점검 스크립트가 읽습니다.
    (window as any).__hamaAudio = el;
    audioEl = el;
  }
  return audioEl;
}

function remember(key: string, url: string) {
  CACHE.set(key, url);
  while (CACHE.size > MAX_CACHE) {
    const oldest = CACHE.keys().next().value as string | undefined;
    if (!oldest) break;
    const stale = CACHE.get(oldest);
    CACHE.delete(oldest);
    if (stale) URL.revokeObjectURL(stale);
  }
}

/**
 * 첫 터치에서 호출하세요. 동기적으로 무음 오디오를 재생해 iOS의 재생 잠금을 풉니다.
 * (그 뒤에는 클릭 핸들러 밖에서 만든 소리도 재생됩니다.)
 */
export function unlockAudio(): void {
  if (typeof window === "undefined") return;
  unlockSfx();
  if (unlocked) return;
  const el = getAudio();
  if (!el) return;
  try {
    el.volume = 0;
    el.src = SILENT_WAV;
    const p = el.play();
    if (p && typeof p.then === "function") {
      pendingUnlock = p
        .then(() => {
          el.pause();
          try {
            el.currentTime = 0;
          } catch {
            /* noop */
          }
          el.volume = 1;
          unlocked = true;
        })
        .catch(() => {
          el.volume = 1;
          pendingUnlock = null;
        });
    } else {
      el.volume = 1;
      unlocked = true;
    }
  } catch {
    el.volume = 1;
  }
}

/** 앱이 뜰 때 한 번 붙여 두면, 어디를 처음 눌러도 오디오가 열립니다. */
export function bindAudioUnlock(): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => unlockAudio();
  const opts: AddEventListenerOptions = { passive: true };
  document.addEventListener("pointerdown", handler, opts);
  document.addEventListener("touchend", handler, opts);
  document.addEventListener("keydown", handler);
  return () => {
    document.removeEventListener("pointerdown", handler, opts);
    document.removeEventListener("touchend", handler, opts);
    document.removeEventListener("keydown", handler);
  };
}

async function fetchTtsUrl(text: string): Promise<{ url: string; source: TtsSource } | null> {
  const cached = CACHE.get(text);
  if (cached) return { url: cached, source: "cache" };
  try {
    const res = await fetch(`/api/tts?text=${encodeURIComponent(text)}&lang=en&speed=1.0`, {
      method: "GET",
      cache: "force-cache",
    });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "";
    if (!type.startsWith("audio/")) return null;
    const blob = await res.blob();
    if (blob.size < 1024) return null;
    const url = URL.createObjectURL(blob);
    remember(text, url);
    const source = (res.headers.get("x-tts-source") as TtsSource | null) ?? "server";
    return { url, source };
  } catch {
    return null;
  }
}

/** 화면이 뜰 때 미리 받아 두면 첫 탭이 즉시 재생됩니다. (실패는 조용히 무시) */
export function prefetchSpeech(text: string): void {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!clean || CACHE.has(clean) || typeof window === "undefined") return;
  void fetchTtsUrl(clean);
}

function cancelPlayback() {
  if (typeof window !== "undefined" && window.speechSynthesis) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* noop */
    }
  }
  const el = getAudio();
  if (el) {
    try {
      el.onended = null;
      el.onerror = null;
      el.pause();
    } catch {
      /* noop */
    }
  }
}

function pickVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const preferred = ["Samantha", "Google US English", "Microsoft Aria", "Microsoft Jenny", "Alex", "Ava"];
  for (const name of preferred) {
    const found = voices.find((v) => v.name.includes(name));
    if (found) return found;
  }
  return voices.find((v) => v.lang?.toLowerCase().startsWith("en-us")) ?? voices.find((v) => v.lang?.toLowerCase().startsWith("en")) ?? null;
}

/** 마지막 수단: 브라우저 내장 음성 합성 */
function webSpeech(text: string, rate: number, opts: SpeakOptions) {
  if (typeof window === "undefined" || !window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") {
    opts.onError?.("이 브라우저에서는 소리를 재생할 수 없어요.");
    return;
  }
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = rate;
    u.pitch = 1;
    u.volume = 1;
    const v = pickVoice();
    if (v) u.voice = v;
    u.onstart = () => opts.onStart?.();
    u.onend = () => opts.onEnd?.();
    u.onerror = () => opts.onError?.("음성을 재생하지 못했어요. 다시 눌러 주세요.");
    synth.speak(u);
    // 일부 iOS 버전은 speak() 직후 resume()을 불러야 소리가 납니다.
    if (synth.paused) synth.resume();
  } catch {
    opts.onError?.("음성을 재생하지 못했어요. 다시 눌러 주세요.");
  }
}

async function playUrl(url: string, text: string, rate: number, token: number, opts: SpeakOptions) {
  const el = getAudio();
  if (!el) {
    webSpeech(text, rate, opts);
    return;
  }
  el.onended = null;
  el.onerror = null;
  try {
    el.pause();
  } catch {
    /* noop */
  }
  el.src = url;
  el.playbackRate = rate;
  (el as any).preservesPitch = true;
  (el as any).webkitPreservesPitch = true;
  el.onended = () => {
    if (token === playToken) opts.onEnd?.();
  };
  el.onerror = () => {
    if (token === playToken) opts.onError?.("오디오를 불러오지 못했어요. 다시 눌러 주세요.");
  };
  try {
    await el.play();
    if (token !== playToken) {
      el.pause();
      return;
    }
    unlocked = true;
    opts.onStart?.();
  } catch {
    // 자동재생 차단이면 잠금이 풀리지 않은 상태 → 브라우저 내장 음성으로 한 번 더 시도
    if (token !== playToken) return;
    webSpeech(text, rate, opts);
  }
}

/**
 * 문장을 읽어 줍니다. 클릭 핸들러 안에서 `unlockAudio()`를 먼저 부르면 iOS에서도 안정적입니다.
 */
export async function speak(text: string, rate = 1, opts: SpeakOptions = {}): Promise<void> {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return;
  const token = ++playToken;
  cancelPlayback();

  const cached = CACHE.get(clean);
  if (cached) {
    await playUrl(cached, clean, rate, token, opts);
    return;
  }

  const found = await fetchTtsUrl(clean);
  if (token !== playToken) return;
  if (!found) {
    webSpeech(clean, rate, opts);
    return;
  }
  await playUrl(found.url, clean, rate, token, opts);
}

export function stopSpeaking() {
  playToken += 1;
  cancelPlayback();
}

export function useSpeechSupport() {
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const hasAudio = typeof Audio !== "undefined";
    const hasSynth = !!window.speechSynthesis;
    setSupported(hasAudio || hasSynth);
    if (hasSynth) {
      // 일부 브라우저는 음성 목록을 비동기로 채웁니다.
      window.speechSynthesis.getVoices();
    }
  }, []);
  return supported;
}

/* ---------------- STT ---------------- */

type AnyRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
};

export function recognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as any;
  return !!(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export interface RecognitionState {
  supported: boolean;
  listening: boolean;
  error: string | null;
  start: (onFinal: (text: string) => void) => void;
  stop: () => void;
}

export function useRecognition(): RecognitionState {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<AnyRecognition | null>(null);

  useEffect(() => {
    setSupported(recognitionSupported());
    return () => {
      try {
        ref.current?.abort();
      } catch {
        /* noop */
      }
    };
  }, []);

  const stop = useCallback(() => {
    try {
      ref.current?.stop();
    } catch {
      /* noop */
    }
    setListening(false);
  }, []);

  const start = useCallback((onFinal: (text: string) => void) => {
    setError(null);
    unlockAudio();
    const w = window as any;
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setSupported(false);
      setError("이 브라우저는 음성 인식을 지원하지 않아요. 타이핑으로 연습해 주세요.");
      return;
    }
    // 마이크를 여는 동안 읽어 주던 소리는 멈춥니다(되먹임 방지)
    stopSpeaking();
    try {
      const rec: AnyRecognition = new Ctor();
      ref.current = rec;
      rec.lang = "en-US";
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      let finalText = "";
      rec.onresult = (e: any) => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) finalText += r[0].transcript + " ";
          else interim += r[0].transcript;
        }
        if (interim) finalText = finalText || interim;
      };
      rec.onerror = (e: any) => {
        const code = e?.error ?? "unknown";
        setError(
          code === "not-allowed"
            ? "마이크 권한이 꺼져 있어요. 타이핑으로 연습하거나 브라우저에서 마이크를 허용해 주세요."
            : code === "no-speech"
            ? "소리가 들리지 않았어요. 조금 크게 다시 말해 볼까요?"
            : "음성 인식이 잠시 멈췄어요. 다시 시도하거나 타이핑으로 연습해 주세요."
        );
        setListening(false);
      };
      rec.onend = () => {
        setListening(false);
        const text = finalText.trim();
        if (text) onFinal(text);
      };
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setError("마이크를 열 수 없어요. 타이핑으로 연습해 주세요.");
    }
  }, []);

  return { supported, listening, error, start, stop };
}
